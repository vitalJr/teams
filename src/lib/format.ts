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
 * Textos pesquisados de uma conversa (BR-SRC-001, BR-ATT-011): o nome e a
 * prévia exibida da última mensagem (o texto, "Foto", a legenda ou o rótulo do
 * app), sem o prefixo "Você: ".
 */
export function conversationSearchFields(conversation: {
  name: string;
  lastMessageType: string;
  lastMessage: string;
}): string[] {
  return [
    conversation.name,
    messagePreview({
      type: conversation.lastMessageType,
      text: conversation.lastMessage,
    }).text,
  ];
}

/** Nome mostrado quando não se sabe o nome do outro participante. */
export const UNKNOWN_CONTACT_NAME = 'Contato';

/** Prefixo da prévia quando a última mensagem é minha (FR-UNR-004). */
export const OWN_MESSAGE_PREFIX = 'Você: ';

/** Prévia de uma imagem sem legenda (FR-ATT-003). */
export const IMAGE_PREVIEW_TEXT = 'Foto';

/** Ícone antes da prévia de uma imagem (screens.md §17.5). */
export const IMAGE_PREVIEW_ICON = 'image-outline';

/** Prévia de uma mensagem: o texto exibido, o falado e o ícone, se houver. */
export type MessagePreview = {
  text: string;
  spokenText: string;
  icon?: typeof IMAGE_PREVIEW_ICON;
};

/**
 * Prévia de uma mensagem, sem o "Você: ". Imagem (FR-ATT-003): a legenda ou
 * "Foto" (`text` vazio = sem legenda), sempre com o ícone; falada "Foto" ou
 * "Foto, {legenda}".
 */
export function messagePreview(message: {
  type: string;
  text: string;
}): MessagePreview {
  if (message.type !== 'image') {
    const body = messageBodyText(message);
    return { text: body, spokenText: body };
  }
  const caption = message.text;
  return caption === ''
    ? {
        text: IMAGE_PREVIEW_TEXT,
        spokenText: IMAGE_PREVIEW_TEXT,
        icon: IMAGE_PREVIEW_ICON,
      }
    : {
        text: caption,
        spokenText: `${IMAGE_PREVIEW_TEXT}, ${caption}`,
        icon: IMAGE_PREVIEW_ICON,
      };
}

/**
 * Prévia da última mensagem na lista de Conversas: a de `messagePreview`, com
 * "Você: " antes do texto exibido e do falado quando fui eu que enviei.
 */
export function conversationPreview(
  lastMessage: { type: string; text: string; senderUid: string },
  myUid: string,
): MessagePreview {
  const preview = messagePreview(lastMessage);
  if (lastMessage.senderUid !== myUid) {
    return preview;
  }
  return {
    ...preview,
    text: `${OWN_MESSAGE_PREFIX}${preview.text}`,
    spokenText: `${OWN_MESSAGE_PREFIX}${preview.spokenText}`,
  };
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
