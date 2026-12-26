// Apagar para todos (FR-MSG-003, BR-MSG-003, BR-MSG-007, BR-MSG-013,
// BR-MSG-014, BR-ATT-004, W15, screens.md §30). Sem Firebase: só regras e o
// mapa da gravação. Sem imports: `format.ts` usa os textos daqui.

/** Prazo de "Apagar para todos" a partir do `createdAt` (BR-MSG-003); o servidor confere o mesmo. */
export const DELETE_FOR_ALL_WINDOW_MS = 60 * 60 * 1000;

/** Texto do balão e da prévia de uma mensagem apagada para todos (§30.3). */
export const DELETED_MESSAGE_TEXT = 'Mensagem apagada';

/** Ícone do balão e da prévia apagados (§30.3, §30.4). */
export const DELETED_MESSAGE_ICON = 'ban-outline';

/** `lastMessageType` do resumo quando a última foi apagada para todos (W15). */
export const DELETED_PREVIEW_TYPE = 'deleted';

/** Recusa que não é do prazo (§30.2, mesmo critério da S-MSG-12). */
export const DELETE_FOR_ALL_FAILED_MESSAGE =
  'Não foi possível apagar a mensagem. Tente de novo.';

/** Anúncio do visualizador que fecha porque a imagem foi apagada (S-MSG-4). */
export const IMAGE_DELETED_ANNOUNCEMENT = 'A imagem foi apagada.';

/** O mínimo de uma mensagem do chat para decidir se "Apagar para todos" vale. */
export type DeletableMessage = {
  type: string;
  senderUid: string;
  createdAt: number;
  deletedAt?: number;
  /** Minha ainda sem confirmação ("enviando" ou "falhou"): não existe no servidor. */
  delivery?: unknown;
};

export const isDeletedForAll = (message: { deletedAt?: number }) =>
  message.deletedAt !== undefined;

/** Ainda dentro dos 60 min, pela hora do servidor estimada no aparelho. */
export const isWithinDeleteForAllWindow = (
  createdAt: number,
  serverNow: number,
) => serverNow - createdAt < DELETE_FOR_ALL_WINDOW_MS;

/**
 * "Apagar para todos" no `Alert` de "Apagar" (§30.1): minha, de texto ou
 * imagem, enviada, ainda não apagada, com menos de 60 min e numa conversa que
 * não está somente leitura (BR-MSG-013). Sistema nunca (BR-MSG-007).
 */
export function canDeleteForAll(
  message: DeletableMessage,
  {
    myUid,
    serverNow,
    isReadOnly,
  }: { myUid: string; serverNow: number; isReadOnly: boolean },
): boolean {
  return (
    !isReadOnly &&
    message.delivery === undefined &&
    !isDeletedForAll(message) &&
    (message.type === 'text' || message.type === 'image') &&
    message.senderUid === myUid &&
    isWithinDeleteForAllWindow(message.createdAt, serverNow)
  );
}

/**
 * W15: o nó inteiro da mensagem sem o conteúdo (sai `text`, `image` e
 * `editedAt`), o anexo apagado junto se é imagem (BR-ATT-004) e, quando é a
 * última, só `lastMessage` e `lastMessageType` dos resumos em `summaryUids`
 * (id, autor, data e contador não mudam, BR-MSG-014).
 */
export function buildDeleteForAllUpdate({
  chatId,
  message,
  summaryUids,
  serverTimestamp,
}: {
  chatId: string;
  message: { id: string; senderUid: string; type: string; createdAt: number };
  summaryUids: readonly string[];
  serverTimestamp: unknown;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`messages/${chatId}/${message.id}`]: {
      senderUid: message.senderUid,
      type: message.type,
      createdAt: message.createdAt,
      deletedAt: serverTimestamp,
    },
  };
  if (message.type === 'image') {
    changes[`attachments/${chatId}/${message.id}`] = null;
  }
  for (const uid of summaryUids) {
    changes[`conversations/${uid}/${chatId}/lastMessage`] = '';
    changes[`conversations/${uid}/${chatId}/lastMessageType`] =
      DELETED_PREVIEW_TYPE;
  }
  return changes;
}

/**
 * Motivo de uma exclusão recusada pelo servidor (o SDK já devolveu o
 * conteúdo): `expired` só quando o prazo de fato passou; senão `failed`, com o
 * texto neutro (§30.2, mesmo critério da S-MSG-12).
 */
export const deleteForAllRefusal = (
  createdAt: number,
  serverNow: number,
): 'expired' | 'failed' =>
  isWithinDeleteForAllWindow(createdAt, serverNow) ? 'failed' : 'expired';

/** Rótulo do balão apagado para o leitor de tela (§30.5). */
export const deletedBubbleAccessibilityLabel = (author: string, time: string) =>
  `${author}, ${time}: ${DELETED_MESSAGE_TEXT}.`;

/**
 * Mensagens carregadas fora da página em tempo real que ainda podem mudar
 * (A14): `createdAt` nos últimos 60 min pelo relógio do servidor, ou já
 * apagadas aqui. A apagada continua escutada enquanto o chat está aberto: se
 * o servidor recusar a exclusão (mesmo depois dos 60 min), o conteúdo volta
 * (P-MSG-D3 = A). Ordenadas, para a lista só mudar quando o conjunto muda.
 */
export function messageIdsToWatch(
  older: readonly { id: string; createdAt: number; deletedAt?: number }[],
  liveIds: ReadonlySet<string>,
  serverNow: number,
): string[] {
  return older
    .filter(
      message =>
        !liveIds.has(message.id) &&
        (isDeletedForAll(message) ||
          isWithinDeleteForAllWindow(message.createdAt, serverNow)),
    )
    .map(message => message.id)
    .sort();
}
