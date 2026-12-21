/**
 * Temporizador que pode pausar e voltar a contar o que faltava (aviso dentro
 * do app: o tempo para enquanto o dedo está no cartão, D35).
 */
export function createPausableTimer(onExpire: () => void) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let remainingMs = 0;
  let startedAt = 0;
  let isPaused = false;

  const stop = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const run = () => {
    startedAt = Date.now();
    timer = setTimeout(() => {
      timer = null;
      onExpire();
    }, remainingMs);
  };

  return {
    /** Começa (ou recomeça do zero) a contar `durationMs`. */
    start(durationMs: number) {
      stop();
      remainingMs = durationMs;
      isPaused = false;
      run();
    },
    pause() {
      if (timer === null || isPaused) {
        return;
      }
      stop();
      remainingMs -= Date.now() - startedAt;
      isPaused = true;
    },
    resume() {
      if (!isPaused) {
        return;
      }
      isPaused = false;
      run();
    },
    clear() {
      stop();
      isPaused = false;
    },
  };
}
