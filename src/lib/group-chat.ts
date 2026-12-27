// Regras de exibição do chat de grupo (STEP-GRP-03, screens.md §25).

import { DELETED_USER_NAME } from './deleted-users';
import {
  conversationPreview,
  isDeletedPreview,
  messagePreview,
  type MessagePreview,
} from './format';

/** Autor cuja entrada não consigo ler, ou sem nome, e que não é meu contato (Q-GRP-3 = A). */
export const MEMBER_FALLBACK_NAME = 'Membro do grupo';

/** No lugar do composer para quem saiu ou foi removido (§9, D46). */
export const LEFT_GROUP_MESSAGE = 'Você não faz mais parte deste grupo.';

/** Linha de falha do envio recusado depois da saída (FR-DLV-003 em grupo). */
export const LEFT_GROUP_SEND_REJECTED =
  'Não foi possível enviar. Você não faz mais parte deste grupo.';

export const HISTORY_START_LABEL = 'Início da conversa';
export const JOINED_GROUP_LABEL = 'Você entrou no grupo';
export const OLDER_UNAVAILABLE_LABEL =
  'Mensagens anteriores não estão disponíveis.';

/** O que sei de um membro para mostrar o nome e a foto (BR-PRF-006, screens.md §25.1). */
export type MemberSources = {
  /** Cópia de `chatMembers/{g}/{uid}/name`; `undefined` sem entrada legível ou sem nome. */
  copiedName?: string;
  /** Meu contato: o nome guardado em `contacts/{eu}/{uid}`. */
  contactName?: string;
  /** Perfil público, só de contatos. */
  publicName?: string;
  publicPhoto?: string;
  /** Tem marcador de exclusão: vence todas as outras fontes (S-DEL-4). */
  isDeleted?: boolean;
};

const hasText = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== '';

/**
 * Nome exibido de um membro, o mesmo em balões, rótulos, mensagens de sistema,
 * prévia e avisos: conta excluída → "Usuário excluído" (S-DEL-4); contato →
 * perfil público, senão a cópia, senão os meus dados de contato; não contato →
 * a cópia, senão "Membro do grupo".
 */
export function memberDisplayName(sources: MemberSources): string {
  if (sources.isDeleted === true) {
    return DELETED_USER_NAME;
  }
  const isContact = sources.contactName !== undefined;
  const candidates = isContact
    ? [sources.publicName, sources.copiedName, sources.contactName]
    : [sources.copiedName];
  return candidates.find(hasText) ?? MEMBER_FALLBACK_NAME;
}

/** Foto só de quem é contato (BR-PRF-006) e não foi excluído; os demais ficam nas iniciais. */
export const memberPhoto = (sources: MemberSources): string | undefined =>
  sources.contactName === undefined || sources.isDeleted === true
    ? undefined
    : sources.publicPhoto;

/** Prefixo da prévia: o primeiro nome; o da conta excluída vai inteiro (S-DEL-4). */
const previewAuthorName = (name: string): string =>
  name === DELETED_USER_NAME ? name : firstName(name);

/** Primeira palavra do nome, para a prévia "{primeiro nome}: …" (§25.6). */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/**
 * Início obrigatório da consulta do grupo: max(`joinedAt`, `clearedAt` + 1),
 * a mesma conta da regra «START» (BR-GRP-003, BR-MSG-005).
 */
export function groupQueryStart(
  joinedAt: number,
  clearedAt: number | undefined,
): number {
  return clearedAt !== undefined && clearedAt + 1 > joinedAt
    ? clearedAt + 1
    : joinedAt;
}

/** Minha participação: `active` envia; `left` só lê até a saída (BR-GRP-011). */
export type GroupMembership =
  | { status: 'active'; joinedAt: number }
  | { status: 'left'; joinedAt: number; leftAt: number }
  | { status: 'none' };

export function membershipOf(
  entry: { joinedAt: number; leftAt?: number } | null,
): GroupMembership {
  if (entry === null) {
    return { status: 'none' };
  }
  return entry.leftAt === undefined
    ? { status: 'active', joinedAt: entry.joinedAt }
    : { status: 'left', joinedAt: entry.joinedAt, leftAt: entry.leftAt };
}

/** "1 membro" / "{n} membros", contando só os ativos e eu (§25.2). */
export function membersSubtitle(activeCount: number): string {
  return activeCount === 1 ? '1 membro' : `${activeCount} membros`;
}

/** Rótulo do cabeçalho: "{nome}, grupo[, {n} membros]" (§25.8). */
export function groupHeaderAccessibilityLabel(
  name: string,
  subtitle: string | undefined,
): string {
  return subtitle === undefined
    ? `${name}, grupo`
    : `${name}, grupo, ${subtitle}`;
}

/**
 * Texto do topo quando não há mais antigas (§25.2): quem saiu com a janela
 * cheia não vê o resto; quem entrou depois da criação e não apagou a conversa
 * vê "Você entrou no grupo"; os demais, "Início da conversa" (Q1 = A).
 */
export function groupHistoryStartLabel({
  isLeftWindowFull,
  joinedAt,
  queryStart,
  groupCreatedAt,
}: {
  isLeftWindowFull: boolean;
  joinedAt: number;
  queryStart: number;
  groupCreatedAt: number | undefined;
}): string {
  if (isLeftWindowFull) {
    return OLDER_UNAVAILABLE_LABEL;
  }
  const joinedLater = groupCreatedAt !== undefined && joinedAt > groupCreatedAt;
  return joinedLater && queryStart === joinedAt
    ? JOINED_GROUP_LABEL
    : HISTORY_START_LABEL;
}

/**
 * Prévia de grupo em Conversas (§25.6, BR-GRP-014): sistema = o texto do chat
 * sem prefixo (vazio enquanto carrega); minha = "Você: …"; de outro membro =
 * "{primeiro nome}: …" quando o nome é conhecido, senão sem prefixo.
 */
export function groupConversationPreview(
  lastMessage: {
    type: string;
    text: string;
    senderUid: string;
    isHidden?: boolean;
  },
  myUid: string,
  details: { authorName?: string; systemText?: string },
): MessagePreview {
  if (lastMessage.isHidden === true) {
    return { text: '', spokenText: '' };
  }
  if (lastMessage.type === 'system') {
    const text = details.systemText ?? '';
    return { text, spokenText: text };
  }
  if (
    lastMessage.senderUid === myUid ||
    details.authorName === undefined ||
    isDeletedPreview(lastMessage)
  ) {
    return conversationPreview(lastMessage, myUid);
  }
  const preview = messagePreview(lastMessage);
  const prefix = `${previewAuthorName(details.authorName)}: `;
  return {
    ...preview,
    text: `${prefix}${preview.text}`,
    spokenText: `${prefix}${preview.spokenText}`,
  };
}

/** O nome do item de grupo para o leitor de tela começa com "Grupo " (D45). */
export const groupSpokenName = (name: string) => `Grupo ${name}`;

/** Pessoas citadas nas mensagens (autores e alvos das de sistema), sem repetir, para ler os nomes. */
export function groupPeopleUids(
  messages: readonly { senderUid: string; targetUid?: string }[],
): string[] {
  const uids = new Set<string>();
  for (const message of messages) {
    uids.add(message.senderUid);
    if (message.targetUid !== undefined) {
      uids.add(message.targetUid);
    }
  }
  return [...uids];
}

/** Acesso do chat do grupo: só membro ativo envia; sem a entrada lida, ainda não se sabe. */
export function groupChatAccess(
  membership: GroupMembership | undefined,
): 'unknown' | 'open' | 'readOnly' {
  if (membership === undefined) {
    return 'unknown';
  }
  return membership.status === 'active' ? 'open' : 'readOnly';
}
