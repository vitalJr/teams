import { combineSubscriptions } from '../src/lib/combine-subscriptions';

/** Assinatura falsa que guarda os callbacks para o teste disparar. */
function fakeSubscription<T>() {
  const fake = {
    onData: (_data: T) => {},
    onError: (_error: Error) => {},
    stop: jest.fn(),
    subscribe: (onData: (data: T) => void, onError: (error: Error) => void) => {
      fake.onData = onData;
      fake.onError = onError;
      return fake.stop;
    },
  };
  return fake;
}

function setup() {
  const a = fakeSubscription<string>();
  const b = fakeSubscription<number>();
  const onData = jest.fn();
  const onError = jest.fn();
  const stop = combineSubscriptions(a.subscribe, b.subscribe, onData, onError);
  return { a, b, onData, onError, stop };
}

describe('combineSubscriptions', () => {
  it('should wait until both values arrive', () => {
    const { a, b, onData } = setup();

    a.onData('x');
    expect(onData).not.toHaveBeenCalled();

    b.onData(1);
    expect(onData).toHaveBeenCalledWith('x', 1);
  });

  it('should deliver the latest pair on every update', () => {
    const { a, b, onData } = setup();
    a.onData('x');
    b.onData(1);

    a.onData('y');

    expect(onData).toHaveBeenLastCalledWith('y', 1);
  });

  it('should stop both subscriptions and report the first error once', () => {
    const { a, b, onError } = setup();
    const error = new Error('denied');

    a.onError(error);
    b.onError(new Error('second'));

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(error);
    expect(a.stop).toHaveBeenCalled();
    expect(b.stop).toHaveBeenCalled();
  });

  it('should not deliver data after an error', () => {
    const { a, b, onData } = setup();
    a.onData('x');

    b.onError(new Error('denied'));
    a.onData('y');
    b.onData(1);

    expect(onData).not.toHaveBeenCalled();
  });

  it('should stop both subscriptions when cancelled', () => {
    const { a, b, stop } = setup();

    stop();

    expect(a.stop).toHaveBeenCalled();
    expect(b.stop).toHaveBeenCalled();
  });

  it('should stop the second subscription when the first fails synchronously', () => {
    const b = fakeSubscription<number>();
    const stopA = jest.fn();
    const onError = jest.fn();

    combineSubscriptions<string, number>(
      (_onData, fail) => {
        fail(new Error('denied'));
        return stopA;
      },
      b.subscribe,
      jest.fn(),
      onError,
    );

    expect(onError).toHaveBeenCalledTimes(1);
    expect(stopA).toHaveBeenCalled();
    expect(b.stop).toHaveBeenCalled();
  });
});
