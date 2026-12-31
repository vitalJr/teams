// Editar mensagem (FR-MSG-002, BR-MSG-001, BR-MSG-002, BR-MSG-007, W14,
// screens.md §24.2 e §27). Sem Firebase: só regras e o mapa da gravação.

/** Prazo de edição a partir do `createdAt` (BR-MSG-001); o servidor confere o mesmo. */
export const EDIT_WINDOW_MS = 15 * 60 * 1000;

import { LEFT_GROUP_SEND_REJECTED } from './group-chat';
import type { MessageMentions } from './mentions';

export const EDIT_EXPIRED_MESSAGE = 'O prazo para esta ação expirou.';

/** O mesmo motivo neutro do envio 1:1 recusado: não revela um bloqueio. */
export const DIRECT_SEND_REJECTED =
  'Não foi possível enviar. Vocês não são mais contatos.';

/** Anunciado pelo leitor de tela ao entrar no modo de edição (§24.2). */
export const EDITING_ANNOUNCEMENT = 'Editando mensagem.';

/** O mínimo de uma mensagem do chat para decidir se "Editar" aparece. */
export type EditableMessage = {
  type: string;
  senderUid: string;
  createdAt: number;
  /** Minha ainda sem confirmação ("enviando" ou "falhou"): não editável (§9). */
  delivery?: unknown;
  /** Apagada para todos (W15): não editável. */
  deletedAt?: number;
};

/** Ainda dentro dos 15 min, pela hora do servidor estimada no aparelho. */
export const isWithinEditWindow = (createdAt: number, serverNow: number) =>
  serverNow - createdAt < EDIT_WINDOW_MS;

/**
 * "Editar" no menu (§27): minha, de texto, enviada, com menos de 15 min e numa
 * conversa que não está somente leitura (Q-MSG-11 = A). Imagem, legenda e
 * mensagem de sistema nunca (BR-MSG-007).
 */
export function canEditMessage(
  message: EditableMessage,
  {
    myUid,
    serverNow,
    isReadOnly,
  }: { myUid: string; serverNow: number; isReadOnly: boolean },
): boolean {
  return (
    !isReadOnly &&
    message.delivery === undefined &&
    message.deletedAt === undefined &&
    message.type === 'text' &&
    message.senderUid === myUid &&
    isWithinEditWindow(message.createdAt, serverNow)
  );
}

/**
 * O texto a gravar, sem espaços nas pontas (W14); `null` quando não há o que
 * gravar: vazio ou igual ao original (FR-MSG-002). O limite de 1000 é do campo.
 */
export function editedTextToSave(
  typed: string,
  originalText: string,
): string | null {
  const text = typed.trim();
  return text === '' || text === originalText.trim() ? null : text;
}

/**
 * W14: o novo `text`, `editedAt` do servidor e, quando a mensagem é a última,
 * só o `lastMessage` dos resumos em `summaryUids` (id, autor, tipo, data e
 * contador não mudam: a ordem e as não lidas ficam iguais). Num grupo,
 * `mentions` regrava o mapa inteiro pelo texto final, ou o apaga com `null`
 * (BR-MEN-008; sem regravar, o mapa antigo ficaria, V17). `undefined` (1:1)
 * não toca o campo.
 */
export function buildEditMessageUpdate({
  chatId,
  messageId,
  text,
  summaryUids,
  serverTimestamp,
  mentions,
}: {
  chatId: string;
  messageId: string;
  text: string;
  summaryUids: readonly string[];
  serverTimestamp: unknown;
  mentions?: MessageMentions | null;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`messages/${chatId}/${messageId}/text`]: text,
    [`messages/${chatId}/${messageId}/editedAt`]: serverTimestamp,
  };
  if (mentions !== undefined) {
    changes[`messages/${chatId}/${messageId}/mentions`] = mentions;
  }
  for (const uid of summaryUids) {
    changes[`conversations/${uid}/${chatId}/lastMessage`] = text;
  }
  return changes;
}

/** A mensagem em edição: o original e o `createdAt` para o prazo. */
export type EditTarget = {
  messageId: string;
  originalText: string;
  createdAt: number;
};

/**
 * O que fazer ao tocar em "Salvar edição" (§24.2, §27), na ordem: nada a
 * gravar (vazio ou igual) → continua editando; prazo vencido → sai da edição
 * com o aviso; sem conexão → continua editando com o aviso (S-MSG-3); senão grava.
 */
export type EditSaveDecision =
  | { kind: 'unchanged' }
  | { kind: 'expired' }
  | { kind: 'offline' }
  | { kind: 'save'; text: string };

export function decideEditSave({
  typed,
  target,
  serverNow,
  isConnected,
  mentionsChanged = false,
}: {
  typed: string;
  target: EditTarget;
  serverNow: number;
  isConnected: boolean;
  /** Só grupo: o mapa de menções mudou, mesmo com o texto igual (BR-MEN-008). */
  mentionsChanged?: boolean;
}): EditSaveDecision {
  const changedText = editedTextToSave(typed, target.originalText);
  const trimmed = typed.trim();
  const text =
    changedText ?? (mentionsChanged && trimmed !== '' ? trimmed : null);
  if (text === null) {
    return { kind: 'unchanged' };
  }
  if (!isWithinEditWindow(target.createdAt, serverNow)) {
    return { kind: 'expired' };
  }
  if (!isConnected) {
    return { kind: 'offline' };
  }
  return { kind: 'save', text };
}

/**
 * Aviso de uma edição recusada pelo servidor (o SDK já voltou ao texto
 * original): o do prazo só quando ele de fato passou; senão o motivo neutro
 * do envio recusado (contato desfeito, bloqueio ou saída do grupo).
 */
export function editRefusalMessage({
  createdAt,
  serverNow,
  isGroup,
}: {
  createdAt: number;
  serverNow: number;
  isGroup: boolean;
}): string {
  if (!isWithinEditWindow(createdAt, serverNow)) {
    return EDIT_EXPIRED_MESSAGE;
  }
  return isGroup ? LEFT_GROUP_SEND_REJECTED : DIRECT_SEND_REJECTED;
}
