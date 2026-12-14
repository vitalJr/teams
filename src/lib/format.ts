/** Maior número exibido num contador; acima dele, "99+" (BR-UNR-002). */
export const BADGE_MAX = 99;

/** Texto do contador, ou `null` quando não há o que mostrar (0 ou negativo). */
export function badgeLabel(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
}

/** Texto mostrado no lugar de mensagens de um tipo que esta versão não exibe. */
export const UNSUPPORTED_MESSAGE_TEXT = 'Mensagem não suportada nesta versão.';

/** Texto do balão: o da mensagem, se for de texto; senão, um aviso neutro. */
export function messageBodyText(message: {
  type: string;
  text: string;
}): string {
  return message.type === 'text' ? message.text : UNSUPPORTED_MESSAGE_TEXT;
}

/**
 * Textos pesquisados de uma conversa (BR-SRC-001): o nome e a prévia exibida da
 * última mensagem (o texto ou o rótulo do app), sem o prefixo "Você: ".
 */
export function conversationSearchFields(conversation: {
  name: string;
  lastMessageType: string;
  lastMessage: string;
}): string[] {
  return [
    conversation.name,
    messageBodyText({
      type: conversation.lastMessageType,
      text: conversation.lastMessage,
    }),
  ];
}

/** Nome mostrado quando não se sabe o nome do outro participante. */
export const UNKNOWN_CONTACT_NAME = 'Contato';

/** Prefixo da prévia quando a última mensagem é minha (FR-UNR-004). */
export const OWN_MESSAGE_PREFIX = 'Você: ';

/** Prévia da última mensagem na lista: "Você: " + o texto quando fui eu que enviei. */
export function conversationPreview(
  lastMessage: { type: string; text: string; senderUid: string },
  myUid: string,
): string {
  const body = messageBodyText(lastMessage);
  return lastMessage.senderUid === myUid
    ? `${OWN_MESSAGE_PREFIX}${body}`
    : body;
}

/** Quantidade falada pelo leitor de tela: "3 mensagens não lidas" (`null` com 0). */
export function unreadMessagesLabel(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  if (count > BADGE_MAX) {
    return `mais de ${BADGE_MAX} mensagens não lidas`;
  }
  return count === 1 ? '1 mensagem não lida' : `${count} mensagens não lidas`;
}

/** Rótulo acessível de uma aba com badge: "{título}, {n} {nome}"; com 0, só o título. */
function countTabLabel(
  title: string,
  count: number,
  noun: { one: string; other: string },
): string {
  if (count <= 0) {
    return title;
  }
  if (count > BADGE_MAX) {
    return `${title}, mais de ${BADGE_MAX} ${noun.other}`;
  }
  return `${title}, ${count} ${count === 1 ? noun.one : noun.other}`;
}

/** "Conversas, 2 não lidas"; com 0, só o título. */
export function unreadTabLabel(title: string, count: number): string {
  return countTabLabel(title, count, { one: 'não lida', other: 'não lidas' });
}

/** "Pedidos, 1 pendente"; com 0, só o título (screens.md §0). */
export function pendingTabLabel(title: string, count: number): string {
  return countTabLabel(title, count, { one: 'pendente', other: 'pendentes' });
}

/**
 * Rótulo acessível de uma aba. Aba sem badge: `undefined` (fica o rótulo padrão
 * da navegação). Aba com badge: sempre um texto, mesmo com 0 — com `undefined`,
 * o Android mantém o rótulo anterior ("Conversas, 1 não lida") depois que o
 * contador zera.
 */
export function tabAccessibilityLabel(
  title: string,
  badgeCount: number | undefined,
  badgeTabLabel: (tabTitle: string, count: number) => string,
): string | undefined {
  return badgeCount === undefined
    ? undefined
    : badgeTabLabel(title, badgeCount);
}

/** Rótulo do item de Conversas: "{nome}, {n} mensagens não lidas, {prévia}, {data falada}". */
export function conversationAccessibilityLabel(parts: {
  name: string;
  unreadCount: number;
  preview: string;
  spokenDate: string;
}): string {
  return [
    parts.name,
    unreadMessagesLabel(parts.unreadCount),
    parts.preview,
    parts.spokenDate,
  ]
    .filter(part => part !== null)
    .join(', ');
}

/** Rótulo de uma aba interna com contador: "Recebidos (2)"; sem o número enquanto carrega. */
export function countedLabel(title: string, count: number | undefined): string {
  return count === undefined ? title : `${title} (${count})`;
}
