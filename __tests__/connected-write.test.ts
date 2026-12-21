import { writeIfConnected } from '../src/lib/connected-write';

const TIMEOUT_MS = 10000;

describe('writeIfConnected', () => {
  it('should not write without a connection (S-MSG-3)', async () => {
    const write = jest.fn(async () => undefined);
    const onSettled = jest.fn();

    const result = await writeIfConnected({
      isConnected: false,
      write,
      timeoutMs: TIMEOUT_MS,
      onSettled,
    });

    expect(result).toBe('offline');
    expect(write).not.toHaveBeenCalled();
    expect(onSettled).not.toHaveBeenCalled();
  });

  it('should report a confirmed write', async () => {
    const onSettled = jest.fn();

    const result = await writeIfConnected({
      isConnected: true,
      write: async () => undefined,
      timeoutMs: TIMEOUT_MS,
      onSettled,
    });

    expect(result).toBe('saved');
    expect(onSettled).toHaveBeenCalledWith(true);
  });

  it('should report a denied write', async () => {
    const onSettled = jest.fn();

    const result = await writeIfConnected({
      isConnected: true,
      write: async () => {
        throw new Error('PERMISSION_DENIED');
      },
      timeoutMs: TIMEOUT_MS,
      onSettled,
    });

    expect(result).toBe('failed');
    expect(onSettled).toHaveBeenCalledWith(false);
  });

  describe('when the server takes longer than the limit', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const slowWrite = () => {
      const control: {
        finish: () => void;
        fail: (error: Error) => void;
      } = { finish: () => undefined, fail: () => undefined };
      const write = () =>
        new Promise<void>((resolve, reject) => {
          control.finish = resolve;
          control.fail = reject;
        });
      return { control, write };
    };

    it('should time out and settle only when the write really ends', async () => {
      const { control, write } = slowWrite();
      const onSettled = jest.fn();
      const writing = writeIfConnected({
        isConnected: true,
        write,
        timeoutMs: TIMEOUT_MS,
        onSettled,
      });

      await jest.advanceTimersByTimeAsync(TIMEOUT_MS);
      expect(await writing).toBe('timeout');
      expect(onSettled).not.toHaveBeenCalled();

      control.finish();
      await jest.advanceTimersByTimeAsync(0);
      expect(onSettled).toHaveBeenCalledWith(true);
    });

    it('should report a late denial', async () => {
      const { control, write } = slowWrite();
      const onSettled = jest.fn();
      const writing = writeIfConnected({
        isConnected: true,
        write,
        timeoutMs: TIMEOUT_MS,
        onSettled,
      });
      await jest.advanceTimersByTimeAsync(TIMEOUT_MS);
      await writing;

      control.fail(new Error('PERMISSION_DENIED'));
      await jest.advanceTimersByTimeAsync(0);

      expect(onSettled).toHaveBeenCalledWith(false);
    });
  });
});
