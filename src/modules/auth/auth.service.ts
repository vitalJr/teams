import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { get, ref, serverTimestamp, update } from 'firebase/database';
import { auth, db } from '../../config/firebase';
import { AppError } from '../../lib/errors';
import { emailKey } from '../../lib/keys';
import type { Unsubscribe } from '../../lib/realtime';
import { parseInput } from '../../lib/validation';
import {
  EmailSchema,
  SignInInputSchema,
  SignUpInputSchema,
  UserProfileSchema,
  type UserProfile,
} from './auth.schema';

export type AuthUser = User;

/** Escuta login/logout. `null` = deslogado. Retorna a função que cancela o listener. */
export function subscribeAuthState(
  onChange: (user: AuthUser | null) => void,
): Unsubscribe {
  return onAuthStateChanged(auth, onChange);
}

export async function signUp(input: unknown): Promise<void> {
  const { name, email, password } = parseInput(SignUpInputSchema, input);
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  const registeredEmail = user.email ?? email;

  try {
    // Perfil + índice de e-mail gravados de forma atômica.
    await update(ref(db), {
      [`users/${user.uid}`]: {
        name,
        email: registeredEmail,
        createdAt: serverTimestamp(),
      },
      [`userEmails/${emailKey(registeredEmail)}`]: user.uid,
    });
  } catch (error) {
    // Sem perfil a conta fica inutilizável: desfaz o cadastro para permitir tentar de novo.
    await deleteUser(user).catch(deleteError => console.error(deleteError));
    throw error;
  }
}

export async function signIn(input: unknown): Promise<void> {
  const { email, password } = parseInput(SignInInputSchema, input);
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
  profileCache = null;
}

export async function requestPasswordReset(email: unknown): Promise<void> {
  const parsedEmail = parseInput(EmailSchema, email);
  await sendPasswordResetEmail(auth, parsedEmail);
}

/** Usuário autenticado ou erro — para serviços que exigem login. */
export function requireUser(): User {
  const user = auth.currentUser;
  if (user === null) {
    throw new AppError(
      'not-authenticated',
      'Sua sessão expirou. Entre novamente.',
    );
  }
  return user;
}

// Perfil do usuário logado guardado em memória: nome e e-mail quase nunca mudam,
// e assim enviar uma mensagem não precisa ler o banco toda vez (e funciona offline).
let profileCache: { uid: string; profile: UserProfile } | null = null;

/** Perfil do usuário logado. Lê o banco só na primeira vez por sessão. */
export async function getMyProfile(): Promise<UserProfile> {
  const { uid } = requireUser();
  if (profileCache?.uid === uid) {
    return profileCache.profile;
  }
  const profile = await getProfile(uid);
  profileCache = { uid, profile };
  return profile;
}

async function getProfile(uid: string): Promise<UserProfile> {
  const snapshot = await get(ref(db, `users/${uid}`));
  const parsed = UserProfileSchema.safeParse(snapshot.val());
  if (!parsed.success) {
    throw new AppError(
      'profile-missing',
      'Seu perfil não foi encontrado. Cadastre-se novamente.',
    );
  }
  return parsed.data;
}
