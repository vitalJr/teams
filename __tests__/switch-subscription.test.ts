import { switchSubscription } from '../src/lib/switch-subscription';

type Listener<T> = {
  onData: (value: T) => void;
  onError: (error: Error) => void;
  stop: jest.Mock;
};

/** Uma assinatura falsa que guarda os listeners de cada chamada. */
function fakeSubscription<T>() {
  const calls: Listener<T>[] = [];
  const subscribe = (
    onData: (value: T) => void,
    onError: (error: Error) => void,
  ) => {
    const stop = jest.fn();
    calls.push({ onData, onError, stop });
    return stop;
  };
  return { calls, subscribe };
}

function firstCall<T>(calls: readonly Listener<T>[]): Listener<T> {
  const call = calls[0];
  if (call === undefined) {
    throw new Error('Nenhuma assinatura feita.');
  }
  return call;
}

describe('switchSubscription', () => {
  const setup = () => {
    const source = fakeSubscription<number | undefined>();
    const dependents = new Map<
      number | undefined,
      ReturnType<typeof fakeSubscription<string[]>>
    >();
    const subscribeFor = (clearedAt: number | undefined) => {
      const dependent = fakeSubscription<string[]>();
      dependents.set(clearedAt, dependent);
      return dependent.subscribe;
    };
    const onData = jest.fn();
    const onError = jest.fn();
    const stop = switchSubscription(
      source.subscribe,
      subscribeFor,
      onData,
      onError,
    );
    const dependentFor = (clearedAt: number | undefined) => {
      const dependent = dependents.get(clearedAt);
      if (dependent === undefined) {
        throw new Error('Sem assinatura para este clearedAt.');
      }
      return dependent;
    };
    return { source, dependents, dependentFor, onData, onError, stop };
  };

  it('should not deliver before the source and the dependent arrive', () => {
    const { source, onData } = setup();

    firstCall(source.calls).onData(undefined);

    expect(onData).not.toHaveBeenCalled();
  });

  it('should deliver the source value with the dependent data', () => {
    const { source, dependentFor, onData } = setup();

    firstCall(source.calls).onData(undefined);
    firstCall(dependentFor(undefined).calls).onData(['m1']);

    expect(onData).toHaveBeenCalledWith(undefined, ['m1']);
  });

  it('should rebuild the dependent when the source changes', () => {
    const { source, dependentFor, onData } = setup();
    firstCall(source.calls).onData(undefined);
    firstCall(dependentFor(undefined).calls).onData(['m1']);

    firstCall(source.calls).onData(100);
    firstCall(dependentFor(100).calls).onData([]);

    expect(firstCall(dependentFor(undefined).calls).stop).toHaveBeenCalled();
    expect(onData).toHaveBeenLastCalledWith(100, []);
  });

  it('should ignore data from a dependent that was replaced', () => {
    const { source, dependentFor, onData } = setup();
    firstCall(source.calls).onData(undefined);
    firstCall(source.calls).onData(100);

    firstCall(dependentFor(undefined).calls).onData(['old']);

    expect(onData).not.toHaveBeenCalled();
  });

  it('should stop everything and report once on the first error', () => {
    const { source, dependents, dependentFor, onData, onError } = setup();
    firstCall(source.calls).onData(undefined);
    const error = new Error('PERMISSION_DENIED');

    firstCall(dependentFor(undefined).calls).onError(error);
    firstCall(source.calls).onError(error);
    firstCall(source.calls).onData(100);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(firstCall(source.calls).stop).toHaveBeenCalled();
    expect(firstCall(dependentFor(undefined).calls).stop).toHaveBeenCalled();
    expect(dependents.has(100)).toBe(false);
    expect(onData).not.toHaveBeenCalled();
  });

  it('should stop the source and the dependent when unsubscribed', () => {
    const { source, dependentFor, stop } = setup();
    firstCall(source.calls).onData(undefined);

    stop();

    expect(firstCall(source.calls).stop).toHaveBeenCalled();
    expect(firstCall(dependentFor(undefined).calls).stop).toHaveBeenCalled();
  });
});
