import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import { get, onValue, ref, update } from 'firebase/database';
import { auth, db } from '../../config/firebase';
import {
  AppError,
  firebaseErrorCode,
  isPermissionDenied,
} from '../../lib/errors';
import type { Unsubscribe } from '../../lib/realtime';
import { deleteExportFiles } from '../export/export-file.service';
import { clearPreviewCache } from '../social/preview-cache';
import { endPresenceBeforeSignOut } from '../presence/presence.service';
import { signUpProfileWrite } from '../profile/profile.writes';
import { TimeoutError, withTimeout } from '../../lib/timeout';
import { parseInput } from '../../lib/validation';
import {
  ChangePasswordInputSchema,
  CompleteProfileInputSchema,
  EmailSchema,
  PASSWORD_MIN_LENGTH,
  SignInInputSchema,
  SignUpInputSchema,
  UserProfileSchema,
  type SignUpInput,
  type UserProfile,
} from './auth.schema';

export type AuthUser = User;

const noop = () => undefined;

/** Escuta login/logout. `null` = deslogado. Retorna a função que cancela o listener. */
export function subscribeAuthState(
  onChange: (user: AuthUser | null) => void,
): Unsubscribe {
  return onAuthStateChanged(auth, onChange);
}

// Cadastro em andamento. Fica registrado ANTES de criar a conta: o Auth avisa
// a sessão nova durante `createUserWithEmailAndPassword`, antes de o perfil ser
// gravado. A falha é tratada no próprio `signUp`; quem espera só precisa saber
// que acabou.
let pendingSignUp: Promise<void> | null = null;

export async function signUp(input: unknown): Promise<void> {
  const parsed = parseInput(SignUpInputSchema, input);
  // `then` adia a criação da conta para depois do registro abaixo.
  const signingUp = Promise.resolve().then(() => createAccount(parsed));
  const pending = signingUp.then(noop, noop);
  pendingSignUp = pending;
  try {
    await signingUp;
  } finally {
    if (pendingSignUp === pending) {
      pendingSignUp = null;
    }
  }
}

async function createAccount({ name, email, password }: SignUpInput) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  try {
    await writeProfile(user.uid, name, user.email ?? email);
  } catch (error) {
    // Sem perfil a conta fica inutilizável: desfaz o cadastro para permitir tentar de novo.
    await deleteUser(user).catch(deleteError => console.error(deleteError));
    console.error(error);
    throw new AppError(
      'sign-up-failed',
      'Não foi possível concluir o cadastro. Tente criar a conta de novo.',
    );
  }
  // BR-ACS-002: sem esperar; uma falha não desfaz o cadastro (o aviso tem
  // "Reenviar e-mail").
  sendVerificationTo(user).catch(error => console.error(error));
}

/** Tempo máximo das chamadas da verificação de e-mail (sem internet, desiste). */
export const EMAIL_VERIFICATION_TIMEOUT_MS = 10000;

function sendVerificationTo(user: User): Promise<void> {
  // O texto do e-mail vem dos modelos do Firebase Auth, em português.
  auth.languageCode = 'pt-BR';
  return withTimeout(
    sendEmailVerification(user),
    EMAIL_VERIFICATION_TIMEOUT_MS,
  );
}

/** "Reenviar e-mail" do aviso "Confirme seu e-mail" (FR-ACS-002). */
export function resendVerificationEmail(): Promise<void> {
  return sendVerificationTo(requireUser());
}

/**
 * Recarrega o usuário no Firebase Auth e diz se o e-mail já foi confirmado
 * (BR-ACS-006). Rejeita sem internet: quem chama decide se mostra o erro.
 */
export async function reloadEmailVerified(): Promise<boolean> {
  const user = requireUser();
  await withTimeout(reload(user), EMAIL_VERIFICATION_TIMEOUT_MS);
  return user.emailVerified;
}

/** `emailVerified` guardado na sessão de `uid`, sem rede (usado quando a recarga falha). */
export function isEmailVerifiedLocally(uid: string): boolean {
  const user = auth.currentUser;
  return user?.uid === uid && user.emailVerified;
}

/**
 * Grava perfil, índice de e-mail e perfil público numa única operação (W1).
 * `email` deve ser exatamente o do Auth: as regras o comparam com `auth.token.email`.
 */
function writeProfile(uid: string, name: string, email: string): Promise<void> {
  return update(ref(db), signUpProfileWrite(uid, name, email));
}

/** Tempo máximo da gravação do "Complete seu cadastro". */
export const PROFILE_WRITE_TIMEOUT_MS = 10000;

const PROFILE_NOT_ALLOWED_MESSAGE =
  'Não foi possível concluir o cadastro. Fale com o suporte.';

/** "Complete seu cadastro" (FR-SEC-004): grava o perfil da conta logada. */
export async function completeProfile(input: unknown): Promise<void> {
  const { name } = parseInput(CompleteProfileInputSchema, input);
  const user = requireUser();
  if (user.email === null) {
    throw new AppError('profile-not-allowed', PROFILE_NOT_ALLOWED_MESSAGE);
  }
  try {
    // Offline o update() fica na fila e não termina: desiste depois de um tempo.
    await withTimeout(
      writeProfile(user.uid, name, user.email),
      PROFILE_WRITE_TIMEOUT_MS,
    );
  } catch (error) {
    // Ex.: o índice de e-mail já aponta para outra conta (§9). Não revela o motivo.
    if (isPermissionDenied(error)) {
      throw new AppError('profile-not-allowed', PROFILE_NOT_ALLOWED_MESSAGE);
    }
    throw error;
  }
  // `createdAt` real é o do servidor; o cache só é usado por nome e e-mail.
  profileCache = {
    uid: user.uid,
    profile: { name, email: user.email, createdAt: Date.now() },
  };
}

export async function signIn(input: unknown): Promise<void> {
  const { email, password } = parseInput(SignInInputSchema, input);
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signOut(): Promise<void> {
  // Ainda logado: as regras só aceitam a gravação offline do próprio dono.
  const resumePresence = await endPresenceBeforeSignOut();
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    // Continua logado: a presença volta a funcionar.
    resumePresence();
    throw error;
  }
  profileCache = null;
  // O arquivo de "Baixar meus dados" não fica para a próxima conta (Q-DEL-8 = B).
  deleteExportFiles();
  // Nem as prévias das postagens guardadas no aparelho (BR-SOC-018).
  clearPreviewCache();
}

export async function requestPasswordReset(email: unknown): Promise<void> {
  const parsedEmail = parseInput(EmailSchema, email);
  try {
    await sendPasswordResetEmail(auth, parsedEmail);
  } catch (error) {
    // CUR-03: e-mail sem conta conta como sucesso, para a tela mostrar a mesma
    // mensagem neutra e não revelar se o e-mail está cadastrado.
    if (firebaseErrorCode(error) !== 'auth/user-not-found') {
      throw error;
    }
  }
}

/** Tempo máximo de cada chamada da troca de senha (sem internet, desiste). */
export const PASSWORD_CHANGE_TIMEOUT_MS = 10000;

/**
 * Troca a senha de quem está logado (FR-ACS-003): reautentica com a senha
 * atual (BR-ACS-004) e só então troca. A sessão continua aberta.
 */
export async function changePassword(input: unknown): Promise<void> {
  const { currentPassword, newPassword } = parseInput(
    ChangePasswordInputSchema,
    input,
  );
  const user = requireUser();
  if (user.email === null) {
    throw new AppError(
      'unexpected',
      'Ocorreu um erro inesperado. Tente novamente.',
    );
  }
  await reauthenticate(user, user.email, currentPassword);
  await updatePasswordOf(user, newPassword);
}

async function reauthenticate(
  user: User,
  email: string,
  password: string,
  wrongPasswordMessage = 'Senha atual incorreta.',
) {
  try {
    await withTimeout(
      reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(email, password),
      ),
      PASSWORD_CHANGE_TIMEOUT_MS,
    );
  } catch (error) {
    // Só aqui a senha errada vira "Senha atual incorreta.": o login continua
    // com a mensagem neutra (FIREBASE_MESSAGES, PR #38). Sem internet e
    // tempo esgotado seguem como "Sem conexão com a internet." (BR-ACS-008).
    const code = firebaseErrorCode(error);
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      throw new AppError('wrong-current-password', wrongPasswordMessage);
    }
    throw error;
  }
}

/**
 * Reautenticação da exclusão de conta (BR-DEL-001, S-DEL-8): senha errada vira
 * "Senha incorreta." (só nesta tela); sem internet e tempo esgotado seguem
 * como "Sem conexão com a internet.". Devolve o usuário reautenticado.
 */
export async function reauthenticateForDeletion(
  password: string,
): Promise<User> {
  const user = requireUser();
  if (user.email === null) {
    throw new AppError(
      'unexpected',
      'Ocorreu um erro inesperado. Tente novamente.',
    );
  }
  await reauthenticate(user, user.email, password, 'Senha incorreta.');
  return user;
}

/** Tempo máximo do `deleteUser()` (passo 5); sem resposta conta como falha. */
export const LOGIN_DELETION_TIMEOUT_MS = 10000;

/** Passo 5 da exclusão: apaga o login. O Auth encerra a sessão sozinho. */
export async function deleteLogin(user: User): Promise<void> {
  await withTimeout(deleteUser(user), LOGIN_DELETION_TIMEOUT_MS);
  profileCache = null;
}

/**
 * Sai da conta excluída em outro aparelho (BR-DEL-012): sem gravar presença
 * (as regras já negam tudo do uid marcado).
 */
export async function signOutDeletedAccount(): Promise<void> {
  profileCache = null;
  await firebaseSignOut(auth);
  clearPreviewCache();
}

async function updatePasswordOf(user: User, newPassword: string) {
  try {
    await withTimeout(
      updatePassword(user, newPassword),
      PASSWORD_CHANGE_TIMEOUT_MS,
    );
  } catch (error) {
    const code = firebaseErrorCode(error);
    if (code === 'auth/weak-password') {
      throw new AppError(
        'weak-password',
        `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
      );
    }
    // A senha atual já foi aceita: a troca pode ter acontecido (BR-ACS-008).
    if (
      error instanceof TimeoutError ||
      code === 'auth/network-request-failed'
    ) {
      throw new AppError(
        'password-change-unconfirmed',
        'Não foi possível confirmar a troca. Se a senha atual não funcionar mais, use a nova.',
      );
    }
    throw error;
  }
}

/** Uid de quem está logado agora, ou `null`. */
export function getCurrentUid(): string | null {
  return auth.currentUser?.uid ?? null;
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

/**
 * Atualiza o nome do perfil em memória depois de gravá-lo (W2, W1b): os
 * envios que copiam o meu nome (W3, W6, W11) são comparados pelas regras com
 * `users/{uid}/name`, e um nome velho no cache os faria ser negados.
 */
export function rememberMyName(uid: string, name: string): void {
  if (profileCache?.uid === uid) {
    profileCache = { uid, profile: { ...profileCache.profile, name } };
  }
}

/**
 * Relê `users/me` e atualiza o cache. Devolve o perfil novo quando o nome é
 * diferente de `used` (ex.: trocado em outro aparelho), senão `null`.
 */
async function refreshMyProfileIfRenamed(used: {
  name: string;
}): Promise<UserProfile | null> {
  const { uid } = requireUser();
  const snapshot = await withTimeout(
    get(ref(db, `users/${uid}`)),
    PROFILE_READ_TIMEOUT_MS,
  );
  const check = classifyProfile(snapshot.val());
  if (check.status !== 'valid') {
    return null;
  }
  profileCache = { uid, profile: check.profile };
  return check.profile.name === used.name ? null : check.profile;
}

/**
 * Gravações que copiam o meu nome (W3, W6, W11) são negadas se o nome do
 * cache estiver velho (write-sets W2). Numa negação, relê `users/me` e, se o
 * nome mudou, tenta `write` uma vez com o perfil novo; senão, devolve o erro
 * original. Se a releitura falhar, sobe o erro dela (não é uma recusa final).
 */
export async function retryIfMyNameWasStale(
  error: unknown,
  used: { name: string },
  write: (profile: UserProfile) => Promise<void>,
): Promise<void> {
  if (!isPermissionDenied(error)) {
    throw error;
  }
  const fresh = await refreshMyProfileIfRenamed(used);
  if (fresh === null) {
    throw error;
  }
  await write(fresh);
}

/** Perfil do usuário logado. Lê o banco só na primeira vez por sessão. */
export async function getMyProfile(): Promise<UserProfile> {
  const { uid } = requireUser();
  if (profileCache?.uid === uid) {
    return profileCache.profile;
  }
  const check = await checkProfile(uid);
  if (check.status !== 'valid') {
    throw new AppError(
      'profile-missing',
      'Seu perfil não foi encontrado. Cadastre-se novamente.',
    );
  }
  return check.profile;
}

/**
 * Escuta o perfil de quem está logado (nome e e-mail da aba Conta, FR-ACS-005).
 * Perfil ausente ou inválido vira um erro neutro: quem está logado não deve ver
 * "cadastre-se novamente" (o "Complete seu cadastro" cuida disso no login).
 */
export function subscribeMyProfile(
  uid: string,
  onData: (profile: UserProfile) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `users/${uid}`),
    snapshot => {
      const check = classifyProfile(snapshot.val());
      if (check.status === 'valid') {
        profileCache = { uid, profile: check.profile };
        onData(check.profile);
      } else {
        onError(
          new AppError(
            'profile-unavailable',
            'Não foi possível carregar seu perfil.',
          ),
        );
      }
    },
    onError,
  );
}

/** Resultado de uma leitura bem-sucedida de `users/{uid}` (BR-SEC-004). */
export type ProfileCheck =
  | { status: 'valid'; profile: UserProfile }
  | { status: 'missing' }
  | { status: 'invalid' };

/** Classifica o valor lido: só a verificação mínima, sem as regras do nome. */
export function classifyProfile(value: unknown): ProfileCheck {
  if (value === null || value === undefined) {
    return { status: 'missing' };
  }
  const parsed = UserProfileSchema.safeParse(value);
  return parsed.success
    ? { status: 'valid', profile: parsed.data }
    : { status: 'invalid' };
}

/** Sem conexão o `get()` não falha sozinho: desiste depois deste tempo. */
export const PROFILE_READ_TIMEOUT_MS = 10000;

/**
 * Lê e classifica o perfil. Se a leitura falhar (sem internet, erro do servidor
 * ou permissão), rejeita: o perfil pode existir (BR-SEC-004a).
 */
export async function checkProfile(uid: string): Promise<ProfileCheck> {
  if (pendingSignUp !== null) {
    await pendingSignUp;
  }
  const snapshot = await withTimeout(
    get(ref(db, `users/${uid}`)),
    PROFILE_READ_TIMEOUT_MS,
  );
  const check = classifyProfile(snapshot.val());
  if (check.status === 'valid') {
    profileCache = { uid, profile: check.profile };
  }
  return check;
}
