/** Erro de uma operação que passou do tempo limite (ex.: leitura sem conexão). */
export class TimeoutError extends Error {
  constructor() {
    super('A operação passou do tempo limite.');
    this.name = 'TimeoutError';
  }
}

/**
 * Rejeita com `TimeoutError` se a promise não terminar em `ms`.
 * Necessário porque o `get()` do Realtime Database fica esperando a conexão
 * para sempre quando o app está offline.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new TimeoutError()), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
