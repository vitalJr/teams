import { TimeoutError, withTimeout } from '../src/lib/timeout';

describe('withTimeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('should resolve with the value when the promise finishes in time', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 1000)).resolves.toBe('ok');
  });

  it('should keep the original error when the promise fails in time', async () => {
    const failing = Promise.reject(new Error('falhou'));
    await expect(withTimeout(failing, 1000)).rejects.toThrow('falhou');
  });

  it('should reject with TimeoutError when the promise takes too long', async () => {
    const result = withTimeout(new Promise(() => undefined), 1000);
    jest.advanceTimersByTime(1000);
    await expect(result).rejects.toBeInstanceOf(TimeoutError);
  });

  it('should clear the timer after finishing', async () => {
    await withTimeout(Promise.resolve('ok'), 1000);
    expect(jest.getTimerCount()).toBe(0);
  });
});
