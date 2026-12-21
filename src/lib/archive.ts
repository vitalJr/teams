// Arquivar conversas (FR-MSG-005, BR-MSG-004, BR-MSG-008, BR-MSG-010, D-MSG-1).
import { BADGE_MAX } from './format';

type ArchivableConversation = {
  id: string;
  updatedAt: number;
  archivedAt?: number;
  unreadCount: number;
};

/**
 * Arquivada enquanto `archivedAt` existe (W18, D-MSG-1): mensagens recebidas
 * ou enviadas não a desarquivam; só "Desarquivar" e "Desfazer" (BR-MSG-004).
 */
export function isArchived(conversation: { archivedAt?: number }): boolean {
  return conversation.archivedAt !== undefined;
}

/**
 * Separa a lista principal das arquivadas, mantendo a ordem. `pending`: o
 * estado mostrado das conversas com gravação em andamento (a lista só muda
 * quando o servidor confirma).
 */
export function splitArchived<T extends ArchivableConversation>(
  conversations: readonly T[],
  pending: ReadonlyMap<string, boolean> = new Map(),
): { main: T[]; archived: T[] } {
  const main: T[] = [];
  const archived: T[] = [];
  for (const conversation of conversations) {
    const shownArchived =
      pending.get(conversation.id) ?? isArchived(conversation);
    (shownArchived ? archived : main).push(conversation);
  }
  return { main, archived };
}

/**
 * Linha "Arquivadas" (BR-MSG-010, D43): contador = conversas arquivadas com
 * não lidas (sem contador com 0). `null` sem arquivadas: a linha não aparece.
 */
export function archivedRowSummary(
  archived: readonly Pick<ArchivableConversation, 'unreadCount'>[],
): { unreadConversations: number } | null {
  if (archived.length === 0) {
    return null;
  }
  return {
    unreadConversations: archived.filter(
      conversation => conversation.unreadCount > 0,
    ).length,
  };
}

/**
 * Rótulo do leitor de tela: "Arquivadas, 2 conversas com mensagens não
 * lidas"; acima de 99, "mais de 99 …"; com 0, só "Arquivadas".
 */
export function archivedRowAccessibilityLabel(
  unreadConversations: number,
): string {
  if (unreadConversations <= 0) {
    return 'Arquivadas';
  }
  const amount =
    unreadConversations > BADGE_MAX
      ? `mais de ${BADGE_MAX} conversas`
      : unreadConversations === 1
      ? '1 conversa'
      : `${unreadConversations} conversas`;
  return `Arquivadas, ${amount} com mensagens não lidas`;
}
