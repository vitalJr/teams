// Excluir a própria conta (STEP-DEL-02, FR-DEL-001, BR-DEL-005, BR-DEL-012,
// BR-DEL-013; ordem e W30 em docs/data-model/write-sets.md).
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';
import {
  get,
  increment,
  onValue,
  ref,
  serverTimestamp,
  update,
} from 'firebase/database';
import { Keyboard } from 'react-native';
import { db } from '../../config/firebase';
import {
  buildAccountDeletionUpdate,
  DELETION_FAILED_MESSAGE,
  deletionScreen,
  type AccountDeletionInput,
  type DeletionFacts,
  type DeletionGroup,
  type DeletionScreen,
  type WrittenComment,
  type WrittenLike,
} from '../../lib/account-deletion';
import type { MyCommentRef } from '../../lib/comments';
import { mapWithConcurrency } from '../../lib/concurrency';
import { AppError, isPermissionDenied } from '../../lib/errors';
import { isGroupChatId } from '../../lib/keys';
import type { WrittenScrapRef } from '../../lib/scraps';
import type { Unsubscribe } from '../../lib/realtime';
import { TimeoutError, withTimeout } from '../../lib/timeout';
import {
  deleteLogin,
  reauthenticateForDeletion,
  signOutDeletedAccount,
} from '../auth/auth.service';
import { discardSessionData } from '../chat/chat.service';
import { deleteExportFiles } from '../export/export-file.service';
import { ChatMemberSchema } from '../groups/group.schema';
import { discardPostImages } from '../social/post-images';
import { readComment, readMyComments } from '../social/comments.service';
import { readIsLiked, readMyLikes } from '../social/likes.service';
import { readMyReports } from '../social/reports.service';
import { readMyVisitedOwnerUids } from '../social/visits.service';
import { clearPreviewCache } from '../social/preview-cache';
import { parseWrittenScraps } from '../social/scraps.schema';
import { endPresenceBeforeSignOut } from '../presence/presence.service';

/** BR-DEL-013: sem a resposta do W30 nesse tempo, o resultado é incerto. */
export const DELETION_WRITE_TIMEOUT_MS = 10000;

/** Leituras do passo 2 e do marcador; sem conexão o `get()` não falha sozinho. */
export const DELETION_READ_TIMEOUT_MS = 10000;

/**
 * Leituras por id do passo 2 em andamento ao mesmo tempo (curtidas e, no
 * SOC-06, comentários): milhares de uma vez estourariam o prazo de cada uma.
 */
export const DELETION_READS_IN_FLIGHT = 50;

/** Pendência "incerto" no aparelho: o uid de quem estava excluindo. */
export const UNCERTAIN_DELETION_KEY = 'teams.accountDeletion.uncertainUid';

/** Quem decide a tela da sessão: `none` = o fluxo normal. */
export type DeletionPhase = 'none' | 'uncertain' | 'incomplete';

export type AccountDeletionState = {
  phase: DeletionPhase;
  /** Resultado incerto: "Verificando…" visível. */
  isChecking: boolean;
  /** Login com "Sua conta foi excluída." */
  hasDeletedNotice: boolean;
  /** Voltou do incerto sem marcador: refazer Conta → Excluir → Confirmar. */
  returnsToConfirm: boolean;
};

const INITIAL_STATE: AccountDeletionState = {
  phase: 'none',
  isChecking: false,
  hasDeletedNotice: false,
  returnsToConfirm: false,
};

let state = INITIAL_STATE;
const listeners = new Set<() => void>();

function setState(changes: Partial<AccountDeletionState>) {
  state = { ...state, ...changes };
  listeners.forEach(listener => listener());
}

export const getAccountDeletionState = (): AccountDeletionState => state;

export function subscribeAccountDeletion(listener: () => void): Unsubscribe {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** O aviso do Login some ao tocar em "Entrar" ou ao sair do Login. */
export const dismissDeletedNotice = (): void => {
  if (state.hasDeletedNotice) {
    setState({ hasDeletedNotice: false });
  }
};

/** A pilha já foi refeita até "Confirmar exclusão". */
export const clearReturnToConfirm = (): void => {
  if (state.returnsToConfirm) {
    setState({ returnsToConfirm: false });
  }
};

// Uid que está sendo excluído neste aparelho: o próprio marcador que aparece
// (já na escrita otimista) não é "outro aparelho" (write-sets, BR-DEL-012).
let deletingUid: string | null = null;
// W30 deste processo, enquanto pendente: no mesmo processo vale só ele.
let pendingWrite: Promise<void> | null = null;

const markerRef = (uid: string) => ref(db, `deletedUsers/${uid}`);

async function readOwnMarker(uid: string): Promise<boolean> {
  const snapshot = await withTimeout(
    get(markerRef(uid)),
    DELETION_READ_TIMEOUT_MS,
  );
  return snapshot.exists();
}

const NO_FACTS: DeletionFacts = {
  write: 'none',
  hasTimedOut: false,
  isUncertainStored: false,
  marker: 'unknown',
  loginDeletion: 'none',
};

/** Aplica a tela decidida por `deletionScreen` e a pendência guardada. */
function showScreen(screen: DeletionScreen, uid: string) {
  if (screen === 'uncertain') {
    storeUncertain(uid);
    setState({ phase: 'uncertain' });
    return;
  }
  if (screen === 'confirm') {
    return;
  }
  forgetUncertain();
  if (screen === 'incomplete') {
    setState({ phase: 'incomplete', isChecking: false });
  } else if (screen === 'login') {
    setState({ ...INITIAL_STATE, hasDeletedNotice: true });
  } else {
    setState({
      phase: 'none',
      isChecking: false,
      returnsToConfirm: state.phase === 'uncertain',
    });
  }
}

// O aparelho guarda a pendência sem travar o fluxo; falha só é registrada.
function storeUncertain(uid: string) {
  AsyncStorage.setItem(UNCERTAIN_DELETION_KEY, uid).catch(error =>
    console.error(error),
  );
}

function forgetUncertain() {
  AsyncStorage.removeItem(UNCERTAIN_DELETION_KEY).catch(error =>
    console.error(error),
  );
}

async function storedUncertainUid(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY);
  } catch (error) {
    console.error(error);
    return null;
  }
}

async function readKeys(path: string): Promise<string[]> {
  const snapshot = await withTimeout(
    get(ref(db, path)),
    DELETION_READ_TIMEOUT_MS,
  );
  const value: unknown = snapshot.val();
  return value !== null && typeof value === 'object' ? Object.keys(value) : [];
}

/** `socialOut/me/scraps`: os recados que escrevi nos outros (W30, STEP-SOC-02). */
async function readWrittenScraps(uid: string): Promise<WrittenScrapRef[]> {
  const snapshot = await withTimeout(
    get(ref(db, `socialOut/${uid}/scraps`)),
    DELETION_READ_TIMEOUT_MS,
  );
  return parseWrittenScraps(snapshot.val());
}

/**
 * `socialOut/me/likes` e, para cada curtida em postagem de outra pessoa, se
 * ela ainda existe (W30, STEP-SOC-05): só a que existe desce o contador.
 */
async function readWrittenLikes(uid: string): Promise<WrittenLike[]> {
  const likes = await readMyLikes(uid);
  return mapWithConcurrency(likes, DELETION_READS_IN_FLIGHT, async like => ({
    ...like,
    isStillLiked:
      like.postAuthorUid !== uid &&
      (await readIsLiked(uid, like.postAuthorUid, like.postId)),
  }));
}

/**
 * `socialOut/me/comments` e, para cada comentário em postagem de outra
 * pessoa, se ele ainda existe (W30, STEP-SOC-06): só o que existe sai com o
 * −k. O autor lê o próprio por id mesmo sem ser contato; negado = o
 * comentário não existe mais (a regra só deixa o ex-contato ler o que é dele).
 */
async function readWrittenComments(uid: string): Promise<WrittenComment[]> {
  const comments = await readMyComments(uid);
  return mapWithConcurrency(comments, DELETION_READS_IN_FLIGHT, async comment => ({
    ...comment,
    isStillThere:
      comment.postAuthorUid !== uid && (await isMyCommentStillThere(comment)),
  }));
}

async function isMyCommentStillThere(comment: MyCommentRef): Promise<boolean> {
  try {
    const found = await readComment(
      { authorUid: comment.postAuthorUid, id: comment.postId },
      comment.commentId,
    );
    return found !== null;
  } catch (error) {
    if (isPermissionDenied(error)) {
      return false;
    }
    throw error;
  }
}

/**
 * Grupo como está agora: ativo (com a lista, para a promoção), já saí (as
 * regras só me deixam ler a minha entrada) ou sem entrada minha (`null`).
 */
async function readGroup(
  uid: string,
  groupId: string,
): Promise<DeletionGroup | null> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `chatMembers/${groupId}`)),
      DELETION_READ_TIMEOUT_MS,
    );
    const members = toMemberRecords(snapshot.val());
    const me = members.find(member => member.id === uid);
    if (me === undefined) {
      return null;
    }
    return me.leftAt === undefined
      ? { groupId, status: 'active', members }
      : { groupId, status: 'left' };
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
  }
  const myEntry = await withTimeout(
    get(ref(db, `chatMembers/${groupId}/${uid}`)),
    DELETION_READ_TIMEOUT_MS,
  );
  return myEntry.exists() ? { groupId, status: 'left' } : null;
}

function toMemberRecords(value: unknown) {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([memberUid, entry]) => {
    const parsed = ChatMemberSchema.safeParse(entry);
    return parsed.success ? [{ ...parsed.data, id: memberUid }] : [];
  });
}

/** Passo 2: lê no servidor tudo de que o W30 precisa. */
async function readDeletionInput(
  uid: string,
  email: string,
): Promise<AccountDeletionInput> {
  const [
    contactUids,
    receivedFromUids,
    sentToUids,
    chatIds,
    writtenScraps,
    testimonialOwnerUids,
    writtenLikes,
    writtenComments,
    visitedOwnerUids,
    myReports,
  ] = await Promise.all([
    readKeys(`contacts/${uid}`),
    readKeys(`contactRequests/${uid}`),
    readKeys(`sentRequests/${uid}`),
    readKeys(`conversations/${uid}`),
    readWrittenScraps(uid),
    // `socialOut/me/testimonials`: depoimentos que escrevi (STEP-SOC-03).
    readKeys(`socialOut/${uid}/testimonials`),
    readWrittenLikes(uid),
    readWrittenComments(uid),
    // `socialOut/me/visits`: perfis que visitei (STEP-SOC-08).
    readMyVisitedOwnerUids(uid),
    // `socialOut/me/reports`: denúncias que fiz (STEP-SOC-09).
    readMyReports(uid),
  ]);
  const groups = await Promise.all(
    chatIds.filter(isGroupChatId).map(groupId => readGroup(uid, groupId)),
  );
  return {
    myUid: uid,
    myEmail: email,
    contactUids,
    receivedFromUids,
    sentToUids,
    chatIds,
    groups: groups.filter(group => group !== null),
    writtenScraps,
    testimonialOwnerUids,
    writtenLikes,
    writtenComments,
    visitedOwnerUids,
    myReports,
    timestamp: serverTimestamp(),
    counterIncrement: increment,
  };
}

/**
 * W30 numa única gravação. Negado = nada foi apagado; a causa esperada é uma
 * corrida no grupo: relê e grava de novo uma vez (write-sets).
 */
async function writeDeletion(input: AccountDeletionInput): Promise<void> {
  try {
    await update(ref(db), buildAccountDeletionUpdate(input));
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
    const fresh = await readDeletionInput(input.myUid, input.myEmail);
    await update(ref(db), buildAccountDeletionUpdate(fresh));
  }
}

/**
 * Exclusão ao mesmo tempo em dois aparelhos: o outro gravou o marcador
 * primeiro, e este recebe só negações. Na negação final, o marcador lido no
 * servidor diz que os dados já foram apagados: falta só o login (passo 5).
 */
async function isDeletedElsewhere(
  error: unknown,
  uid: string,
): Promise<boolean> {
  if (!isPermissionDenied(error)) {
    return false;
  }
  try {
    return await readOwnMarker(uid);
  } catch {
    return false;
  }
}

const deletionFailed = () =>
  new AppError('account-deletion-failed', DELETION_FAILED_MESSAGE);

/** Passo 2 antes de gravar: tempo esgotado segue como "Sem conexão…". */
async function readBeforeWriting(
  uid: string,
  email: string,
): Promise<AccountDeletionInput> {
  try {
    return await readDeletionInput(uid, email);
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw error;
    }
    console.error(error);
    throw deletionFailed();
  }
}

/**
 * Excluir a própria conta (FR-DEL-001). Erros antes de gravar sobem para a
 * tela ("Senha incorreta.", "Sem conexão com a internet.", "Muitas
 * tentativas…", "Não foi possível excluir sua conta…"). Depois de 10 s sem
 * resposta do W30, a tela da sessão passa a ser a do resultado incerto, e a
 * promessa continua decidindo (BR-DEL-013).
 */
export async function deleteMyAccount(password: string): Promise<void> {
  const user = await reauthenticateForDeletion(password);
  const input = await readBeforeWriting(user.uid, user.email ?? '');
  // Antes de gravar: o "digitando" e a presença param (W26b).
  const resumePresence = await endPresenceBeforeSignOut();
  deletingUid = user.uid;
  const writing = writeDeletion(input);
  pendingWrite = writing;
  const timer = setTimeout(
    () =>
      showScreen(
        deletionScreen({ ...NO_FACTS, write: 'pending', hasTimedOut: true }),
        user.uid,
      ),
    DELETION_WRITE_TIMEOUT_MS,
  );
  try {
    await writing;
  } catch (error) {
    if (!(await isDeletedElsewhere(error, user.uid))) {
      deletingUid = null;
      resumePresence();
      if (!isPermissionDenied(error)) {
        console.error(error);
      }
      showScreen(deletionScreen({ ...NO_FACTS, write: 'rejected' }), user.uid);
      throw deletionFailed();
    }
  } finally {
    clearTimeout(timer);
    pendingWrite = null;
  }
  await deleteLoginAfterWrite(user);
}

/**
 * Limpeza local da exclusão (S-DEL-6): dados da sessão, o arquivo de "Baixar
 * meus dados" (Q-DEL-8 = B) e as imagens das postagens (BR-SOC-018). Nenhuma
 * dessas limpezas lança.
 */
function discardLocalData() {
  discardSessionData();
  deleteExportFiles();
  discardPostImages();
  clearPreviewCache();
}

/** Passo 5, só com o W30 confirmado: limpa o aparelho e apaga o login. */
async function deleteLoginAfterWrite(user: User) {
  discardLocalData();
  const facts: DeletionFacts = { ...NO_FACTS, write: 'resolved' };
  try {
    await deleteLogin(user);
    showScreen(deletionScreen({ ...facts, loginDeletion: 'done' }), user.uid);
  } catch (error) {
    console.error(error);
    showScreen(deletionScreen({ ...facts, loginDeletion: 'failed' }), user.uid);
  }
}

/** "Concluir exclusão" (BR-DEL-005): reautentica e apaga o login. Nada é gravado. */
export async function completeAccountDeletion(password: string): Promise<void> {
  const user = await reauthenticateForDeletion(password);
  deletingUid = user.uid;
  discardLocalData();
  try {
    await deleteLogin(user);
  } catch (error) {
    console.error(error);
    throw deletionFailed();
  }
  showScreen(deletionScreen({ ...NO_FACTS, loginDeletion: 'done' }), user.uid);
}

/**
 * Ao entrar (todo login e toda abertura com sessão), antes de qualquer outra
 * leitura: a pendência "incerto" guardada ou o próprio marcador decidem a
 * tela. `true` quando a exclusão é dona da sessão. Rejeita se o marcador não
 * puder ser lido (o perfil fica com a tela de erro, BR-SEC-004a).
 */
export async function checkOwnDeletionAtSignIn(uid: string): Promise<boolean> {
  const storedUid = await storedUncertainUid();
  if (storedUid === uid) {
    showScreen(deletionScreen({ ...NO_FACTS, isUncertainStored: true }), uid);
    return true;
  }
  if (storedUid !== null) {
    // Pendência de outra conta: não vale para esta.
    forgetUncertain();
  }
  const hasMarker = await readOwnMarker(uid);
  const screen = deletionScreen({
    ...NO_FACTS,
    marker: hasMarker ? 'present' : 'absent',
  });
  showScreen(screen, uid);
  return screen === 'incomplete';
}

let isCheckingUncertain = false;

/**
 * Resultado incerto (BR-DEL-013): confere ao abrir o app e a cada volta da
 * conexão. No mesmo processo decide a promessa do W30; num processo novo, o
 * marcador lido no servidor. Se a leitura falhar, a tela continua e tenta de
 * novo na próxima volta da conexão (P-DEL-D4 = A, sem botão).
 */
export async function checkUncertainDeletion(uid: string): Promise<void> {
  if (state.phase !== 'uncertain' || isCheckingUncertain) {
    return;
  }
  setState({ isChecking: true });
  if (pendingWrite !== null) {
    return;
  }
  isCheckingUncertain = true;
  try {
    const hasMarker = await readOwnMarker(uid);
    showScreen(
      deletionScreen({
        ...NO_FACTS,
        isUncertainStored: true,
        marker: hasMarker ? 'present' : 'absent',
      }),
      uid,
    );
  } catch {
    setState({ isChecking: false });
  } finally {
    isCheckingUncertain = false;
  }
}

/** A conexão caiu de novo durante a conferência do mesmo processo. */
export const stopUncertainCheck = (): void => {
  if (state.isChecking && pendingWrite !== null) {
    setState({ isChecking: false });
  }
};

/**
 * Outro aparelho excluiu a conta (BR-DEL-012): limpa o aparelho, mostra o
 * aviso e sai sem gravar nada (as regras negam tudo do uid marcado).
 */
function leaveDeletedAccount(uid: string) {
  if (deletingUid === uid || state.phase !== 'none') {
    return;
  }
  deletingUid = uid;
  // As telas, folhas e o visualizador fecham com a troca para o Login.
  Keyboard.dismiss();
  discardLocalData();
  setState({ ...INITIAL_STATE, hasDeletedNotice: true });
  signOutDeletedAccount().catch(error => console.error(error));
}

/** Ouve o próprio marcador durante a sessão (~40 B). Erro de leitura não muda nada. */
export function watchOwnDeletion(uid: string): Unsubscribe {
  return onValue(
    markerRef(uid),
    snapshot => {
      if (snapshot.exists()) {
        leaveDeletedAccount(uid);
      }
    },
    () => undefined,
  );
}

let isRecheckingOwnMarker = false;

/**
 * Reforço do BR-DEL-012: um listener cancelado com `permission_denied` pode
 * ser o marcador (V10). Lê o próprio marcador uma vez por vez.
 */
export async function recheckOwnDeletion(uid: string): Promise<void> {
  if (isRecheckingOwnMarker || deletingUid === uid) {
    return;
  }
  isRecheckingOwnMarker = true;
  try {
    if (await readOwnMarker(uid)) {
      leaveDeletedAccount(uid);
    }
  } catch {
    // Sem resposta: o listener do marcador continua valendo.
  } finally {
    isRecheckingOwnMarker = false;
  }
}

/** Só para testes: volta ao estado inicial. */
export function resetAccountDeletionForTests(): void {
  state = INITIAL_STATE;
  deletingUid = null;
  pendingWrite = null;
  isCheckingUncertain = false;
  isRecheckingOwnMarker = false;
}
