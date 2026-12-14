/**
 * Uma ação adiada que roda no máximo uma vez: quando `run` é chamado (ex.: o
 * Modal sumiu) ou quando o tempo de reserva passa, o que vier primeiro.
 * `schedule` de novo ou `cancel` descartam a anterior sem rodá-la.
 */
export type DeferredAction = {
  schedule: (action: () => void, fallbackMs: number) => void;
  run: () => void;
  cancel: () => void;
};

export function createDeferredAction(): DeferredAction {
  let pending: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
    pending = null;
  };

  const run = () => {
    const action = pending;
    cancel();
    action?.();
  };

  return {
    schedule: (action, fallbackMs) => {
      cancel();
      pending = action;
      timer = setTimeout(run, fallbackMs);
    },
    run,
    cancel,
  };
}
