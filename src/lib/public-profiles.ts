import type { Unsubscribe } from './realtime';

// Nome e foto exibidos nas listas e no chat (BR-PRF-003): os do perfil
// público, com a cópia antiga do nome (e as iniciais) como reserva enquanto
// carrega ou quando não pode ser lido.

/** O que as telas usam do perfil público de uma pessoa. */
export type PublicPerson = { name: string; photo?: string };

export type PublicPeople = ReadonlyMap<string, PublicPerson>;

export type SubscribePublicPerson = (
  uid: string,
  onPerson: (person: PublicPerson | null) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

/**
 * Troca o `name` (cópia; num pedido enviado pode faltar) pelo nome do perfil
 * público e acrescenta a `photo`, quando o perfil chegou.
 */
export function withPublicProfiles<T extends { name?: string }>(
  items: readonly T[],
  people: PublicPeople,
  uidOf: (item: T) => string,
): (T & { photo?: string })[] {
  return items.map(item => {
    const person = people.get(uidOf(item));
    return person === undefined
      ? item
      : { ...item, name: person.name, photo: person.photo };
  });
}

const isSamePerson = (
  first: PublicPerson | undefined,
  second: PublicPerson | null,
) =>
  first === undefined
    ? second === null
    : second !== null &&
      first.name === second.name &&
      first.photo === second.photo;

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
export function createPublicProfilesTracker(
  subscribe: SubscribePublicPerson,
  onChange: (people: PublicPeople) => void,
) {
  const listeners = new Map<string, Listener>();
  let people: PublicPeople = new Map();

  const setPerson = (uid: string, person: PublicPerson | null) => {
    if (isSamePerson(people.get(uid), person)) {
      return;
    }
    const next = new Map(people);
    if (person === null) {
      next.delete(uid);
    } else {
      next.set(uid, person);
    }
    people = next;
    onChange(people);
  };

  const stopListening = (uid: string) => {
    listeners.get(uid)?.stop();
    listeners.delete(uid);
    setPerson(uid, null);
  };

  const listen = (uid: string) => {
    const listener: Listener = { stop: () => undefined, hasFailed: false };
    listener.stop = subscribe(
      uid,
      person => setPerson(uid, person),
      () => {
        listener.hasFailed = true;
        if (listeners.get(uid) === listener) {
          listeners.delete(uid);
        }
        setPerson(uid, null);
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
