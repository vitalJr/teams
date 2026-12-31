// Fixar conversas (FR-PIN-001 a 003, BR-PIN-002 a 007). Sem Firebase.
import { isCleared } from './clear-conversation';

/** No máximo 3 fixadas, conferido só pelo app (BR-PIN-003, D-P6-3). */
export const PIN_LIMIT = 3;

export const PIN_LABEL = 'Fixar';
export const UNPIN_LABEL = 'Desafixar';
export const PIN_LIMIT_MESSAGE = 'Você pode fixar até 3 conversas.';
/** Só falados pelo leitor de tela; nada aparece na tela (Q-UI6-3 = A). */
export const PINNED_ANNOUNCEMENT = 'Conversa fixada.';
export const UNPINNED_ANNOUNCEMENT = 'Conversa desafixada.';
export const PIN_FAILED_MESSAGE =
  'Não foi possível fixar a conversa. Tente de novo.';
export const UNPIN_FAILED_MESSAGE =
  'Não foi possível desafixar a conversa. Tente de novo.';

/** O que o fixar usa de um resumo (`id` = id da conversa). */
export type PinState = {
  id: string;
  pinnedAt?: number;
  archivedAt?: number;
};

/** O `pinnedAt` mostrado de uma conversa com fixar/desafixar em andamento. */
export type PendingPin = { pinnedAt?: number };

/**
 * Os resumos como mostrados: o estado anterior enquanto fixar/desafixar ou
 * arquivar/desarquivar não terminam (o SDK já mudou o resumo no aparelho).
 */
export function withShownPins<T extends PinState>(
  conversations: readonly T[],
  pendingPins: ReadonlyMap<string, PendingPin>,
  pendingArchive: ReadonlyMap<string, boolean> = new Map(),
): T[] {
  return conversations.map(conversation => {
    const pin = pendingPins.get(conversation.id);
    const wasArchived = pendingArchive.get(conversation.id);
    return {
      ...conversation,
      pinnedAt: pin === undefined ? conversation.pinnedAt : pin.pinnedAt,
      archivedAt:
        wasArchived === undefined
          ? conversation.archivedAt
          : wasArchived
          ? conversation.archivedAt ?? 0
          : undefined,
    };
  });
}

/** Fixada ⇔ `pinnedAt` existe e a conversa não está arquivada (BR-PIN-002). */
export function hasPin(conversation: {
  pinnedAt?: number;
  archivedAt?: number;
}): boolean {
  return (
    conversation.pinnedAt !== undefined && conversation.archivedAt === undefined
  );
}

/**
 * Ids das fixadas mostradas, a fixada por último primeiro (BR-PIN-004). Com
 * mais de 3 `pinnedAt` (dois aparelhos), só as 3 mais recentes contam; as
 * outras são tratadas como não fixadas (BR-PIN-003).
 */
export function visiblePinnedIds(
  conversations: readonly PinState[],
): string[] {
  return conversations
    .filter(hasPin)
    .sort(
      (firstPinned, secondPinned) =>
        (secondPinned.pinnedAt ?? 0) - (firstPinned.pinnedAt ?? 0),
    )
    .slice(0, PIN_LIMIT)
    .map(conversation => conversation.id);
}

/**
 * Lista principal sem busca: as fixadas mostradas no topo, na ordem de
 * `pinnedIds`, e as demais na ordem recebida (por última mensagem, BR-PIN-004).
 */
export function pinnedFirst<T extends { id: string }>(
  conversations: readonly T[],
  pinnedIds: readonly string[],
): T[] {
  const byId = new Map(
    conversations.map(conversation => [conversation.id, conversation]),
  );
  const pinned = pinnedIds.flatMap(chatId => {
    const conversation = byId.get(chatId);
    return conversation === undefined ? [] : [conversation];
  });
  const pinnedSet = new Set(pinnedIds);
  return [
    ...pinned,
    ...conversations.filter(conversation => !pinnedSet.has(conversation.id)),
  ];
}

/** Item do menu para o estado mostrado: "Fixar" ou "Desafixar" (os dois com o alfinete). */
export function pinMenuAction(isPinnedNow: boolean): {
  label: string;
  icon: 'pin-outline';
} {
  return { label: isPinnedNow ? UNPIN_LABEL : PIN_LABEL, icon: 'pin-outline' };
}

/** Rótulo do leitor de tela da linha: o de hoje + ", fixada" (BR-PIN-007). */
export function withPinnedSuffix(label: string, isPinnedNow: boolean): string {
  return isPinnedNow ? `${label}, fixada` : label;
}

/** O que fazer ao tocar em "Fixar": a 4ª não grava (Q-PIN-3 = A). */
export function pinDecision(
  isPinnedNow: boolean,
  visiblePinnedCount: number,
): 'pin' | 'unpin' | 'limit' {
  if (isPinnedNow) {
    return 'unpin';
  }
  return visiblePinnedCount >= PIN_LIMIT ? 'limit' : 'pin';
}

type ListedSummary = { id: string; pinnedAt?: number; updatedAt: number; clearedAt?: number };

/**
 * Lista principal (já sem as arquivadas mostradas): marca as fixadas do topo
 * e mantém a fixada apagada sem mensagem nova, sem prévia (Q-PIN-4 = A); as
 * outras apagadas saem (W19). A ordem recebida fica; o topo vem de `pinnedIds`.
 */
export function withPinFlags<T extends ListedSummary>(
  main: readonly T[],
): { data: (T & { isPinned: boolean; isCleared: boolean })[]; pinnedIds: string[] } {
  // Na lista principal nenhuma está arquivada como mostrada: só `pinnedAt` conta.
  const pinnedIds = visiblePinnedIds(
    main.map(({ id, pinnedAt }) => ({ id, pinnedAt })),
  );
  const pinnedSet = new Set(pinnedIds);
  const data = main.flatMap(conversation => {
    const isPinned = pinnedSet.has(conversation.id);
    const isClearedNow = isCleared(conversation);
    return isClearedNow && !isPinned
      ? []
      : [{ ...conversation, isPinned, isCleared: isClearedNow }];
  });
  return { data, pinnedIds };
}
