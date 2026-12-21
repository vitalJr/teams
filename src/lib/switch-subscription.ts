// Uma assinatura que depende do valor de outra, sem depender do Firebase.

type Unsubscribe = () => void;
type Subscribe<T> = (
  onData: (data: T) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

/**
 * Escuta `subscribeSource` e, a cada valor dele, troca a assinatura feita por
 * `subscribeFor(valor)` (ex.: refazer a consulta quando `clearedAt` muda).
 * Entrega o valor da fonte junto com o da assinatura de agora, nunca o de uma
 * anterior. No primeiro erro, cancela tudo, avisa uma vez e não entrega mais.
 */
export function switchSubscription<Source, Data>(
  subscribeSource: Subscribe<Source>,
  subscribeFor: (source: Source) => Subscribe<Data>,
  onData: (source: Source, data: Data) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  let stopCurrent: Unsubscribe | undefined;
  let stopSource: Unsubscribe | undefined;
  let hasFailed = false;

  const stopAll = () => {
    stopCurrent?.();
    stopCurrent = undefined;
    stopSource?.();
  };
  const fail = (error: Error) => {
    if (hasFailed) {
      return;
    }
    hasFailed = true;
    stopAll();
    onError(error);
  };

  stopSource = subscribeSource(source => {
    if (hasFailed) {
      return;
    }
    stopCurrent?.();
    let isCurrent = true;
    const stopThis = subscribeFor(source)(data => {
      if (isCurrent && !hasFailed) {
        onData(source, data);
      }
    }, fail);
    stopCurrent = () => {
      isCurrent = false;
      stopThis();
    };
    // Um erro síncrono chega antes de `stopCurrent` existir.
    if (hasFailed) {
      stopCurrent();
    }
  }, fail);
  // Um erro síncrono da fonte chega antes de `stopSource` existir.
  if (hasFailed) {
    stopAll();
  }
  return stopAll;
}
