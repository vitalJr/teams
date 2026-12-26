// "digitando…" (FR-PRS-002, BR-PRS-003, BR-PRS-007, S-PRS-3; screens.md §28).
// Funções puras: textos, quem aparece digitando e o limitador de gravações.

import { isPermissionDenied } from './errors';

/** No máximo 1 gravação a cada 3 s enquanto digita (BR-PRS-003, §11). */
export const TYPING_RENEW_INTERVAL_MS = 3000;
/** Sem atualização há mais de 5 s, o sinal expira (BR-PRS-003). */
export const TYPING_EXPIRY_MS = 5000;

const ONE_TO_ONE_TEXT = 'digitando…';

/**
 * Texto do subtítulo e da prévia. 1:1: "digitando…"; grupo: "{nome} está
 * digitando…", "{nome1} e {nome2} estão digitando…" ou "{n} pessoas estão
 * digitando…". `names` já sem mim e na ordem de início. `null` = ninguém.
 */
export function typingLabel(
  names: readonly string[],
  isGroup: boolean,
): string | null {
  if (names.length === 0) {
    return null;
  }
  if (!isGroup) {
    return ONE_TO_ONE_TEXT;
  }
  if (names.length === 1) {
    return `${names[0]} está digitando…`;
  }
  if (names.length === 2) {
    return `${names[0]} e ${names[1]} estão digitando…`;
  }
  return `${names.length} pessoas estão digitando…`;
}

/** O mesmo texto para o leitor de tela, sem as reticências ("Ana está digitando"). */
export const typingSpokenText = (label: string): string =>
  label.replace(/…$/, '');

/** `typing/{chatId}/{uid}` já validado. */
export type TypingEntry = { startedAt: number; updatedAt: number };

/** O que o app sabe de cada entrada: os dados e quando esconder (relógio local). */
export type TypingSighting = TypingEntry & { hideAt: number };
export type TypingSightings = ReadonlyMap<string, TypingSighting>;

/**
 * Atualiza o que foi visto com um novo valor do nó do chat. No primeiro valor
 * (`previous === null`), as entradas antigas (aparelho que caiu antes do
 * `onDisconnect`) contam só pelo que falta dos 5 s, pelo relógio do servidor
 * (`localNow + serverOffset`). Depois, cada entrada nova ou renovada é
 * "digitando agora" e some 5 s depois, pelo relógio local.
 */
export function nextTypingSightings(
  previous: TypingSightings | null,
  entries: Readonly<Record<string, TypingEntry>>,
  localNow: number,
  serverOffset: number,
): TypingSightings {
  const next = new Map<string, TypingSighting>();
  for (const [typerUid, entry] of Object.entries(entries)) {
    const known = previous?.get(typerUid);
    if (known !== undefined && known.updatedAt === entry.updatedAt) {
      next.set(typerUid, { ...entry, hideAt: known.hideAt });
      continue;
    }
    const hideAt =
      previous === null
        ? localNow + TYPING_EXPIRY_MS - (localNow + serverOffset - entry.updatedAt)
        : localNow + TYPING_EXPIRY_MS;
    next.set(typerUid, { ...entry, hideAt });
  }
  return next;
}

/**
 * Quem aparece digitando agora: sem mim (nem de outro aparelho meu), só quem
 * `isAllowed` aceita (grupo: membros ativos), em ordem de início (S-PRS-3).
 */
export function visibleTypers(
  sightings: TypingSightings,
  localNow: number,
  myUid: string,
  isAllowed: (typerUid: string) => boolean = () => true,
): string[] {
  return [...sightings.entries()]
    .filter(
      ([typerUid, sighting]) =>
        typerUid !== myUid && sighting.hideAt > localNow && isAllowed(typerUid),
    )
    .sort(
      ([firstUid, first], [secondUid, second]) =>
        first.startedAt - second.startedAt || firstUid.localeCompare(secondUid),
    )
    .map(([typerUid]) => typerUid);
}

/** Próximo instante (local) em que alguém visível deixa de aparecer; `null` sem ninguém. */
export function nextHideAt(
  sightings: TypingSightings,
  localNow: number,
): number | null {
  const upcoming = [...sightings.values()]
    .map(sighting => sighting.hideAt)
    .filter(hideAt => hideAt > localNow);
  return upcoming.length === 0 ? null : Math.min(...upcoming);
}

/** As gravações do W27 de um chat; cada uma resolve quando o servidor confirma. */
export type TypingWrites = {
  start: () => Promise<void>;
  renew: () => Promise<void>;
  stop: () => Promise<void>;
};

export type TypingSender = {
  /** O texto do campo mudou (só digitação, não edição de mensagem, P-PRS-D3 = A). */
  onTextChange: (text: string) => void;
  /** Parar: enviar, sair do chat, segundo plano, sem conexão, somente leitura. */
  stop: () => void;
};

/**
 * Quem digita (W27): começa na 1ª mudança com texto, renova no máximo a cada
 * 3 s enquanto o texto muda e para com o campo vazio ou 5 s sem mudança. As
 * gravações vão em fila, na ordem: um "parar" nunca passa à frente de um
 * "começar". Negado pelas regras (contato removido, bloqueio, saí do grupo):
 * para em silêncio e não grava mais.
 */
export function createTypingSender(
  writes: TypingWrites,
  now: () => number = Date.now,
): TypingSender {
  let isTyping = false;
  let isDenied = false;
  let lastWriteAt = 0;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let queue: Promise<void> = Promise.resolve();

  const clearIdleTimer = () => {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const enqueue = (write: () => Promise<void>) => {
    queue = queue.then(write).catch(error => {
      if (isPermissionDenied(error)) {
        isDenied = true;
        isTyping = false;
        clearIdleTimer();
      }
      // Outras falhas: o próximo sinal tenta de novo; nada a mostrar.
    });
  };

  const stop = () => {
    clearIdleTimer();
    if (!isTyping) {
      return;
    }
    isTyping = false;
    enqueue(writes.stop);
  };

  const onTextChange = (text: string) => {
    if (isDenied) {
      return;
    }
    if (text.trim() === '') {
      stop();
      return;
    }
    const current = now();
    if (!isTyping) {
      isTyping = true;
      lastWriteAt = current;
      enqueue(writes.start);
    } else if (current - lastWriteAt >= TYPING_RENEW_INTERVAL_MS) {
      lastWriteAt = current;
      enqueue(writes.renew);
    }
    clearIdleTimer();
    idleTimer = setTimeout(stop, TYPING_EXPIRY_MS);
  };

  return { onTextChange, stop };
}
