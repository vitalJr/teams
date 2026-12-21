import { createPausableTimer } from './pausable-timer';

/** Por que o aviso está saindo: tempo esgotado, toque (abre o destino) ou deslize. */
export type NoticeLeaveReason = 'timeout' | 'tap' | 'swipe';

/** O aviso na tela. `key` muda a cada aviso novo, inclusive na substituição. */
export type ShownNotice<T> = {
  key: number;
  content: T;
  leaving: NoticeLeaveReason | null;
};

/**
 * Um aviso por vez (screens.md §19): um novo substitui o atual e reinicia o
 * tempo, sem empilhar. Ao esgotar o tempo o aviso passa a "saindo"; quem o
 * desenha chama `remove` quando a animação de saída termina.
 */
export function createNoticeSlot<T>() {
  let current: ShownNotice<T> | null = null;
  let lastKey = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(listener => listener());

  const leave = (reason: NoticeLeaveReason) => {
    if (current === null || current.leaving !== null) {
      return;
    }
    timer.clear();
    current = { ...current, leaving: reason };
    emit();
  };
  const timer = createPausableTimer(() => leave('timeout'));

  return {
    show(content: T, durationMs: number) {
      lastKey += 1;
      current = { key: lastKey, content, leaving: null };
      timer.start(durationMs);
      emit();
    },
    leave,
    /** Tira o aviso `key` da tela; ignorado se outro já o substituiu. */
    remove(key: number) {
      if (current?.key !== key) {
        return;
      }
      timer.clear();
      current = null;
      emit();
    },
    pause: () => timer.pause(),
    resume: () => timer.resume(),
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type NoticeSlot<T> = ReturnType<typeof createNoticeSlot<T>>;
