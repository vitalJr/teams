// Excluir a própria conta (STEP-DEL-02, FR-DEL-001, write-sets W30, screens.md §16.2).
import { leaveOutcome, type MemberRecord } from './group-info';
import { emailKey, peerUid } from './keys';
import type { MyCommentRef } from './comments';
import type { MyLikeRef } from './likes';
import { buildMyReportsRemoval, type MyReportRef } from './reports';
import type { WrittenScrapRef } from './scraps';

export const DELETE_ACCOUNT_TITLE = 'Excluir conta';
export const DELETE_ACCOUNT_HINT = 'Abre as informações sobre a exclusão.';
export const WRONG_PASSWORD_MESSAGE = 'Senha incorreta.';
export const DELETION_FAILED_MESSAGE =
  'Não foi possível excluir sua conta. Tente novamente.';
export const ACCOUNT_DELETED_NOTICE = 'Sua conta foi excluída.';

/** Grupo em `conversations/me`, como estava no momento da leitura (passo 2). */
export type DeletionGroup =
  | { groupId: string; status: 'active'; members: readonly MemberRecord[] }
  | { groupId: string; status: 'left' };

/** O que o W30 precisa saber, lido logo antes (write-sets, STEP-DEL-02, passo 2). */
export type AccountDeletionInput = {
  myUid: string;
  myEmail: string;
  contactUids: readonly string[];
  /** Quem me enviou pedido (`contactRequests/me`). */
  receivedFromUids: readonly string[];
  /** A quem enviei pedido (`sentRequests/me`). */
  sentToUids: readonly string[];
  /** Todas as chaves de `conversations/me` (1:1 e grupo). */
  chatIds: readonly string[];
  groups: readonly DeletionGroup[];
  /** Recados que escrevi nos perfis dos outros (`socialOut/me/scraps`, STEP-SOC-02). */
  writtenScraps?: readonly WrittenScrapRef[];
  /** Donos dos perfis onde escrevi depoimento (`socialOut/me/testimonials`, STEP-SOC-03). */
  testimonialOwnerUids?: readonly string[];
  /**
   * Curtidas que dei (`socialOut/me/likes`, STEP-SOC-05), com o resultado do
   * `get(likes/a/p/me)` lido antes: só a curtida que ainda existe desce o contador.
   */
  writtenLikes?: readonly WrittenLike[];
  /**
   * Comentários que escrevi (`socialOut/me/comments`, STEP-SOC-06), com o
   * resultado do `get(comments/a/p/id)` lido antes: só os que ainda existem
   * saem e descem o contador da postagem (−k por postagem).
   */
  writtenComments?: readonly WrittenComment[];
  /** Donos dos perfis que visitei (`socialOut/me/visits`, STEP-SOC-08). */
  visitedOwnerUids?: readonly string[];
  /** Denúncias que fiz (`socialOut/me/reports`, STEP-SOC-09): as cópias saem. */
  myReports?: readonly MyReportRef[];
  /** `serverTimestamp()`: recebido de fora para a função continuar pura. */
  timestamp: object;
  /** `increment(delta)` do SDK; obrigatório quando há curtida ou comentário a desfazer. */
  counterIncrement?: (delta: number) => object;
};

/** Uma curtida minha e se ela ainda existe na postagem (lido no passo 2). */
export type WrittenLike = MyLikeRef & { isStillLiked: boolean };

/** Um comentário meu e se ele ainda existe (lido no passo 2). */
export type WrittenComment = MyCommentRef & { isStillThere: boolean };

/** Listas próprias apagadas pelo nó inteiro (a regra exige o marcador junto). */
const OWN_NODES = [
  'users',
  'publicProfiles',
  'contacts',
  'contactRequests',
  'sentRequests',
  'blocks',
  'conversations',
  'hiddenMessages',
  'presence',
  'privacySettings',
  // Área social (BR-SOC-014): o marcador exige estes nós ausentes.
  'socialProfiles',
  'scraps',
  'socialRate',
  'testimonialsPending',
  'testimonialsApproved',
  // STEP-SOC-04: as entradas das minhas postagens nas Novidades dos contatos
  // não entram (BR-SOC-014): a postagem apagada as esconde e o W49 as limpa.
  'posts',
  'postPhotos',
  'postPreviews',
  'photoCounts',
  'feed',
  // STEP-SOC-05: curtidas nas minhas postagens.
  'likes',
  // STEP-SOC-06: comentários nas minhas postagens.
  'comments',
  // STEP-SOC-08: a minha escolha e a minha lista de visitantes.
  'visitSettings',
  'visits',
  // STEP-SOC-09 (Q-SOC-1 = C): as cópias das denúncias contra mim saem
  // inteiras, sem ler; `reports/me` (tipo, motivo, data) fica.
  'reportCopies',
] as const;

/**
 * W30: uma única gravação que apaga tudo o que é meu, tira minhas entradas
 * das listas dos outros, anonimiza os resumos 1:1 deles, sai dos grupos
 * (promovendo o mais antigo quando sou o último administrador, S-DEL-5) e
 * grava o marcador. Nada em `messages`, `attachments` nem `chats` (Q8).
 */
export function buildAccountDeletionUpdate(
  input: AccountDeletionInput,
): Record<string, unknown> {
  const { myUid, timestamp } = input;
  const changes: Record<string, unknown> = {};
  OWN_NODES.forEach(node => {
    changes[`${node}/${myUid}`] = null;
  });
  changes[`userEmails/${emailKey(input.myEmail)}`] = null;
  input.contactUids.forEach(contactUid => {
    changes[`contacts/${contactUid}/${myUid}`] = null;
  });
  input.receivedFromUids.forEach(senderUid => {
    changes[`sentRequests/${senderUid}/${myUid}`] = null;
  });
  input.sentToUids.forEach(targetUid => {
    changes[`contactRequests/${targetUid}/${myUid}`] = null;
  });
  input.chatIds.forEach(chatId => {
    const partnerUid = peerUid(chatId, myUid);
    if (partnerUid !== undefined) {
      changes[`conversations/${partnerUid}/${chatId}/name`] = null;
      changes[`conversations/${partnerUid}/${chatId}/email`] = null;
    }
    changes[`chatReads/${chatId}/${myUid}`] = null;
    // N-DEL-1: outro aparelho meu pode estar digitando.
    changes[`typing/${chatId}/${myUid}`] = null;
  });
  input.groups.forEach(group => {
    Object.assign(changes, groupExitChanges(group, myUid, timestamp));
  });
  // O que escrevi nos outros sai um a um; `socialOut/me` some com a última
  // entrada (não tem `.write` no nó, D-SOC-3).
  (input.writtenScraps ?? []).forEach(({ scrapId, ownerUid }) => {
    changes[`scraps/${ownerUid}/${scrapId}`] = null;
    changes[`socialOut/${myUid}/scraps/${scrapId}`] = null;
  });
  (input.testimonialOwnerUids ?? []).forEach(ownerUid => {
    changes[`testimonialsPending/${ownerUid}/${myUid}`] = null;
    changes[`testimonialsApproved/${ownerUid}/${myUid}`] = null;
    changes[`socialOut/${myUid}/testimonials/${ownerUid}`] = null;
  });
  (input.writtenLikes ?? []).forEach(like => {
    Object.assign(changes, writtenLikeRemoval(like, input));
  });
  Object.assign(changes, writtenCommentsRemoval(input));
  // STEP-SOC-08: o visitante sempre pode apagar a própria visita, sem ler antes.
  (input.visitedOwnerUids ?? [])
    .filter(ownerUid => ownerUid !== myUid)
    .forEach(ownerUid => {
      changes[`visits/${ownerUid}/${myUid}`] = null;
      changes[`socialOut/${myUid}/visits/${ownerUid}`] = null;
    });
  // STEP-SOC-09: as cópias das denúncias que fiz; `reports/{a}/{id}` fica.
  Object.assign(changes, buildMyReportsRemoval(myUid, input.myReports ?? []));
  changes[`deletedUsers/${myUid}`] = { deletedAt: timestamp };
  return changes;
}

/**
 * Minha curtida na postagem de outra pessoa sai com o contador (−1); na minha
 * postagem, `likes/me` já sai inteiro (o SDK recusa um caminho dentro de
 * outro), então só a entrada em `socialOut` (write-sets, parte social do W30).
 */
function writtenLikeRemoval(
  like: WrittenLike,
  { myUid, counterIncrement }: AccountDeletionInput,
): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`socialOut/${myUid}/likes/${like.postId}`]: null,
  };
  if (like.postAuthorUid === myUid || !like.isStillLiked) {
    return changes;
  }
  if (counterIncrement === undefined) {
    throw new Error('counterIncrement é obrigatório para desfazer curtidas.');
  }
  changes[`likes/${like.postAuthorUid}/${like.postId}/${myUid}`] = null;
  changes[`posts/${like.postAuthorUid}/${like.postId}/likeCount`] =
    counterIncrement(-1);
  return changes;
}

/**
 * Meus comentários nas postagens de outras pessoas saem, e cada postagem
 * desce o contador pelo número deles (`increment(-k)`; a regra aceita
 * qualquer descida com o marcador). Na minha postagem, `comments/me` já sai
 * inteiro, então só a entrada em `socialOut` (write-sets, parte social do W30).
 */
function writtenCommentsRemoval({
  myUid,
  writtenComments = [],
  counterIncrement,
}: AccountDeletionInput): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  const removedByPost = new Map<string, number>();
  writtenComments.forEach(comment => {
    changes[`socialOut/${myUid}/comments/${comment.commentId}`] = null;
    if (comment.postAuthorUid === myUid || !comment.isStillThere) {
      return;
    }
    const postPath = `${comment.postAuthorUid}/${comment.postId}`;
    changes[`comments/${postPath}/${comment.commentId}`] = null;
    removedByPost.set(postPath, (removedByPost.get(postPath) ?? 0) + 1);
  });
  if (removedByPost.size > 0 && counterIncrement === undefined) {
    throw new Error('counterIncrement é obrigatório para desfazer comentários.');
  }
  removedByPost.forEach((removedCount, postPath) => {
    changes[`posts/${postPath}/commentCount`] = counterIncrement?.(-removedCount);
  });
  return changes;
}

/** Saída de um grupo na exclusão: sem mensagem de sistema (BR-GRP-007). */
function groupExitChanges(
  group: DeletionGroup,
  myUid: string,
  timestamp: object,
): Record<string, unknown> {
  const myEntry = `chatMembers/${group.groupId}/${myUid}`;
  if (group.status === 'left') {
    return { [`${myEntry}/name`]: null };
  }
  const changes: Record<string, unknown> = {
    [`${myEntry}/leftAt`]: timestamp,
    [`${myEntry}/name`]: null,
  };
  // Mesma escolha da saída (BR-GRP-005): o ativo mais antigo, empate pelo uid.
  const outcome = leaveOutcome(group.members, myUid);
  if (outcome.kind === 'lastAdmin') {
    changes[`chatMembers/${group.groupId}/${outcome.nextAdminUid}/role`] =
      'admin';
  }
  return changes;
}

/** Telas do fluxo (diagrama do screens.md §16.2). */
export type DeletionScreen =
  | 'confirm'
  | 'confirmFailed'
  | 'uncertain'
  | 'incomplete'
  | 'login';

/** O que se sabe agora sobre a exclusão, neste aparelho. */
export type DeletionFacts = {
  /** O W30 deste processo: `none` quando o app foi aberto de novo. */
  write: 'none' | 'pending' | 'resolved' | 'rejected';
  /** Passaram 10 s sem a promessa do W30 resolver (BR-DEL-013). */
  hasTimedOut: boolean;
  /** Pendência "incerto" guardada no aparelho (sobrevive ao fechar o app). */
  isUncertainStored: boolean;
  /** `deletedUsers/me` lido no servidor; `unknown` enquanto não foi lido. */
  marker: 'unknown' | 'present' | 'absent';
  /** Resultado do `deleteUser()` (passo 5). */
  loginDeletion: 'none' | 'failed' | 'done';
};

/**
 * Decide a tela pelo estado. No mesmo processo vale só a promessa do W30:
 * o marcador lido com a gravação pendente vem do cache local (write-sets).
 */
export function deletionScreen(facts: DeletionFacts): DeletionScreen {
  if (facts.loginDeletion === 'done') {
    return 'login';
  }
  if (facts.write === 'resolved') {
    return facts.loginDeletion === 'failed' ? 'incomplete' : 'confirm';
  }
  if (facts.write === 'rejected') {
    return 'confirmFailed';
  }
  if (facts.write === 'pending') {
    return facts.hasTimedOut ? 'uncertain' : 'confirm';
  }
  if (facts.marker === 'present') {
    return 'incomplete';
  }
  if (facts.isUncertainStored) {
    return facts.marker === 'absent' ? 'confirmFailed' : 'uncertain';
  }
  return 'confirm';
}
