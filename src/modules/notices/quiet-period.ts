/**
 * Tempo, depois de voltar ao primeiro plano ou de a conexão voltar, em que o
 * que chega é tratado como atrasado: o SDK entrega o que ficou acumulado logo
 * depois de reconectar (FR-PSH-003, BR-PSH-006).
 */
export const RESUME_QUIET_MS = 3000;

/**
 * Diz se os eventos de agora devem ficar só nos contadores: app em segundo
 * plano, sem conexão ou logo depois da volta de um dos dois.
 */
export function createQuietPeriod(
  quietMs: number = RESUME_QUIET_MS,
  now: () => number = Date.now,
) {
  let isActive = true;
  let isConnected = true;
  let quietUntil = 0;

  const update = (nextActive: boolean, nextConnected: boolean) => {
    const wasLive = isActive && isConnected;
    isActive = nextActive;
    isConnected = nextConnected;
    if (!wasLive && isActive && isConnected) {
      quietUntil = now() + quietMs;
    }
  };

  return {
    setActive: (nextActive: boolean) => update(nextActive, isConnected),
    setConnected: (nextConnected: boolean) => update(isActive, nextConnected),
    isQuiet: () => !isActive || !isConnected || now() < quietUntil,
  };
}

export type QuietPeriod = ReturnType<typeof createQuietPeriod>;
