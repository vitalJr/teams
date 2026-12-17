import { get, onValue, ref, update } from 'firebase/database';
import { auth, db } from '../../config/firebase';
import { AppError, isPermissionDenied } from '../../lib/errors';
import type { Unsubscribe } from '../../lib/realtime';
import { TimeoutError, withTimeout } from '../../lib/timeout';
import { parseInput } from '../../lib/validation';
import { NameSchema } from '../auth/auth.schema';
import { rememberMyName, requireUser } from '../auth/auth.service';
import { EditProfileInputSchema, PublicProfileSchema } from './profile.schema';
import { nameChangeWrite } from './profile.writes';

/** Tempo máximo para confirmar a gravação do nome (BR-PRF-008). */
export const NAME_SAVE_TIMEOUT_MS = 10000;

/** Tempo máximo da leitura do próprio perfil público na criação tardia. */
export const PUBLIC_PROFILE_READ_TIMEOUT_MS = 10000;

const UNEXPECTED_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

/** Editar nome (FR-PRF-001, W2): `users` e perfil público na mesma operação. */
export async function updateMyName(input: unknown): Promise<void> {
  const { name } = parseInput(EditProfileInputSchema, input);
  const user = requireUser();
  if (user.email === null) {
    throw new AppError('unexpected', UNEXPECTED_MESSAGE);
  }
  try {
    // Offline o update() fica na fila e não termina: desiste da espera, mas a
    // gravação pode ser aplicada quando a conexão voltar.
    await withTimeout(
      update(ref(db), nameChangeWrite(user.uid, name, user.email)),
      NAME_SAVE_TIMEOUT_MS,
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
 * Escuta o nome do perfil público de `uid` (A4). `null` quando não existe ou
 * é inválido. Leitura negada chama `onError` uma vez e o listener é cancelado
 * pelo SDK: quem chama assina de novo quando a relação mudar.
 */
export function subscribePublicName(
  uid: string,
  onName: (name: string | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `publicProfiles/${uid}`),
    snapshot => {
      const profile = PublicProfileSchema.safeParse(snapshot.val());
      onName(profile.success ? profile.data.name : null);
    },
    onError,
  );
}
