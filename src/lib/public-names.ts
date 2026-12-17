import type { Unsubscribe } from './realtime';

// Nome exibido nas listas e no chat (BR-PRF-003): o do perfil público, com a
// cópia antiga como reserva enquanto carrega ou quando não pode ser lido.

export type PublicNames = ReadonlyMap<string, string>;

export type SubscribePublicName = (
  uid: string,
  onName: (name: string | null) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

/**
 * Troca o `name` (cópia; num pedido enviado pode faltar) pelo nome do perfil
 * público, quando ele chegou.
 */
export function withPublicNames<T extends { name?: string }>(
  items: readonly T[],
  names: PublicNames,
  uidOf: (item: T) => string,
): T[] {
  return items.map(item => {
    const publicName = names.get(uidOf(item));
    return publicName === undefined || publicName === item.name
      ? item
      : { ...item, name: publicName };
  });
}

/** Ordem alfabética pelo nome exibido (Contatos). */
export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((firstItem, secondItem) =>
    firstItem.name.localeCompare(secondItem.name),
  );
}

type Listener = { stop: Unsubscribe; hasFailed: boolean };

/**
 * Mantém um listener de perfil público por uid acompanhado. `track` liga os
 * novos e desliga os que saíram. Uma leitura negada é cancelada pelo SDK: o
 * uid fica sem listener e é assinado de novo no próximo `track` (quando a
 * lista muda, por exemplo depois de um aceite).
 */
export function createPublicNamesTracker(
  subscribe: SubscribePublicName,
  onChange: (names: PublicNames) => void,
) {
  const listeners = new Map<string, Listener>();
  let names: PublicNames = new Map();

  const setName = (uid: string, name: string | null) => {
    if ((names.get(uid) ?? null) === name) {
      return;
    }
    const next = new Map(names);
    if (name === null) {
      next.delete(uid);
    } else {
      next.set(uid, name);
    }
    names = next;
    onChange(names);
  };

  const stopListening = (uid: string) => {
    listeners.get(uid)?.stop();
    listeners.delete(uid);
    setName(uid, null);
  };

  const listen = (uid: string) => {
    const listener: Listener = { stop: () => undefined, hasFailed: false };
    listener.stop = subscribe(
      uid,
      name => setName(uid, name),
      () => {
        listener.hasFailed = true;
        if (listeners.get(uid) === listener) {
          listeners.delete(uid);
        }
        setName(uid, null);
      },
    );
    if (!listener.hasFailed) {
      listeners.set(uid, listener);
    }
  };

  return {
    track(uids: readonly string[]) {
      const wanted = new Set(uids);
      for (const uid of [...listeners.keys()]) {
        if (!wanted.has(uid)) {
          stopListening(uid);
        }
      }
      for (const uid of wanted) {
        if (!listeners.has(uid)) {
          listen(uid);
        }
      }
    },
    stop() {
      for (const uid of [...listeners.keys()]) {
        stopListening(uid);
      }
    },
  };
}

/**
 * Nome do cabeçalho do chat. Somente leitura: sempre o nome do resumo da
 * conversa, mesmo com pedido pendente (BR-PRF-005); senão o perfil público.
 * Em ambos, o nome com que o chat foi aberto é a reserva.
 */
export function chatDisplayName({
  isReadOnly,
  openedWith,
  summaryName,
  publicName,
}: {
  isReadOnly: boolean;
  openedWith: string;
  summaryName: string | undefined;
  publicName: string | undefined;
}): string {
  const preferred = isReadOnly ? summaryName : publicName;
  return preferred === undefined || preferred.trim() === ''
    ? openedWith
    : preferred;
}
