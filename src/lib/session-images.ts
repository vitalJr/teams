/**
 * Imagens completas desta sessão (BR-ATT-010): só na memória, por chave
 * `chatId/messageId`, nunca no disco. Uma leitura em andamento por chave (dois
 * toques não baixam duas vezes). `clear` (sair da conta) descarta tudo,
 * inclusive o resultado de leituras que ainda não terminaram.
 */

export type SessionImage =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; uri: string };

export type SessionImages = {
  get: (key: string) => SessionImage | undefined;
  /**
   * Lê a imagem com `read` se ela ainda não está na memória nem sendo lida.
   * Resolve `true` quando a imagem ficou disponível; nunca rejeita (a falha vira
   * o estado `error`).
   */
  load: (key: string, read: () => Promise<string>) => Promise<boolean>;
  /** Guarda uma imagem que já está no aparelho (a que eu enviei, FR-ATT-002). */
  put: (key: string, uri: string) => void;
  /** Marca a imagem como não carregada (sem conexão ou ilegível) e a esquece. */
  fail: (key: string) => void;
  clear: () => void;
  subscribe: (listener: () => void) => () => void;
};

/** Chave de uma imagem: a conversa e a mensagem (write-sets A19). */
export const sessionImageKey = (chatId: string, messageId: string) =>
  `${chatId}/${messageId}`;

export function createSessionImages(): SessionImages {
  const entries = new Map<string, SessionImage>();
  const inFlight = new Map<string, Promise<boolean>>();
  const listeners = new Set<() => void>();
  // Muda a cada `clear`: leituras de antes não gravam nada depois.
  let session = 0;

  const set = (key: string, entry: SessionImage) => {
    entries.set(key, entry);
    listeners.forEach(listener => listener());
  };

  const readInto = async (
    key: string,
    read: () => Promise<string>,
    startedIn: number,
  ): Promise<boolean> => {
    let uri: string;
    try {
      uri = await read();
    } catch {
      // O motivo não muda o que a tela mostra (FR-ATT-002): quem lê registra
      // os erros inesperados antes de rejeitar.
      if (startedIn === session) {
        set(key, { status: 'error' });
      }
      return false;
    }
    if (startedIn !== session) {
      return false;
    }
    set(key, { status: 'loaded', uri });
    return true;
  };

  return {
    get: key => entries.get(key),
    load: (key, read) => {
      if (entries.get(key)?.status === 'loaded') {
        return Promise.resolve(true);
      }
      const pending = inFlight.get(key);
      if (pending !== undefined) {
        return pending;
      }
      set(key, { status: 'loading' });
      const startedIn = session;
      // `await` sempre cede a vez: o `finally` roda depois da atribuição.
      let loading: Promise<boolean> | undefined;
      loading = (async () => {
        try {
          return await readInto(key, read, startedIn);
        } finally {
          if (loading !== undefined && inFlight.get(key) === loading) {
            inFlight.delete(key);
          }
        }
      })();
      inFlight.set(key, loading);
      return loading;
    },
    put: (key, uri) => set(key, { status: 'loaded', uri }),
    fail: key => set(key, { status: 'error' }),
    clear: () => {
      session += 1;
      inFlight.clear();
      if (entries.size > 0) {
        entries.clear();
        listeners.forEach(listener => listener());
      }
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
