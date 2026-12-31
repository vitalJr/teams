// Silenciar conversas (FR-MUT-001 a 003, BR-MUT-001 a 007).

/** Texto do menu da conversa (lista e "Mais opções" do chat, BR-MUT-007). */
export const MUTE_LABEL = 'Silenciar';
export const UNMUTE_LABEL = 'Reativar avisos';

/** Silenciada ⇔ `mutedAt` existe no meu resumo (BR-MUT-002). */
export function isMuted(conversation: { mutedAt?: number }): boolean {
  return conversation.mutedAt !== undefined;
}

/** Item do menu para o estado mostrado: "Silenciar" ou "Reativar avisos". */
export function muteMenuAction(isMutedNow: boolean): {
  label: string;
  icon: 'notifications-off-outline' | 'notifications-outline';
} {
  return isMutedNow
    ? { label: UNMUTE_LABEL, icon: 'notifications-outline' }
    : { label: MUTE_LABEL, icon: 'notifications-off-outline' };
}

/** Rótulo do leitor de tela da linha ou do título do chat: o de hoje + ", silenciada" (BR-MUT-007). */
export function withMutedSuffix(label: string, isMutedNow: boolean): string {
  return isMutedNow ? `${label}, silenciada` : label;
}
