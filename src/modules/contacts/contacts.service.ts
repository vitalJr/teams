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
import { AppError } from '../../lib/errors';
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

  const [profile, existingContact, receivedRequest] = await Promise.all([
    getMyProfile(),
    get(ref(db, `contacts/${user.uid}/${targetUid.data}`)),
    get(ref(db, `contactRequests/${user.uid}/${targetUid.data}`)),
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

  await set(ref(db, `contactRequests/${targetUid.data}/${user.uid}`), {
    name: profile.name,
    email: profile.email,
    createdAt: serverTimestamp(),
  });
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
