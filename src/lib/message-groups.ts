import { isSameDay } from './dates';

/** Intervalo máximo entre mensagens do mesmo grupo (D13). */
export const GROUP_WINDOW_MS = 5 * 60 * 1000;

export type BubblePosition = 'single' | 'first' | 'middle' | 'last';

type GroupableMessage = {
  id: string;
  senderUid: string;
  createdAt: number;
  type?: string;
};

const isSystem = (message: GroupableMessage) => message.type === 'system';

export type ChatRow<M extends GroupableMessage> =
  | { type: 'date'; id: string; timestamp: number }
  | { type: 'message'; id: string; message: M; position: BubblePosition };

/** Mensagem de sistema nunca entra numa sequência e a quebra (D44). */
function belongTogether(a: GroupableMessage, b: GroupableMessage): boolean {
  return (
    !isSystem(a) &&
    !isSystem(b) &&
    a.senderUid === b.senderUid &&
    isSameDay(a.createdAt, b.createdAt) &&
    Math.abs(b.createdAt - a.createdAt) < GROUP_WINDOW_MS
  );
}

function positionOf(
  joinsPrevious: boolean,
  joinsNext: boolean,
): BubblePosition {
  if (joinsPrevious && joinsNext) {
    return 'middle';
  }
  if (joinsPrevious) {
    return 'last';
  }
  return joinsNext ? 'first' : 'single';
}

/**
 * Monta as linhas do chat a partir das mensagens em ordem cronológica:
 * um separador antes do primeiro balão de cada dia e a `position` de cada
 * balão no seu grupo (mesmo autor, mesmo dia, menos de 5 min entre elas).
 * O resultado também é cronológico.
 */
export function groupMessages<M extends GroupableMessage>(
  messages: readonly M[],
): ChatRow<M>[] {
  const rows: ChatRow<M>[] = [];
  messages.forEach((message, index) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];

    if (
      previous === undefined ||
      !isSameDay(previous.createdAt, message.createdAt)
    ) {
      rows.push({
        type: 'date',
        id: `date-${message.id}`,
        timestamp: message.createdAt,
      });
    }

    const joinsPrevious =
      previous !== undefined && belongTogether(previous, message);
    const joinsNext = next !== undefined && belongTogether(message, next);
    rows.push({
      type: 'message',
      id: message.id,
      message,
      position: positionOf(joinsPrevious, joinsNext),
    });
  });
  return rows;
}

/** No grupo, o nome vai no primeiro balão da sequência e o avatar no último (D44). */
export function sequenceEdges(position: BubblePosition): {
  startsSequence: boolean;
  endsSequence: boolean;
} {
  return {
    startsSequence: position === 'single' || position === 'first',
    endsSequence: position === 'single' || position === 'last',
  };
}
