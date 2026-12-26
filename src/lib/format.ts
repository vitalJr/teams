/** Maior número exibido num contador; acima dele, "99+" (BR-UNR-002). */
export const BADGE_MAX = 99;

/** Texto do contador, ou `null` quando não há o que mostrar (0 ou negativo). */
export function badgeLabel(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
}

import {
  DELETED_MESSAGE_ICON,
  DELETED_MESSAGE_TEXT,
  DELETED_PREVIEW_TYPE,
} from './message-delete';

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
  lastMessageId?: string;
  hiddenLastMessageId?: string;
}): string[] {
  // Última apagada para mim: a prévia não aparece, então não é buscada (W16).
  if (
    conversation.hiddenLastMessageId !== undefined &&
    conversation.hiddenLastMessageId === conversation.lastMessageId
  ) {
    return [conversation.name];
  }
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
  icon?: typeof IMAGE_PREVIEW_ICON | typeof DELETED_MESSAGE_ICON;
  /** "Mensagem apagada" em itálico (screens.md §30.4). */
  isItalic?: boolean;
};

/** Prévia da última apagada para todos (W15): sem autor nem "Você:" (D56). */
const DELETED_PREVIEW: MessagePreview = {
  text: DELETED_MESSAGE_TEXT,
  spokenText: DELETED_MESSAGE_TEXT,
  icon: DELETED_MESSAGE_ICON,
  isItalic: true,
};

export const isDeletedPreview = (message: { type: string }) =>
  message.type === DELETED_PREVIEW_TYPE;

/**
 * Prévia de uma mensagem, sem o "Você: ". Imagem (FR-ATT-003): a legenda ou
 * "Foto" (`text` vazio = sem legenda), sempre com o ícone; falada "Foto" ou
 * "Foto, {legenda}".
 */
export function messagePreview(message: {
  type: string;
  text: string;
}): MessagePreview {
  if (isDeletedPreview(message)) {
    return DELETED_PREVIEW;
  }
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
  lastMessage: {
    type: string;
    text: string;
    senderUid: string;
    /** Apagada para mim: prévia sem texto, sem "Você:" nem "Foto" (BR-MSG-009). */
    isHidden?: boolean;
  },
  myUid: string,
): MessagePreview {
  if (lastMessage.isHidden === true) {
    return { text: '', spokenText: '' };
  }
  const preview = messagePreview(lastMessage);
  if (lastMessage.senderUid !== myUid || isDeletedPreview(lastMessage)) {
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
    .filter(part => part !== null && part !== '')
    .join(', ');
}

/** Rótulo de uma aba interna com contador: "Recebidos (2)"; sem o número enquanto carrega. */
export function countedLabel(title: string, count: number | undefined): string {
  return count === undefined ? title : `${title} (${count})`;
}

/** Reticências do corte de uma prévia (BR-PSH-001). */
export const ELLIPSIS = '…';

const ZERO_WIDTH_JOINER = 0x200d;

/** Código que se junta ao caractere anterior (acentos, seletor de variação, tom de pele, tags, keycap). */
function joinsPrevious(codePoint: number): boolean {
  return (
    (codePoint >= 0x0300 && codePoint <= 0x036f) ||
    (codePoint >= 0x1ab0 && codePoint <= 0x1aff) ||
    (codePoint >= 0x1dc0 && codePoint <= 0x1dff) ||
    (codePoint >= 0x20d0 && codePoint <= 0x20ff) ||
    (codePoint >= 0xfe00 && codePoint <= 0xfe0f) ||
    (codePoint >= 0xfe20 && codePoint <= 0xfe2f) ||
    (codePoint >= 0x1f3fb && codePoint <= 0x1f3ff) ||
    (codePoint >= 0xe0020 && codePoint <= 0xe007f) ||
    codePoint === ZERO_WIDTH_JOINER
  );
}

const isRegionalIndicator = (codePoint: number) =>
  codePoint >= 0x1f1e6 && codePoint <= 0x1f1ff;

/**
 * Caracteres visíveis de um texto: um emoji composto (família, tom de pele,
 * bandeira) ou uma letra com acento combinado contam como um só. O Hermes não
 * tem `Intl.Segmenter`, por isso a regra aproximada aqui.
 */
export function visibleCharacters(text: string): string[] {
  const characters: string[] = [];
  let previousCodePoint: number | undefined;
  let isOpenFlag = false;
  for (const symbol of text) {
    const codePoint = symbol.codePointAt(0) ?? 0;
    const lastIndex = characters.length - 1;
    const joinsLast =
      lastIndex >= 0 &&
      (joinsPrevious(codePoint) ||
        previousCodePoint === ZERO_WIDTH_JOINER ||
        (isOpenFlag && isRegionalIndicator(codePoint)));
    if (joinsLast) {
      characters[lastIndex] += symbol;
      isOpenFlag = false;
    } else {
      characters.push(symbol);
      isOpenFlag = isRegionalIndicator(codePoint);
    }
    previousCodePoint = codePoint;
  }
  return characters;
}

/**
 * Prévia numa linha: quebras de linha viram espaço e, acima de `maxLength`
 * caracteres visíveis, ficam os primeiros `maxLength` + "…" (BR-PSH-001).
 */
export function truncatePreview(text: string, maxLength: number): string {
  const characters = visibleCharacters(text.replace(/\r\n|\r|\n/g, ' '));
  return characters.length > maxLength
    ? `${characters.slice(0, maxLength).join('')}${ELLIPSIS}`
    : characters.join('');
}
