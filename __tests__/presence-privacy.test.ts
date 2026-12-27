import {
  changePrivacySetting,
  PRIVACY_SAVE_TIMEOUT_MS,
} from '../src/modules/presence/presence-privacy';

const CURRENT = { showPresence: true, showReadReceipts: false, updatedAt: 1 };

describe('changePrivacySetting', () => {
  it('should not save anything without a connection', async () => {
    const save = jest.fn(async () => undefined);
    const onSettled = jest.fn();

    const result = await changePrivacySetting({
      isConnected: false,
      current: CURRENT,
      change: { showPresence: false },
      save,
      onSettled,
    });

    expect(result).toBe('offline');
    expect(save).not.toHaveBeenCalled();
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it('should save the new value keeping the current read receipts setting', async () => {
    const save = jest.fn(async () => undefined);
    const onSettled = jest.fn();

    const result = await changePrivacySetting({
      isConnected: true,
      current: CURRENT,
      change: { showPresence: false },
      save,
      onSettled,
    });

    expect(result).toBe('saved');
    expect(save).toHaveBeenCalledWith({
      showPresence: false,
      showReadReceipts: false,
    });
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it('should save "Confirmações de leitura" keeping the current presence setting (STEP-PRS-03)', async () => {
    const save = jest.fn(async () => undefined);

    await changePrivacySetting({
      isConnected: true,
      current: CURRENT,
      change: { showReadReceipts: true },
      save,
      onSettled: jest.fn(),
    });

    expect(save).toHaveBeenCalledWith({
      showPresence: true,
      showReadReceipts: true,
    });
  });

  it('should report a failure when the save is denied', async () => {
    const onSettled = jest.fn();

    const result = await changePrivacySetting({
      isConnected: true,
      current: CURRENT,
      change: { showPresence: false },
      save: async () => {
        throw new Error('PERMISSION_DENIED');
      },
      onSettled,
    });

    expect(result).toBe('failed');
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  describe('when the server takes longer than the limit', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('should report a failure but settle only when the write really ends', async () => {
      let finishSave: () => void = () => undefined;
      const onSettled = jest.fn();
      const changing = changePrivacySetting({
        isConnected: true,
        current: CURRENT,
        change: { showPresence: false },
        save: () =>
          new Promise<void>(resolve => {
            finishSave = resolve;
          }),
        onSettled,
      });

      await jest.advanceTimersByTimeAsync(PRIVACY_SAVE_TIMEOUT_MS);

      expect(await changing).toBe('failed');
      expect(onSettled).not.toHaveBeenCalled();

      // O SDK grava depois do limite: a tela passa a mostrar o valor do banco.
      finishSave();
      await jest.advanceTimersByTimeAsync(0);
      expect(onSettled).toHaveBeenCalledTimes(1);
    });
  });
});
