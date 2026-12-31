// Menções em grupos (STEP-MEN-01: FR-MEN-001, 002 e 004; BR-MEN-001 a 005 e
// 008; write-sets "W12 com menções" e "W14 de grupo com menções"). Sem
// Firebase: detecção do "@", filtro, escolha, quebra ao editar, o mapa a
// gravar e os trechos destacados no balão.

import { normalizeForSearch } from './search';

/** Caractere que abre a lista de sugestões (BR-MEN-003). */
export const MENTION_TRIGGER = '@';

/** No máximo 19 mencionados por mensagem, um por pessoa (BR-MEN-004). */
export const MAX_MENTIONS = 19;

/** Limite do nome escrito numa menção (DM-16: 1 a 60). */
export const MENTION_NAME_MAX_LENGTH = 60;

export const NO_ONE_TO_MENTION = 'Ninguém para mencionar';

/** Sufixo do rótulo acessível do balão que me menciona (design fase 6 §5). */
export const MENTION_TO_ME_LABEL = ', menção a você';

/** Rótulo da linha com a marca "@": o de hoje + ", menção a você" (BR-MEN-007). */
export const withMentionSuffix = (label: string, hasMention: boolean): string =>
  hasMention ? `${label}${MENTION_TO_ME_LABEL}` : label;

/** `messages/{g}/{m}/mentions`: uid → nome como foi escrito (D-P6-4). */
export type MessageMentions = Record<string, string>;

/** Uma menção no campo: o trecho "@{nome}" começa em `start`. */
export type DraftMention = { uid: string; name: string; start: number };

/** Membro que posso mencionar (BR-MEN-002). */
export type MentionCandidate = { uid: string; name: string; photo?: string };

/** O "@" em digitação: onde está e o texto entre ele e o cursor. */
export type MentionQuery = { start: number; end: number; text: string };

const mentionText = (name: string) => MENTION_TRIGGER + name;

const mentionEnd = (mention: DraftMention) =>
  mention.start + mentionText(mention.name).length;

const isWhitespace = (character: string) => /\s/.test(character);

/** A menção ainda está inteira no texto, no mesmo lugar. */
const isIntact = (text: string, mention: DraftMention) =>
  text.startsWith(mentionText(mention.name), mention.start);

/**
 * O "@" que está sendo digitado antes do cursor, se houver: no começo do
 * texto ou depois de espaço ou quebra de linha ("email@x" não abre), sem
 * quebra de linha até o cursor e fora de uma menção já escolhida (BR-MEN-003).
 */
export function activeMentionQuery(
  text: string,
  cursor: number,
  mentions: readonly DraftMention[],
): MentionQuery | null {
  const end = Math.min(Math.max(cursor, 0), text.length);
  const start = end === 0 ? -1 : text.lastIndexOf(MENTION_TRIGGER, end - 1);
  if (start === -1) {
    return null;
  }
  const opensQuery = start === 0 || isWhitespace(text.charAt(start - 1));
  const query = text.slice(start + 1, end);
  if (!opensQuery || query.includes('\n') || query.length > MENTION_NAME_MAX_LENGTH) {
    return null;
  }
  const isInsideMention = mentions.some(
    mention =>
      isIntact(text, mention) && start >= mention.start && start < mentionEnd(mention),
  );
  return isInsideMention ? null : { start, end, text: query };
}

/**
 * Sugestões para o texto digitado depois do "@", em ordem alfabética
 * (pt-BR): o nome ou qualquer palavra dele começa com o texto, sem
 * maiúsculas nem acentos (BR-SRC-001). "@br" → "Bruno Lima".
 */
export function filterMentionCandidates(
  candidates: readonly MentionCandidate[],
  query: string,
): MentionCandidate[] {
  const needle = normalizeForSearch(query);
  const matches = (name: string) => {
    const normalized = normalizeForSearch(name);
    return (
      normalized.startsWith(needle) ||
      normalized.split(/\s+/).some(word => word.startsWith(needle))
    );
  };
  return candidates
    .filter(candidate => matches(candidate.name))
    .sort((first, second) => first.name.localeCompare(second.name, 'pt-BR'));
}

/**
 * A lista fica aberta enquanto houver "@" em digitação; um espaço depois de
 * um filtro sem resultado a fecha (design fase 6, "Fecha").
 */
export function isSuggestionListOpen(
  query: MentionQuery | null,
  suggestionCount: number,
): boolean {
  if (query === null) {
    return false;
  }
  return suggestionCount > 0 || !/\s/.test(query.text);
}

/**
 * Atualiza as menções depois de uma mudança no texto: as que ficam antes da
 * mudança continuam, as depois andam junto, e a que teve qualquer letra
 * alterada se desfaz (vira texto comum, BR-MEN-003).
 */
export function shiftMentions(
  previousText: string,
  nextText: string,
  mentions: readonly DraftMention[],
): DraftMention[] {
  const maxCommon = Math.min(previousText.length, nextText.length);
  let prefix = 0;
  while (prefix < maxCommon && previousText[prefix] === nextText[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < maxCommon - prefix &&
    previousText[previousText.length - 1 - suffix] ===
      nextText[nextText.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const changeEnd = previousText.length - suffix;
  const delta = nextText.length - previousText.length;
  const isInsertion = changeEnd === prefix;
  return mentions.flatMap(mention => {
    const end = mentionEnd(mention);
    if (end <= prefix) {
      return [mention];
    }
    const startsAfterChange = isInsertion
      ? mention.start >= prefix
      : mention.start >= changeEnd;
    if (startsAfterChange) {
      const moved = { ...mention, start: mention.start + delta };
      return isIntact(nextText, moved) ? [moved] : [];
    }
    return [];
  });
}

/**
 * Tocar num nome: troca "@texto" por "@{nome} " e põe o cursor depois do
 * espaço. `null` quando o resultado passaria do limite do campo.
 */
export function applyMentionChoice(
  text: string,
  query: MentionQuery,
  candidate: MentionCandidate,
  mentions: readonly DraftMention[],
  maxLength: number,
): { text: string; cursor: number; mentions: DraftMention[] } | null {
  const inserted = `${mentionText(candidate.name)} `;
  const nextText = text.slice(0, query.start) + inserted + text.slice(query.end);
  if (nextText.length > maxLength) {
    return null;
  }
  const kept = shiftMentions(text, nextText, mentions);
  return {
    text: nextText,
    cursor: query.start + inserted.length,
    mentions: [...kept, { uid: candidate.uid, name: candidate.name, start: query.start }],
  };
}

/** As menções do campo que continuam inteiras no texto atual. */
export function intactMentions(
  text: string,
  mentions: readonly DraftMention[],
): DraftMention[] {
  return mentions.filter(mention => isIntact(text, mention));
}

/**
 * O mapa a gravar (W12, W14): uma entrada por pessoa (a primeira), só as
 * inteiras no texto, só de quem `canMention` aceita (membro ativo, não
 * bloqueado) e no máximo 19 (BR-MEN-004). `null` sem nenhuma.
 */
export function mentionsToSave(
  text: string,
  mentions: readonly DraftMention[],
  canMention: (uid: string) => boolean = () => true,
): MessageMentions | null {
  const saved: MessageMentions = {};
  let count = 0;
  for (const mention of intactMentions(text, mentions)) {
    const isValidName =
      mention.name.length >= 1 && mention.name.length <= MENTION_NAME_MAX_LENGTH;
    if (
      count < MAX_MENTIONS &&
      isValidName &&
      saved[mention.uid] === undefined &&
      canMention(mention.uid)
    ) {
      saved[mention.uid] = mention.name;
      count += 1;
    }
  }
  return count === 0 ? null : saved;
}

/** O que o resumo do grupo diz da marca "@" (DM-16, D-P6-7). */
export type MentionMarkSummary = {
  updatedAt: number;
  lastSenderUid: string;
  lastMentionAt?: number;
  lastMentionBy?: string;
};

/**
 * A última mensagem do resumo me menciona (D-P6-8): a marca é da mesma
 * gravação (`lastMentionAt === updatedAt`) e do mesmo autor. Sem leitura nova.
 */
export const lastMessageMentionsMe = (summary: MentionMarkSummary): boolean =>
  summary.lastMentionAt !== undefined &&
  summary.lastMentionAt === summary.updatedAt &&
  summary.lastMentionBy === summary.lastSenderUid;

/**
 * Marca "@" na linha (BR-MEN-007): há menção a mim não vista, de alguém que
 * eu não bloqueei (BR-MEN-002). Vale também arquivada e silenciada.
 */
export const hasMentionMark = (
  summary: Pick<MentionMarkSummary, 'lastMentionAt' | 'lastMentionBy'>,
  isBlockedByMe: (uid: string) => boolean,
): boolean =>
  summary.lastMentionAt !== undefined &&
  summary.lastMentionBy !== undefined &&
  !isBlockedByMe(summary.lastMentionBy);

/** W17 e W19 de grupo: o dono apaga a marca "@" (os dois campos juntos, «MENTION_PAIR»). */
export const clearMentionMark = (
  uid: string,
  chatId: string,
): Record<string, null> => ({
  [`conversations/${uid}/${chatId}/lastMentionAt`]: null,
  [`conversations/${uid}/${chatId}/lastMentionBy`]: null,
});

/** Os dois mapas têm as mesmas pessoas com os mesmos nomes (`null` = sem menções). */
export function sameMentions(
  first: MessageMentions | null,
  second: MessageMentions | null,
): boolean {
  const firstEntries = Object.entries(first ?? {});
  const secondMap = second ?? {};
  return (
    firstEntries.length === Object.keys(secondMap).length &&
    firstEntries.every(([uid, name]) => secondMap[uid] === name)
  );
}

/** Só as menções de quem ainda posso mencionar (reenvio, W12). */
export function keepMentionsOf(
  mentions: MessageMentions | undefined,
  allowedUids: ReadonlySet<string>,
): MessageMentions | undefined {
  if (mentions === undefined) {
    return undefined;
  }
  const kept = Object.entries(mentions).filter(([uid]) => allowedUids.has(uid));
  return kept.length === 0 ? undefined : Object.fromEntries(kept);
}

/** Cada ocorrência de "@{nome}" no texto, de uma menção da mensagem. */
type Occurrence = { uid: string; name: string; start: number; length: number };

function occurrencesOf(text: string, mentions: MessageMentions): Occurrence[] {
  const found: Occurrence[] = [];
  for (const [uid, name] of Object.entries(mentions)) {
    if (name === '') {
      continue;
    }
    const needle = mentionText(name);
    let index = text.indexOf(needle);
    while (index !== -1) {
      found.push({ uid, name, start: index, length: needle.length });
      index = text.indexOf(needle, index + needle.length);
    }
  }
  // Na mesma posição, o nome mais longo vence ("@Ana Paula" sobre "@Ana").
  found.sort(
    (first, second) => first.start - second.start || second.length - first.length,
  );
  const ranges: Occurrence[] = [];
  let cursor = 0;
  for (const occurrence of found) {
    if (occurrence.start >= cursor) {
      ranges.push(occurrence);
      cursor = occurrence.start + occurrence.length;
    }
  }
  return ranges;
}

/** As menções de uma mensagem ao abrir a edição, nas posições do texto. */
export function draftMentionsFrom(
  text: string,
  mentions: MessageMentions | undefined,
): DraftMention[] {
  if (mentions === undefined) {
    return [];
  }
  return occurrencesOf(text, mentions).map(occurrence => ({
    uid: occurrence.uid,
    name: occurrence.name,
    start: occurrence.start,
  }));
}

/** Trecho do balão: texto comum, menção ou menção a mim. */
export type MentionPart = {
  start: number;
  text: string;
  kind: 'plain' | 'mention' | 'mentionSelf';
};

/**
 * A mensagem me menciona e o destaque "a você" vale: a chave é o meu uid, o
 * trecho está no texto e o autor não é alguém que eu bloqueei (BR-MEN-002,
 * Q-DM-20 = A).
 */
export function mentionsMe(
  message: { text: string; senderUid: string; mentions?: MessageMentions },
  myUid: string,
  isBlockedByMe: (uid: string) => boolean,
): boolean {
  if (message.mentions === undefined || message.senderUid === myUid) {
    return false;
  }
  if (isBlockedByMe(message.senderUid)) {
    return false;
  }
  return occurrencesOf(message.text, message.mentions).some(
    occurrence => occurrence.uid === myUid,
  );
}

/**
 * O texto do balão dividido em trechos (BR-MEN-005): cada "@{nome}" de uma
 * menção é destacado; o meu, como "a você" só quando `mentionsMe` vale.
 * Sem menções, um trecho comum com o texto inteiro.
 */
export function mentionParts(
  message: { text: string; senderUid: string; mentions?: MessageMentions },
  myUid: string,
  isBlockedByMe: (uid: string) => boolean,
): MentionPart[] {
  const { text } = message;
  if (message.mentions === undefined) {
    return [{ start: 0, text, kind: 'plain' }];
  }
  const showsSelf = mentionsMe(message, myUid, isBlockedByMe);
  const parts: MentionPart[] = [];
  let cursor = 0;
  for (const occurrence of occurrencesOf(text, message.mentions)) {
    if (occurrence.start > cursor) {
      parts.push({ start: cursor, text: text.slice(cursor, occurrence.start), kind: 'plain' });
    }
    parts.push({
      start: occurrence.start,
      text: text.slice(occurrence.start, occurrence.start + occurrence.length),
      kind: showsSelf && occurrence.uid === myUid ? 'mentionSelf' : 'mention',
    });
    cursor = occurrence.start + occurrence.length;
  }
  if (cursor < text.length || parts.length === 0) {
    parts.push({ start: cursor, text: text.slice(cursor), kind: 'plain' });
  }
  return parts;
}

/** Trechos do campo: as menções inteiras destacadas, o resto comum. */
export function draftParts(
  text: string,
  mentions: readonly DraftMention[],
): { start: number; text: string; isMention: boolean }[] {
  const sorted = intactMentions(text, mentions).sort(
    (first, second) => first.start - second.start,
  );
  const parts: { start: number; text: string; isMention: boolean }[] = [];
  let cursor = 0;
  for (const mention of sorted) {
    if (mention.start < cursor) {
      continue;
    }
    if (mention.start > cursor) {
      parts.push({ start: cursor, text: text.slice(cursor, mention.start), isMention: false });
    }
    parts.push({ start: mention.start, text: mentionText(mention.name), isMention: true });
    cursor = mentionEnd(mention);
  }
  if (cursor < text.length) {
    parts.push({ start: cursor, text: text.slice(cursor), isMention: false });
  }
  return parts;
}

/**
 * Quem pode ser mencionado (BR-MEN-002): membros ativos, menos eu, quem eu
 * bloqueei e contas excluídas. Quem me bloqueou continua (o app não sabe).
 */
export function mentionCandidates(
  members: readonly { id: string; leftAt?: number }[],
  {
    myUid,
    isBlockedByMe,
    identityOf,
  }: {
    myUid: string;
    isBlockedByMe: (uid: string) => boolean;
    identityOf: (uid: string) => { name: string; photo?: string; isDeleted?: boolean };
  },
): MentionCandidate[] {
  return members.flatMap(member => {
    if (member.leftAt !== undefined || member.id === myUid || isBlockedByMe(member.id)) {
      return [];
    }
    const identity = identityOf(member.id);
    if (identity.isDeleted === true) {
      return [];
    }
    return [{ uid: member.id, name: identity.name, photo: identity.photo }];
  });
}
