// Cache em memória, por sessão, das leituras por id que a aba Conversas, o
// chat de quem saiu e os avisos fazem nos grupos ("Leituras do grupo no app"):
// entradas de `chatMembers` (nome do autor) e mensagens lidas pelo
// `lastMessageId` (prévia de sistema, BR-GRP-014). Sem Firebase: os leitores
// são injetados.

/** O que a tela usa de uma entrada de membro. */
export type DirectoryMember = { id: string; name?: string };

/** O que a prévia e o aviso usam de uma mensagem lida por id. */
export type DirectoryMessage = {
  id: string;
  type: string;
  senderUid: string;
  event?: string;
  targetUid?: string;
  name?: string;
};

export type GroupDirectorySnapshot = {
  /** `groupId` → `uid` → entrada (`null` = não consigo ler ou não existe). */
  members: ReadonlyMap<string, ReadonlyMap<string, DirectoryMember | null>>;
  /** `groupId/messageId` → mensagem (`null` = ausente ou negada). */
  messages: ReadonlyMap<string, DirectoryMessage | null>;
};

type Readers<M extends DirectoryMember, Msg extends DirectoryMessage> = {
  /** Lê as entradas que consigo ler (lista inteira, ou só as pedidas). */
  readMembers: (groupId: string, memberUids: readonly string[]) => Promise<M[]>;
  readMessage: (groupId: string, messageId: string) => Promise<Msg | null>;
};

export const directoryMessageKey = (groupId: string, messageId: string) =>
  `${groupId}/${messageId}`;

const EMPTY: GroupDirectorySnapshot = {
  members: new Map(),
  messages: new Map(),
};

export function createGroupDirectory<
  M extends DirectoryMember,
  Msg extends DirectoryMessage,
>({ readMembers, readMessage }: Readers<M, Msg>) {
  let snapshot: GroupDirectorySnapshot = EMPTY;
  const listeners = new Set<() => void>();
  const inFlight = new Set<string>();
  // Muda a cada `clear`: o resultado de uma leitura de antes é descartado.
  let generation = 0;

  const publish = (next: GroupDirectorySnapshot) => {
    snapshot = next;
    listeners.forEach(listener => listener());
  };

  const storeMembers = (
    groupId: string,
    requested: readonly string[],
    entries: readonly DirectoryMember[],
  ) => {
    const group = new Map(snapshot.members.get(groupId) ?? []);
    for (const memberUid of requested) {
      group.set(memberUid, null);
    }
    for (const entry of entries) {
      group.set(entry.id, entry);
    }
    const members = new Map(snapshot.members);
    members.set(groupId, group);
    publish({ ...snapshot, members });
  };

  const storeMessage = (key: string, message: DirectoryMessage | null) => {
    const messages = new Map(snapshot.messages);
    messages.set(key, message);
    publish({ ...snapshot, messages });
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /**
     * Garante as entradas `memberUids` do grupo: uma leitura por grupo com os
     * que ainda não estão no cache. Falha (ex.: sem rede): nada fica guardado
     * e o próximo pedido tenta de novo.
     */
    requestMembers(groupId: string, memberUids: readonly string[]) {
      const known = snapshot.members.get(groupId);
      const missing = [...new Set(memberUids)].filter(
        memberUid =>
          !known?.has(memberUid) && !inFlight.has(`${groupId}:${memberUid}`),
      );
      if (missing.length === 0) {
        return;
      }
      missing.forEach(memberUid => inFlight.add(`${groupId}:${memberUid}`));
      const startedAt = generation;
      const release = () =>
        missing.forEach(memberUid =>
          inFlight.delete(`${groupId}:${memberUid}`),
        );
      readMembers(groupId, missing).then(entries => {
        release();
        if (startedAt === generation) {
          storeMembers(groupId, missing, entries);
        }
      }, release);
    },
    /** Garante a mensagem `messageId` do grupo, lida uma vez por id (falha: tenta de novo depois). */
    requestMessage(groupId: string, messageId: string) {
      const key = directoryMessageKey(groupId, messageId);
      if (snapshot.messages.has(key) || inFlight.has(key)) {
        return;
      }
      inFlight.add(key);
      const startedAt = generation;
      readMessage(groupId, messageId).then(
        message => {
          inFlight.delete(key);
          if (startedAt === generation) {
            storeMessage(key, message);
          }
        },
        () => inFlight.delete(key),
      );
    },
    /** Fim da sessão: esquece tudo (os dados são de quem estava logado). */
    clear() {
      generation += 1;
      inFlight.clear();
      publish(EMPTY);
    },
  };
}

export type GroupDirectory = ReturnType<typeof createGroupDirectory>;
