import { normalizeForSearch } from './search';

/**
 * Mensagens já carregadas pelo chat, guardadas para a busca de Conversas
 * (FR-SRC-004). Ficam só na memória do app, por conta e conversa, nunca no
 * disco nem no log (BR-SRC-007).
 */

/** Máximo de mensagens guardadas por conversa: as mais recentes (BR-SRC-006). */
export const LOADED_MESSAGES_LIMIT = 500;

/** A busca nas mensagens começa com este número de caracteres (BR-SRC-008). */
export const MESSAGE_SEARCH_MIN_LENGTH = 3;

/** O mínimo de uma mensagem mostrada no chat para guardar na busca. */
export type LoadedMessage = {
  id: string;
  type: string;
  text: string;
  /** Imagem válida da mensagem; sem ela, o chat mostra "não suportada". */
  image?: unknown;
  createdAt: number;
  /** Apagada para todos (W15): sai da busca. */
  deletedAt?: number;
};

type StoredMessage = { createdAt: number; text: string; normalized: string };

/** Mensagens de uma conversa por id, em ordem cronológica. */
type StoredConversation = ReadonlyMap<string, StoredMessage>;

export type LoadedMessagesSnapshot = {
  /**
   * Alguma mensagem guardada da conversa contém o termo (já normalizado)?
   * Termos com menos de 3 caracteres nunca correspondem (BR-SRC-008).
   */
  hasMatch: (uid: string, chatId: string, needle: string) => boolean;
};

export type LoadedMessages = {
  /**
   * Guarda o que o chat mostra agora da conversa (BR-SRC-006, BR-SRC-010).
   * `hiddenIds`: as que apaguei para mim saem também do que já estava guardado.
   */
  remember: (
    uid: string,
    chatId: string,
    shown: readonly LoadedMessage[],
    hiddenIds?: ReadonlySet<string>,
  ) => void;
  /** Esquece uma conversa ("apagar conversa", BR-SRC-007). */
  forget: (uid: string, chatId: string) => void;
  /**
   * Esquece uma mensagem apagada para todos, também com o chat fechado (ex.:
   * a prévia do resumo virou `deleted`, BR-SRC-010).
   */
  forgetMessage: (uid: string, chatId: string, messageId: string) => void;
  /** Esquece tudo (sair da conta, BR-SRC-007). */
  clear: () => void;
  /** Muda só quando o conteúdo guardado muda. */
  getSnapshot: () => LoadedMessagesSnapshot;
  subscribe: (listener: () => void) => () => void;
};

const keyFor = (uid: string, chatId: string) => `${uid}/${chatId}`;

const NO_HIDDEN_IDS: ReadonlySet<string> = new Set();

/**
 * Entram na busca o texto das mensagens de texto (BR-SRC-005) e a legenda das
 * imagens que o chat desenha (BR-ATT-011); imagem sem legenda, ou inválida
 * (mostrada como "não suportada"), ou apagada para todos, não entra.
 */
const isSearchable = (message: LoadedMessage) =>
  message.deletedAt === undefined &&
  message.text !== '' &&
  (message.type === 'text' ||
    (message.type === 'image' && message.image !== undefined));

/**
 * Junta o que o chat mostra agora ao que já estava guardado: o trecho mostrado
 * substitui o guardado no mesmo período (edições e exclusões passam a contar,
 * BR-SRC-010); as mensagens mais antigas, vistas antes, continuam. Fica só com
 * as 500 mais recentes.
 */
function mergeShownMessages(
  stored: StoredConversation,
  shown: readonly LoadedMessage[],
  hiddenIds: ReadonlySet<string>,
): StoredConversation {
  const oldestShown = shown[0];
  const entries: [string, StoredMessage][] = [];
  for (const [id, message] of stored) {
    const isBeforeShown =
      oldestShown === undefined || message.createdAt < oldestShown.createdAt;
    if (isBeforeShown && !hiddenIds.has(id)) {
      entries.push([id, message]);
    }
  }
  for (const message of shown.filter(isSearchable)) {
    const previous = stored.get(message.id);
    // Normaliza só o que é novo ou mudou: o resto reaproveita o já guardado.
    entries.push([
      message.id,
      previous !== undefined && previous.text === message.text
        ? previous
        : {
            createdAt: message.createdAt,
            text: message.text,
            normalized: normalizeForSearch(message.text),
          },
    ]);
  }
  return new Map(entries.slice(-LOADED_MESSAGES_LIMIT));
}

function isSameConversation(
  first: StoredConversation,
  second: StoredConversation,
): boolean {
  if (first.size !== second.size) {
    return false;
  }
  for (const [id, message] of first) {
    if (second.get(id) !== message) {
      return false;
    }
  }
  return true;
}

function toSnapshot(
  conversations: ReadonlyMap<string, StoredConversation>,
): LoadedMessagesSnapshot {
  return {
    hasMatch: (uid, chatId, needle) => {
      if (needle.length < MESSAGE_SEARCH_MIN_LENGTH) {
        return false;
      }
      const stored = conversations.get(keyFor(uid, chatId));
      if (stored === undefined) {
        return false;
      }
      for (const message of stored.values()) {
        if (message.normalized.includes(needle)) {
          return true;
        }
      }
      return false;
    },
  };
}

export function createLoadedMessages(): LoadedMessages {
  let conversations = new Map<string, StoredConversation>();
  let snapshot = toSnapshot(conversations);
  const listeners = new Set<() => void>();

  const publish = (next: Map<string, StoredConversation>) => {
    conversations = next;
    snapshot = toSnapshot(next);
    listeners.forEach(listener => listener());
  };

  return {
    remember: (uid, chatId, shown, hiddenIds = NO_HIDDEN_IDS) => {
      const key = keyFor(uid, chatId);
      const stored = conversations.get(key) ?? new Map();
      const merged = mergeShownMessages(stored, shown, hiddenIds);
      if (isSameConversation(stored, merged)) {
        return;
      }
      publish(new Map(conversations).set(key, merged));
    },
    forget: (uid, chatId) => {
      const key = keyFor(uid, chatId);
      if (!conversations.has(key)) {
        return;
      }
      const next = new Map(conversations);
      next.delete(key);
      publish(next);
    },
    forgetMessage: (uid, chatId, messageId) => {
      const key = keyFor(uid, chatId);
      const stored = conversations.get(key);
      if (stored === undefined || !stored.has(messageId)) {
        return;
      }
      const remaining = new Map(stored);
      remaining.delete(messageId);
      publish(new Map(conversations).set(key, remaining));
    },
    clear: () => {
      if (conversations.size > 0) {
        publish(new Map());
      }
    },
    getSnapshot: () => snapshot,
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
