import { get, ref, serverTimestamp, update } from 'firebase/database';
import { z } from 'zod';
import { db } from '../../config/firebase';
import { AppError, isPermissionDenied } from '../../lib/errors';
import { UNKNOWN_CONTACT_NAME } from '../../lib/format';
import { emailKey } from '../../lib/keys';
import { subscribeList, type Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { REQUEST_NOT_PENDING_MESSAGE } from '../../lib/request-profile';
import { parseInput } from '../../lib/validation';
import { EmailSchema } from '../auth/auth.schema';
import {
  getMyProfile,
  requireUser,
  retryIfMyNameWasStale,
} from '../auth/auth.service';
import {
  BlockSchema,
  ContactRequestSchema,
  ContactSchema,
  SentRequestSchema,
  type BlockedUser,
  type Contact,
  type ContactRequest,
  type SentRequest,
} from './contacts.schema';

/** Envia um pedido de contato para o usuário dono do e-mail informado (W3). */
export async function sendContactRequest(
  targetEmailInput: unknown,
): Promise<void> {
  const targetEmail = parseInput(EmailSchema, targetEmailInput);
  const user = requireUser();

  if (emailKey(targetEmail) === emailKey(user.email ?? '')) {
    throw new AppError(
      'self-request',
      'Não é possível enviar um pedido para si mesmo.',
    );
  }

  const targetSnapshot = await get(
    ref(db, `userEmails/${emailKey(targetEmail)}`),
  );
  const targetUid = z.string().safeParse(targetSnapshot.val());
  if (!targetUid.success) {
    throw new AppError(
      'user-not-found',
      'Este usuário não está cadastrado na plataforma.',
    );
  }

  const [profile] = await Promise.all([
    getMyProfile(),
    assertCanRequest(user.uid, targetUid.data),
  ]);

  // O par recebido + enviado nasce junto, com o mesmo horário do servidor.
  const writeWith = (sender: { name: string; email: string }) =>
    update(ref(db), {
      [`contactRequests/${targetUid.data}/${user.uid}`]: {
        name: sender.name,
        email: sender.email,
        createdAt: serverTimestamp(),
      },
      [`sentRequests/${user.uid}/${targetUid.data}`]: {
        email: targetEmail,
        createdAt: serverTimestamp(),
      },
    });
  try {
    await writeWith(profile);
  } catch (error) {
    try {
      await retryIfMyNameWasStale(error, profile, writeWith);
    } catch (finalError) {
      if (isPermissionDenied(finalError)) {
        throw await explainDeniedRequest(user.uid, targetUid.data, finalError);
      }
      throw finalError;
    }
  }
}

/**
 * Texto de toda recusa que o app não pode ou não deve explicar: a pessoa me
 * bloqueou, contato antigo só do lado dela, conta excluída (FR-REQ-001,
 * S-CON-1). Não distingue o bloqueio: o app nem consegue ler `blocks/{alvo}`.
 */
export const REQUEST_NOT_ALLOWED_MESSAGE =
  'Não é possível enviar um pedido para esta pessoa agora.';

/**
 * As regras rejeitam o pedido cruzado, o duplicado (BR-REQ-001) e o pedido
 * entre quem tem um bloqueio (BR-CON-003, BR-CON-008), inclusive quando a
 * mudança acontece no meio do envio: relê o que o app pode ver para mostrar o
 * motivo certo. O resto recebe a mensagem neutra (AGENTS.md §14).
 * Se a releitura falhar por outro motivo, devolve o erro original da gravação.
 */
async function explainDeniedRequest(
  uid: string,
  targetUid: string,
  writeError: unknown,
): Promise<unknown> {
  try {
    await assertCanRequest(uid, targetUid);
  } catch (readError) {
    return readError instanceof AppError ? readError : writeError;
  }
  return new AppError('request-not-allowed', REQUEST_NOT_ALLOWED_MESSAGE);
}

/**
 * Falha se `uid` bloqueou `targetUid` (BR-CON-008), se os dois já são
 * contatos, se `targetUid` já enviou um pedido para `uid` (cruzado) ou se
 * `uid` já tem um pedido pendente para ele (BR-REQ-001).
 */
async function assertCanRequest(uid: string, targetUid: string): Promise<void> {
  const [myBlock, existingContact, receivedRequest, sentRequest] =
    await Promise.all([
      get(ref(db, `blocks/${uid}/${targetUid}`)),
      get(ref(db, `contacts/${uid}/${targetUid}`)),
      get(ref(db, `contactRequests/${uid}/${targetUid}`)),
      get(ref(db, `sentRequests/${uid}/${targetUid}`)),
    ]);
  // Só revela o meu próprio bloqueio (Q-CON-3 = A).
  if (myBlock.exists()) {
    throw new AppError(
      'request-blocked-by-me',
      'Você bloqueou esta pessoa. Desbloqueie para enviar um pedido.',
    );
  }
  if (existingContact.exists()) {
    throw new AppError(
      'already-contact',
      'Este usuário já está nos seus contatos.',
    );
  }
  if (receivedRequest.exists()) {
    throw new AppError(
      'request-already-received',
      'Este usuário já te enviou um pedido. Veja na aba Pedidos.',
    );
  }
  // O pedido original e a data dele não mudam (BR-REQ-003).
  if (sentRequest.exists()) {
    throw new AppError(
      'request-already-sent',
      'Você já enviou um pedido para esta pessoa.',
    );
  }
}

const notPendingError = () =>
  new AppError('request-not-pending', REQUEST_NOT_PENDING_MESSAGE);

/** `true` quando o caminho existe (ex.: o lado do pedido que eu posso ler). */
async function pathExists(path: string): Promise<boolean> {
  const snapshot = await get(ref(db, path));
  return snapshot.exists();
}

/**
 * Grava a mudança atômica de um pedido. Se as regras negarem porque o pedido
 * mudou no meio do caminho (aceito, cancelado, recusado), explica isso (§9);
 * qualquer outro erro, inclusive na releitura, sobe como veio. `retry` tem
 * uma chance de refazer a gravação antes disso (ex.: meu nome estava velho).
 */
async function updatePendingRequest(
  requestPath: string,
  changes: Record<string, unknown>,
  retry: (error: unknown) => Promise<void> = async error => {
    throw error;
  },
): Promise<void> {
  try {
    await update(ref(db), changes);
  } catch (error) {
    try {
      await retry(error);
    } catch (finalError) {
      if (isPermissionDenied(finalError) && !(await pathExists(requestPath))) {
        throw notPendingError();
      }
      throw finalError;
    }
  }
}

/**
 * Aceita o pedido (W6): cria o contato dos dois lados e apaga o recebido e o
 * enviado do remetente, de forma atômica.
 */
export async function acceptContactRequest(
  request: ContactRequest,
): Promise<void> {
  const user = requireUser();
  const profile = await getMyProfile();
  const requestPath = `contactRequests/${user.uid}/${request.id}`;
  const changesWith = (me: { name: string; email: string }) => ({
    [`contacts/${user.uid}/${request.id}`]: {
      name: request.name,
      email: request.email,
      createdAt: serverTimestamp(),
    },
    [`contacts/${request.id}/${user.uid}`]: {
      name: me.name,
      email: me.email,
      createdAt: serverTimestamp(),
    },
    [requestPath]: null,
    [`sentRequests/${request.id}/${user.uid}`]: null,
  });

  await updatePendingRequest(requestPath, changesWith(profile), error =>
    retryIfMyNameWasStale(error, profile, fresh =>
      update(ref(db), changesWith(fresh)),
    ),
  );
}

/**
 * Recusa o pedido (W5): apaga o recebido e o enviado do remetente na mesma
 * operação; para ele, o pedido some em silêncio (Q-REQ-2 = B, Q-REQ-3 = A).
 * Se o remetente já tinha cancelado, avisa que o pedido não está mais
 * pendente; na corrida exata com o cancelamento, não há mensagem (Q-DM-1 = A).
 */
export async function declineContactRequest(
  requesterUid: string,
): Promise<void> {
  const user = requireUser();
  // Já cancelado pelo remetente: apagar não teria efeito, então avisa (§9).
  if (!(await pathExists(`contactRequests/${user.uid}/${requesterUid}`))) {
    throw notPendingError();
  }
  await update(ref(db), {
    [`contactRequests/${user.uid}/${requesterUid}`]: null,
    [`sentRequests/${requesterUid}/${user.uid}`]: null,
  });
}

/**
 * Cancela um pedido enviado (W4): apaga o enviado e o recebido do destinatário,
 * sem aviso a ninguém (FR-REQ-003). Apagar o que já não existe é aceito pelas
 * regras, então o app confere antes se o pedido ainda está pendente.
 */
export async function cancelSentRequest(targetUid: string): Promise<void> {
  const user = requireUser();
  const sentPath = `sentRequests/${user.uid}/${targetUid}`;
  if (!(await pathExists(sentPath))) {
    throw notPendingError();
  }
  await updatePendingRequest(sentPath, {
    [`contactRequests/${targetUid}/${user.uid}`]: null,
    [sentPath]: null,
  });
  // Aceito entre a leitura e a gravação: o update não apagou nada, já são contatos.
  if (await pathExists(`contacts/${user.uid}/${targetUid}`)) {
    throw notPendingError();
  }
}

/** Tempo máximo para a remoção chegar ao servidor (sem conexão ela não termina). */
export const REMOVE_CONTACT_TIMEOUT_MS = 10000;

/**
 * Remove o contato dos dois lados numa única operação (W8, BR-CON-001). A
 * conversa e o histórico ficam, em modo somente leitura (FR-CON-001).
 */
export async function removeContact(contactUid: string): Promise<void> {
  const user = requireUser();
  await withTimeout(
    update(ref(db), {
      [`contacts/${user.uid}/${contactUid}`]: null,
      [`contacts/${contactUid}/${user.uid}`]: null,
    }),
    REMOVE_CONTACT_TIMEOUT_MS,
  );
}

/** Tempo máximo para o bloqueio ou o desbloqueio chegar ao servidor. */
export const BLOCK_TIMEOUT_MS = 10000;

/** Tempo máximo da releitura do bloqueio depois de uma negação. */
export const BLOCK_RECHECK_TIMEOUT_MS = 5000;

/**
 * Quem vai ser bloqueado. `name`/`email` são a cópia guardada para a lista de
 * bloqueados (write-sets W9): podem ser `''` quando a fonte não tem o campo.
 */
export type BlockTarget = { id: string; name: string; email: string };

type CopySource = { name?: string; email?: string } | null | undefined;

/**
 * Cópia do bloqueio feito pelo chat (qualquer conversa 1:1, Q-CON-4 = A), com
 * dados já carregados: o resumo da conversa, senão o contato, senão `''`. O
 * nome do cabeçalho não entra: pode ser o rótulo neutro "Contato".
 */
export function chatBlockCopy(
  summary: CopySource,
  contact: CopySource,
): { name: string; email: string } {
  return {
    name: summary?.name || contact?.name || '',
    email: summary?.email || contact?.email || '',
  };
}

/**
 * W9 (write-sets): grava o bloqueio e apaga, sempre, o contato dos dois lados,
 * o pedido dele para mim (recebido e o enviado dele, BR-CON-007) e o meu
 * pedido para ele. Apagar o que não existe é aceito; a regra nega o bloqueio
 * se sobrar contato ou pedido, então as 7 linhas vão juntas.
 */
export function buildBlockUpdate(
  myUid: string,
  blocked: BlockTarget,
): Record<string, unknown> {
  return {
    [`blocks/${myUid}/${blocked.id}`]: {
      name: blocked.name,
      email: blocked.email,
      createdAt: serverTimestamp(),
    },
    [`contacts/${myUid}/${blocked.id}`]: null,
    [`contacts/${blocked.id}/${myUid}`]: null,
    [`contactRequests/${myUid}/${blocked.id}`]: null,
    [`sentRequests/${blocked.id}/${myUid}`]: null,
    [`contactRequests/${blocked.id}/${myUid}`]: null,
    [`sentRequests/${myUid}/${blocked.id}`]: null,
  };
}

/**
 * `true` quando eu já bloqueei `blockedUid` (ex.: em outro aparelho). Se a
 * releitura falhar, `false`: a negação original é que sobe.
 */
async function isAlreadyBlocked(
  myUid: string,
  blockedUid: string,
): Promise<boolean> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `blocks/${myUid}/${blockedUid}`)),
      BLOCK_RECHECK_TIMEOUT_MS,
    );
    return snapshot.exists();
  } catch {
    return false;
  }
}

/**
 * Bloqueia (W9, FR-CON-002) numa única operação. Bloquear quem já está
 * bloqueado não tem efeito nem erro (BR-CON-005): a regra nega regravar, e a
 * releitura mostra o bloqueio. Se o pedido que motivou o bloqueio sumiu, o
 * bloqueio é feito do mesmo jeito (BR-CON-009).
 */
export async function blockUser(target: BlockTarget): Promise<void> {
  const user = requireUser();
  try {
    await withTimeout(
      update(ref(db), buildBlockUpdate(user.uid, target)),
      BLOCK_TIMEOUT_MS,
    );
  } catch (error) {
    if (
      isPermissionDenied(error) &&
      (await isAlreadyBlocked(user.uid, target.id))
    ) {
      return;
    }
    throw error;
  }
}

/**
 * Desbloqueia (W10, FR-CON-003): apaga só o bloqueio. Não recria contato nem
 * pedido (BR-CON-004). Apagar um bloqueio que já não existe é aceito.
 */
export async function unblockUser(blockedUid: string): Promise<void> {
  const user = requireUser();
  await withTimeout(
    update(ref(db), { [`blocks/${user.uid}/${blockedUid}`]: null }),
    BLOCK_TIMEOUT_MS,
  );
}

/**
 * Linhas do item de Usuários bloqueados: o nome mostrado e, só quando ele não
 * é o próprio e-mail, o e-mail abaixo (sem repetir na tela nem no leitor).
 */
export function blockedUserLines(
  blockedUser: Pick<BlockedUser, 'name' | 'email'>,
): { title: string; subtitle?: string } {
  const title = blockedUserDisplayName(blockedUser);
  return blockedUser.name !== '' && blockedUser.email !== ''
    ? { title, subtitle: blockedUser.email }
    : { title };
}

/** Nome mostrado de um bloqueado: o nome copiado, senão o e-mail. */
export function blockedUserDisplayName(
  blockedUser: Pick<BlockedUser, 'name' | 'email'>,
): string {
  return blockedUser.name || blockedUser.email || UNKNOWN_CONTACT_NAME;
}

/**
 * Lista de bloqueados do usuário, em tempo real (A10), do mais recente para o
 * mais antigo, empate pelo uid (FR-CON-003).
 */
export function subscribeBlockedUsers(
  uid: string,
  onData: (blockedUsers: BlockedUser[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `blocks/${uid}`),
    BlockSchema,
    blockedUsers => onData(sortNewestFirst(blockedUsers)),
    onError,
  );
}

export function subscribeContacts(
  uid: string,
  onData: (contacts: Contact[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `contacts/${uid}`),
    ContactSchema,
    contacts =>
      onData(
        contacts.sort((firstContact, secondContact) =>
          firstContact.name.localeCompare(secondContact.name),
        ),
      ),
    onError,
  );
}

/**
 * Pedidos pendentes do mais recente para o mais antigo (FR-UNR-005), sem
 * filtro de idade: todos aparecem e contam (BR-REQ-010; expiração adiada).
 * Aceitos, recusados e cancelados já saíram do nó.
 */
export function sortNewestFirst<T extends { id: string; createdAt: number }>(
  requests: readonly T[],
): T[] {
  return [...requests].sort(
    (first, second) =>
      second.createdAt - first.createdAt || first.id.localeCompare(second.id),
  );
}

/** Nome mostrado num pedido enviado: o do perfil, ou o e-mail (FR-REQ-002). */
export function sentRequestDisplayName(
  request: Pick<SentRequest, 'name' | 'email'>,
): string {
  return request.name ?? request.email;
}

/** Pedidos recebidos pendentes, do mais recente para o mais antigo. */
export function subscribeContactRequests(
  uid: string,
  onData: (requests: ContactRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `contactRequests/${uid}`),
    ContactRequestSchema,
    requests => onData(sortNewestFirst(requests)),
    onError,
  );
}

/** Pedidos enviados pendentes, do mais recente para o mais antigo. */
export function subscribeSentRequests(
  uid: string,
  onData: (requests: SentRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `sentRequests/${uid}`),
    SentRequestSchema,
    requests => onData(sortNewestFirst(requests)),
    onError,
  );
}
