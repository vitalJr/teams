import { get, onValue, ref, update } from 'firebase/database';
import { auth, db } from '../../config/firebase';
import { AppError, isPermissionDenied, toUserMessage } from '../../lib/errors';
import type { PublicPerson } from '../../lib/public-profiles';
import type { Unsubscribe } from '../../lib/realtime';
import { TimeoutError, withTimeout } from '../../lib/timeout';
import { parseInput } from '../../lib/validation';
import { NameSchema } from '../auth/auth.schema';
import { rememberMyName, requireUser } from '../auth/auth.service';
import { readMyActiveGroupIds } from '../groups/group.service';
import { groupNameCopiesUpdate } from '../groups/group.writes';
import type { PartOutcome, PhotoChange, SaveResult } from './profile-save';
import {
  EditProfileInputSchema,
  ProfilePhotoSchema,
  PublicProfileSchema,
} from './profile.schema';
import {
  nameChangeWrite,
  photoChangeWrite,
  photoWithPublicProfileWrite,
} from './profile.writes';

/** Tempo máximo para confirmar a gravação do nome (BR-PRF-008). */
export const NAME_SAVE_TIMEOUT_MS = 10000;

/** Tempo máximo da leitura do próprio perfil público na criação tardia. */
export const PUBLIC_PROFILE_READ_TIMEOUT_MS = 10000;

/** Parte do prazo do nome usada para descobrir os grupos ativos (BR-PRF-006). */
export const NAME_GROUPS_READ_TIMEOUT_MS = 5000;

const UNEXPECTED_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

/**
 * Grupos em que estou ativo, para a cópia do nome. Sem conseguir ler (ex.:
 * sem conexão), o nome é salvo sem as cópias: a regra aceita, e quem não é
 * meu contato continua vendo o nome antigo no grupo até a próxima troca.
 */
async function activeGroupIdsOrNone(uid: string): Promise<string[]> {
  try {
    return await withTimeout(
      readMyActiveGroupIds(uid),
      NAME_GROUPS_READ_TIMEOUT_MS,
    );
  } catch {
    return [];
  }
}

/**
 * Editar nome (FR-PRF-001, W2): `users`, perfil público e a cópia do nome em
 * cada grupo ativo (BR-PRF-006), na mesma operação. `activeGroupIds`: os
 * grupos já lidos pela tela (a gravação começa na hora); sem eles, lê agora.
 */
export async function updateMyName(
  input: unknown,
  activeGroupIds?: readonly string[],
): Promise<void> {
  const { name } = parseInput(EditProfileInputSchema, input);
  const user = requireUser();
  if (user.email === null) {
    throw new AppError('unexpected', UNEXPECTED_MESSAGE);
  }
  const startedAt = Date.now();
  const groupIds = activeGroupIds ?? (await activeGroupIdsOrNone(user.uid));
  try {
    // Offline o update() fica na fila e não termina: desiste da espera, mas a
    // gravação pode ser aplicada quando a conexão voltar.
    await withTimeout(
      update(ref(db), {
        ...nameChangeWrite(user.uid, name, user.email),
        ...groupNameCopiesUpdate(user.uid, groupIds, name),
      }),
      NAME_SAVE_TIMEOUT_MS - (Date.now() - startedAt),
    );
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw new AppError(
        'name-change-unconfirmed',
        'Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo.',
      );
    }
    // Ex.: índice de e-mail de outra conta. Não revela o motivo (write-sets W2).
    if (isPermissionDenied(error)) {
      console.error(error);
      throw new AppError('unexpected', UNEXPECTED_MESSAGE);
    }
    throw error;
  }
  rememberMyName(user.uid, name);
}

/** Tempo máximo para confirmar a gravação da foto (BR-PRF-013). */
export const PHOTO_SAVE_TIMEOUT_MS = 10000;

const PHOTO_FAILED_MESSAGE = 'Não foi possível salvar a foto. Tente novamente.';

const photoFailed = () => new AppError('unexpected', PHOTO_FAILED_MESSAGE);

/** Prazo único de uma parte: leituras e espera somadas não passam de 10 s. */
function startDeadline(ms: number) {
  const endsAt = Date.now() + ms;
  return { remainingMs: () => Math.max(0, endsAt - Date.now()) };
}

type Deadline = ReturnType<typeof startDeadline>;

/** Espera uma parte e a resume em salva, falhou ou não confirmada. */
async function settle(
  saving: Promise<void>,
  unconfirmedCode: 'name-change-unconfirmed' | 'photo-change-unconfirmed',
): Promise<PartOutcome> {
  try {
    await saving;
    return { status: 'saved' };
  } catch (error) {
    if (error instanceof AppError && error.code === unconfirmedCode) {
      return { status: 'unconfirmed' };
    }
    return { status: 'failed', message: toUserMessage(error) };
  }
}

/**
 * "Salvar" de Editar perfil (BR-PRF-010): nome (W2) e foto (W2f) em gravações
 * separadas, começadas no mesmo toque, o nome primeiro, cada uma com 10 s.
 * `isPublicProfileConfirmed` falso quer dizer ausente ou ainda não carregado
 * na tela: a foto confere no banco (write-sets W2f, W2f-c).
 */
export async function saveProfileChanges({
  name,
  photo,
  isPublicProfileConfirmed,
  activeGroupIds,
}: {
  name?: string;
  photo?: PhotoChange;
  isPublicProfileConfirmed: boolean;
  /** Grupos em que estou ativo, para a cópia do nome (BR-PRF-006). */
  activeGroupIds?: readonly string[];
}): Promise<SaveResult> {
  const uidAtTap = auth.currentUser?.uid;
  const savingName =
    name === undefined
      ? undefined
      : settle(
          updateMyName({ name }, activeGroupIds),
          'name-change-unconfirmed',
        );
  const savingPhoto =
    photo === undefined
      ? undefined
      : settle(
          savePhoto({
            photo,
            uid: uidAtTap,
            isPublicProfileConfirmed,
            savingName,
          }),
          'photo-change-unconfirmed',
        );
  const [nameResult, photoResult] = await Promise.all([
    savingName,
    savingPhoto,
  ]);
  return { name: nameResult, photo: photoResult };
}

/**
 * A foto, com um prazo de 10 s para tudo. Nada é gravado se outra conta
 * entrou desde o toque (`uid`).
 * - Perfil confirmado: W2f na hora.
 * - Só a foto, perfil não confirmado: W2f-c (cria o perfil com o nome guardado).
 * - Nome e foto, perfil não confirmado: lê se o perfil existe; existe → W2f na
 *   hora; não existe → espera o W2 criá-lo e só então o W2f.
 */
async function savePhoto({
  photo,
  uid,
  isPublicProfileConfirmed,
  savingName,
}: {
  photo: PhotoChange;
  uid: string | undefined;
  isPublicProfileConfirmed: boolean;
  savingName: Promise<PartOutcome> | undefined;
}): Promise<void> {
  const deadline = startDeadline(PHOTO_SAVE_TIMEOUT_MS);
  const photoValue = validPhoto(photo);
  if (uid === undefined) {
    throw photoFailed();
  }
  if (!isPublicProfileConfirmed && savingName === undefined) {
    return writePhotoCreatingProfile(uid, photoValue, deadline);
  }
  const profileExists =
    isPublicProfileConfirmed ||
    (await readBefore(`publicProfiles/${uid}`, deadline)).exists();
  if (!profileExists && (await savingName)?.status !== 'saved') {
    throw photoFailed();
  }
  if (!isSignedInAs(uid)) {
    throw photoFailed();
  }
  await writePhoto(photoChangeWrite(uid, photoValue), deadline);
}

/**
 * W2f-c: cria o perfil com o nome guardado em `users`, relido logo antes.
 * Nome guardado que não serve como está (BR-PRF-009, ou espaços nas pontas)
 * não grava nada: a foto fica para depois de um nome válido.
 */
async function writePhotoCreatingProfile(
  uid: string,
  photo: string | null,
  deadline: Deadline,
): Promise<void> {
  const storedName: unknown = (
    await readBefore(`users/${uid}/name`, deadline)
  ).val();
  const name = NameSchema.safeParse(storedName);
  if (!name.success || name.data !== storedName || !isSignedInAs(uid)) {
    throw photoFailed();
  }
  await writePhoto(
    photoWithPublicProfileWrite(uid, name.data, photo),
    deadline,
  );
}

const validPhoto = (change: PhotoChange) =>
  change.kind === 'set' ? parseInput(ProfilePhotoSchema, change.photo) : null;

/** Leitura antes de gravar: passar do prazo é falha, nada foi gravado. */
async function readBefore(path: string, deadline: Deadline) {
  try {
    return await withTimeout(get(ref(db, path)), deadline.remainingMs());
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw photoFailed();
    }
    throw error;
  }
}

/** Gravação dentro do prazo: passar dele é "não confirmada" (fica na fila). */
async function writePhoto(
  writeMap: Record<string, unknown>,
  deadline: Deadline,
): Promise<void> {
  if (deadline.remainingMs() === 0) {
    throw photoFailed();
  }
  try {
    await withTimeout(update(ref(db), writeMap), deadline.remainingMs());
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw new AppError(
        'photo-change-unconfirmed',
        'A gravação da foto não foi confirmada.',
      );
    }
    throw error;
  }
}

/**
 * Criação tardia do perfil público (W1b), ao entrar com um perfil válido.
 * `uid` é a conta cujo perfil foi conferido: se outra conta entrou nesse meio
 * tempo, nada é gravado. Nome guardado inválido não cria nada (BR-PRF-009).
 * Quem chama ignora as falhas: a próxima entrada tenta de novo e as telas
 * usam as cópias.
 */
export async function ensurePublicProfile(
  uid: string,
  storedName: string,
): Promise<void> {
  const name = NameSchema.safeParse(storedName);
  if (!name.success || !isSignedInAs(uid)) {
    return;
  }
  const publicProfile = await readWithTimeout(`publicProfiles/${uid}`);
  if (publicProfile.exists()) {
    return;
  }
  // Logo antes de gravar: se o nome mudou (W2 em outra tela ou aparelho), o
  // nome lido ao entrar está velho e não pode desfazer a troca.
  const currentName = await readWithTimeout(`users/${uid}/name`);
  const email = auth.currentUser?.email ?? null;
  if (
    currentName.val() !== storedName ||
    !isSignedInAs(uid) ||
    email === null
  ) {
    return;
  }
  // Nome antigo com espaços nas pontas sai sem eles também em `users`.
  await update(ref(db), nameChangeWrite(uid, name.data, email));
  rememberMyName(uid, name.data);
}

const isSignedInAs = (uid: string) => auth.currentUser?.uid === uid;

const readWithTimeout = (path: string) =>
  withTimeout(get(ref(db, path)), PUBLIC_PROFILE_READ_TIMEOUT_MS);

/**
 * Escuta nome e foto do perfil público de `uid` (A4). `null` quando não existe
 * ou é inválido; uma foto fora do formato fica de fora (iniciais). Leitura
 * negada chama `onError` uma vez e o listener é cancelado pelo SDK: quem
 * chama assina de novo quando a relação mudar.
 */
export function subscribePublicPerson(
  uid: string,
  onPerson: (person: PublicPerson | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `publicProfiles/${uid}`),
    snapshot => {
      const profile = PublicProfileSchema.safeParse(snapshot.val());
      onPerson(
        profile.success
          ? { name: profile.data.name, photo: profile.data.photo }
          : null,
      );
    },
    onError,
  );
}
