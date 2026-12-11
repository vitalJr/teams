import {
  get,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { z } from 'zod';
import { db } from '../../config/firebase';
import { AppError, isPermissionDenied } from '../../lib/errors';
import { emailKey } from '../../lib/keys';
import { subscribeList, type Unsubscribe } from '../../lib/realtime';
import { parseInput } from '../../lib/validation';
import { EmailSchema } from '../auth/auth.schema';
import { getMyProfile, requireUser } from '../auth/auth.service';
import {
  ContactRequestSchema,
  ContactSchema,
  type Contact,
  type ContactRequest,
} from './contacts.schema';

/** Envia um pedido de contato para o usuário dono do e-mail informado. */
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

  try {
    await set(ref(db, `contactRequests/${targetUid.data}/${user.uid}`), {
      name: profile.name,
      email: profile.email,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw await explainDeniedRequest(user.uid, targetUid.data, error);
    }
    throw error;
  }
}

/**
 * As regras rejeitam o pedido cruzado (BR-SEC-002), inclusive quando os dois
 * enviam ao mesmo tempo: relê o que o app pode ver para mostrar o motivo certo.
 * Outros motivos (o alvo já me tem como contato, conta excluída, pedido já
 * enviado) não podem ou não devem ser revelados: mensagem neutra (AGENTS.md §14).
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
  return new AppError(
    'request-not-allowed',
    'Não foi possível enviar o pedido para este usuário.',
  );
}

/** Falha se os dois já são contatos ou se `targetUid` já enviou um pedido para `uid`. */
async function assertCanRequest(uid: string, targetUid: string): Promise<void> {
  const [existingContact, receivedRequest] = await Promise.all([
    get(ref(db, `contacts/${uid}/${targetUid}`)),
    get(ref(db, `contactRequests/${uid}/${targetUid}`)),
  ]);
  if (existingContact.exists()) {
    throw new AppError(
      'already-contact',
      'Este usuário já está nos seus contatos.',
    );
  }
  // Evita dois pedidos cruzados entre as mesmas pessoas.
  if (receivedRequest.exists()) {
    throw new AppError(
      'request-already-received',
      'Este usuário já te enviou um pedido. Veja na aba Pedidos.',
    );
  }
}

/** Aceita o pedido: cria o contato dos dois lados e apaga o pedido, de forma atômica. */
export async function acceptContactRequest(
  request: ContactRequest,
): Promise<void> {
  const user = requireUser();
  const profile = await getMyProfile();

  await update(ref(db), {
    [`contacts/${user.uid}/${request.id}`]: {
      name: request.name,
      email: request.email,
      createdAt: serverTimestamp(),
    },
    [`contacts/${request.id}/${user.uid}`]: {
      name: profile.name,
      email: profile.email,
      createdAt: serverTimestamp(),
    },
    [`contactRequests/${user.uid}/${request.id}`]: null,
  });
}

export async function declineContactRequest(
  requesterUid: string,
): Promise<void> {
  const user = requireUser();
  await remove(ref(db, `contactRequests/${user.uid}/${requesterUid}`));
}

export function subscribeContacts(
  uid: string,
  onData: (contacts: Contact[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `contacts/${uid}`),
    ContactSchema,
    contacts => onData(contacts.sort((a, b) => a.name.localeCompare(b.name))),
    onError,
  );
}

/** Prazo de um pedido pendente, contado do `createdAt` (BR-REQ-007). */
export const REQUEST_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;

/** `true` quando o pedido já venceu (30 dias ou mais desde o envio). */
export function isRequestExpired(
  request: Pick<ContactRequest, 'createdAt'>,
  now: number,
): boolean {
  return now - request.createdAt >= REQUEST_EXPIRY_MS;
}

/**
 * Pedidos recebidos que aparecem na lista: os pendentes (aceitos e recusados
 * saem do nó) e não vencidos, do mais recente para o mais antigo (BR-REQ-010,
 * FR-UNR-005). O tamanho desta lista é o badge da aba Pedidos (BR-UNR-003).
 */
export function visibleReceivedRequests(
  requests: readonly ContactRequest[],
  now: number,
): ContactRequest[] {
  return requests
    .filter(request => !isRequestExpired(request, now))
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
}

export function subscribeContactRequests(
  uid: string,
  onData: (requests: ContactRequest[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `contactRequests/${uid}`),
    ContactRequestSchema,
    onData,
    onError,
  );
}
