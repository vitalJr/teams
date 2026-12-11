// Junta duas assinaturas em tempo real numa só, sem depender do Firebase.

type Unsubscribe = () => void;
type Subscribe<T> = (
  onData: (data: T) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

/**
 * Entrega os dois valores mais recentes quando ambos já chegaram. No primeiro
 * erro, cancela as duas assinaturas, avisa uma única vez e não entrega mais nada
 * (evita que a que continua viva sobrescreva o estado de erro).
 */
export function combineSubscriptions<A, B>(
  subscribeA: Subscribe<A>,
  subscribeB: Subscribe<B>,
  onData: (a: A, b: B) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  // Valores dentro de um objeto: distingue "não chegou" de um valor `undefined`.
  let latestA: { value: A } | undefined;
  let latestB: { value: B } | undefined;
  let hasFailed = false;
  let stopA: Unsubscribe | undefined;
  let stopB: Unsubscribe | undefined;

  const stopAll = () => {
    stopA?.();
    stopB?.();
  };
  const emit = () => {
    if (!hasFailed && latestA !== undefined && latestB !== undefined) {
      onData(latestA.value, latestB.value);
    }
  };
  const fail = (error: Error) => {
    if (hasFailed) {
      return;
    }
    hasFailed = true;
    stopAll();
    onError(error);
  };

  stopA = subscribeA(value => {
    latestA = { value };
    emit();
  }, fail);
  stopB = subscribeB(value => {
    latestB = { value };
    emit();
  }, fail);
  // Um erro síncrono em A chega antes de stopB existir.
  if (hasFailed) {
    stopAll();
  }
  return stopAll;
}
