import { createDeferredAction } from '../src/lib/deferred-action';

describe('createDeferredAction', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('should run the action when run is called first, and only once', () => {
    const deferred = createDeferredAction();
    const action = jest.fn();
    deferred.schedule(action, 500);

    deferred.run();
    jest.advanceTimersByTime(500);
    deferred.run();

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('should run the action after the fallback time when run never comes', () => {
    const deferred = createDeferredAction();
    const action = jest.fn();
    deferred.schedule(action, 500);

    jest.advanceTimersByTime(499);
    expect(action).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('should not run a cancelled action', () => {
    const deferred = createDeferredAction();
    const action = jest.fn();
    deferred.schedule(action, 500);

    deferred.cancel();
    deferred.run();
    jest.advanceTimersByTime(500);

    expect(action).not.toHaveBeenCalled();
  });

  it('should replace a pending action when a new one is scheduled', () => {
    const deferred = createDeferredAction();
    const firstAction = jest.fn();
    const secondAction = jest.fn();
    deferred.schedule(firstAction, 500);

    deferred.schedule(secondAction, 500);
    jest.advanceTimersByTime(500);

    expect(firstAction).not.toHaveBeenCalled();
    expect(secondAction).toHaveBeenCalledTimes(1);
  });

  it('should do nothing when run is called with nothing scheduled', () => {
    const deferred = createDeferredAction();

    expect(() => deferred.run()).not.toThrow();
  });
});
