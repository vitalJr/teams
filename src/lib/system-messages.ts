// Textos das mensagens de sistema do grupo (BR-GRP-004, screens.md §25.2),
// montados no app a partir de `event`, do ator (`senderUid`) e do alvo
// (`targetUid`). "Você" quando sou o ator, "você" quando sou o alvo (P-GRP-D3).

import { UNSUPPORTED_MESSAGE_TEXT } from './format';

/** Trecho do texto escrito em peso 600 (o nome de uma pessoa ou "Você"). */
export type NameRange = { start: number; length: number };

export type SystemMessageText = { text: string; nameRanges: NameRange[] };

export type SystemMessageFields = {
  event?: string;
  senderUid: string;
  targetUid?: string;
  /** Novo nome, só em `groupRenamed` (G6). */
  name?: string;
};

type Part = { text: string; isName?: boolean };

function assemble(parts: readonly Part[]): SystemMessageText {
  let text = '';
  const nameRanges: NameRange[] = [];
  for (const part of parts) {
    if (part.isName === true) {
      nameRanges.push({ start: text.length, length: part.text.length });
    }
    text += part.text;
  }
  return { text, nameRanges };
}

/**
 * Texto da mensagem de sistema e os trechos de nome. `nameOf` dá o nome
 * exibido de cada pessoa (`memberDisplayName`). Evento desconhecido (versão
 * futura) ou sem o alvo que ele exige: "Mensagem não suportada nesta versão.".
 */
export function systemMessageText(
  message: SystemMessageFields,
  myUid: string,
  nameOf: (uid: string) => string,
): SystemMessageText {
  const person = (uid: string, isSentenceStart: boolean): Part => ({
    text: uid === myUid ? (isSentenceStart ? 'Você' : 'você') : nameOf(uid),
    isName: true,
  });
  const actor = person(message.senderUid, true);
  const target =
    message.targetUid === undefined
      ? undefined
      : person(message.targetUid, false);

  switch (message.event) {
    case 'groupCreated':
      return assemble([actor, { text: ' criou o grupo' }]);
    case 'groupRenamed':
      return message.name === undefined
        ? assemble([actor, { text: ' renomeou o grupo' }])
        : assemble([
            actor,
            { text: ` renomeou o grupo para "${message.name}"` },
          ]);
    case 'memberLeft':
      return message.targetUid === undefined
        ? unsupported()
        : assemble([person(message.targetUid, true), { text: ' saiu' }]);
    case 'memberAdded':
      return target === undefined
        ? unsupported()
        : assemble([actor, { text: ' adicionou ' }, target]);
    case 'memberRemoved':
      return target === undefined
        ? unsupported()
        : assemble([actor, { text: ' removeu ' }, target]);
    case 'adminPromoted':
      return target === undefined
        ? unsupported()
        : assemble([
            actor,
            { text: ' tornou ' },
            target,
            { text: ' administrador' },
          ]);
    default:
      return unsupported();
  }
}

const unsupported = (): SystemMessageText => ({
  text: UNSUPPORTED_MESSAGE_TEXT,
  nameRanges: [],
});

/** Rótulo do leitor de tela: "{texto}, {hora}" (screens.md §25.8). */
export const systemMessageAccessibilityLabel = (text: string, time: string) =>
  `${text}, ${time}`;

export type TextPart = { start: number; text: string; isName: boolean };

/** Divide o texto nos trechos normais e nos nomes, na ordem. */
export function textParts(
  text: string,
  nameRanges: readonly NameRange[],
): TextPart[] {
  const parts: TextPart[] = [];
  let cursor = 0;
  for (const range of nameRanges) {
    if (range.start > cursor) {
      parts.push({
        start: cursor,
        text: text.slice(cursor, range.start),
        isName: false,
      });
    }
    parts.push({
      start: range.start,
      text: text.slice(range.start, range.start + range.length),
      isName: true,
    });
    cursor = range.start + range.length;
  }
  if (cursor < text.length) {
    parts.push({ start: cursor, text: text.slice(cursor), isName: false });
  }
  return parts;
}
