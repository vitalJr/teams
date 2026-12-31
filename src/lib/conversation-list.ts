// Lista única de Conversas com 1:1 e grupos (screens.md §25.6).

import { conversationSearchFields } from './format';

type Sortable = { name: string; updatedAt: number };

/** 1:1 e grupos numa lista só, do mais recente para o mais antigo (empate: pelo nome). */
export function mergeConversations<T extends Sortable>(
  ...lists: readonly (readonly T[])[]
): T[] {
  return lists
    .flat()
    .sort(
      (first, second) =>
        second.updatedAt - first.updatedAt ||
        first.name.localeCompare(second.name),
    );
}

type SearchableConversation = { isCleared?: boolean } & (
  | ({ kind: 'direct' } & Parameters<typeof conversationSearchFields>[0])
  | { kind: 'group'; name: string; preview: { text: string } }
);

/**
 * Campos da busca (BR-SRC-001): no grupo, o nome e a prévia exibida. A fixada
 * apagada não tem prévia (Q-PIN-4 = A): só o nome.
 */
export function listedConversationSearchFields(
  conversation: SearchableConversation,
): string[] {
  if (conversation.isCleared === true) {
    return [conversation.name];
  }
  if (conversation.kind === 'direct') {
    return conversationSearchFields(conversation);
  }
  return [conversation.name, conversation.preview.text];
}
