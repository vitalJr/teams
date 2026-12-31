import {
  EDIT_MESSAGE_TIMEOUT_MS,
  saveEditIfConnected,
  writeMessageEdit,
} from '../src/modules/chat/edit-message';

const mockUpdate = jest.fn(
  async (_path: string, _value: Record<string, unknown>): Promise<void> =>
    undefined,
);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  update: (path: string, value: Record<string, unknown>) =>
    mockUpdate(path, value),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const permissionDenied = () =>
  Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' });

const INPUT = {
  uid: 'me',
  chatId: 'ana_me',
  messageId: 'm1',
  text: 'olá',
  isLast: true,
  recipients: ['ana'],
};

const writtenKeys = (callIndex: number) =>
  Object.keys(mockUpdate.mock.calls[callIndex]?.[1] ?? {});

beforeEach(() => mockUpdate.mockClear());

describe('writeMessageEdit', () => {
  it('should write the message and every preview in a single update at the root', async () => {
    await writeMessageEdit(INPUT);

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith('', {
      'messages/ana_me/m1/text': 'olá',
      'messages/ana_me/m1/editedAt': 'TS',
      'conversations/me/ana_me/lastMessage': 'olá',
      'conversations/ana/ana_me/lastMessage': 'olá',
    });
  });

  it('should send the recomputed mentions with the group edit, also on the retry', async () => {
    mockUpdate.mockRejectedValueOnce(permissionDenied());

    await writeMessageEdit({ ...INPUT, chatId: 'G1', text: '@Ana', mentions: { ana: 'Ana' } });

    expect(mockUpdate.mock.calls[0]?.[1]['messages/G1/m1/mentions']).toEqual({ ana: 'Ana' });
    expect(mockUpdate.mock.calls[1]?.[1]['messages/G1/m1/mentions']).toEqual({ ana: 'Ana' });
  });

  it('should not touch the previews when the message is not the last', async () => {
    await writeMessageEdit({ ...INPUT, isLast: false });

    expect(writtenKeys(0)).toEqual([
      'messages/ana_me/m1/text',
      'messages/ana_me/m1/editedAt',
    ]);
  });

  it('should retry once with only my preview when the rules deny the whole update (race)', async () => {
    mockUpdate.mockRejectedValueOnce(permissionDenied());

    await writeMessageEdit(INPUT);

    expect(mockUpdate).toHaveBeenCalledTimes(2);
    expect(writtenKeys(1)).toEqual([
      'messages/ana_me/m1/text',
      'messages/ana_me/m1/editedAt',
      'conversations/me/ana_me/lastMessage',
    ]);
  });

  it('should fail when the retry is also denied', async () => {
    mockUpdate
      .mockRejectedValueOnce(permissionDenied())
      .mockRejectedValueOnce(permissionDenied());

    await expect(writeMessageEdit(INPUT)).rejects.toThrow('permission_denied');
    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it('should not retry an error other than permission denied', async () => {
    mockUpdate.mockRejectedValueOnce(new Error('network'));

    await expect(writeMessageEdit(INPUT)).rejects.toThrow('network');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('should not retry a denied edit of an older message', async () => {
    mockUpdate.mockRejectedValueOnce(permissionDenied());

    await expect(
      writeMessageEdit({ ...INPUT, isLast: false }),
    ).rejects.toThrow();
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });
});

describe('saveEditIfConnected', () => {
  it('should not write without connection at the tap', async () => {
    const save = jest.fn(async () => undefined);

    const result = await saveEditIfConnected({
      isConnected: false,
      save,
      onLateFailure: jest.fn(),
    });

    expect(result).toBe('offline');
    expect(save).not.toHaveBeenCalled();
  });

  it('should report saved when the server confirms', async () => {
    const result = await saveEditIfConnected({
      isConnected: true,
      save: async () => undefined,
      onLateFailure: jest.fn(),
    });

    expect(result).toBe('saved');
  });

  it('should report failed when the server refuses in time', async () => {
    const onLateFailure = jest.fn();

    const result = await saveEditIfConnected({
      isConnected: true,
      save: async () => {
        throw permissionDenied();
      },
      onLateFailure,
    });

    expect(result).toBe('failed');
    expect(onLateFailure).not.toHaveBeenCalled();
  });

  describe('when the connection drops after the tap', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('should report timeout after 10 s and call onLateFailure when the server refuses later', async () => {
      let refuse: (error: Error) => void = () => undefined;
      const onLateFailure = jest.fn();
      const saving = saveEditIfConnected({
        isConnected: true,
        save: () =>
          new Promise<void>((_resolve, reject) => {
            refuse = reject;
          }),
        onLateFailure,
      });

      jest.advanceTimersByTime(EDIT_MESSAGE_TIMEOUT_MS);
      expect(await saving).toBe('timeout');
      refuse(permissionDenied());
      await Promise.resolve();

      expect(onLateFailure).toHaveBeenCalledTimes(1);
    });

    it('should not warn when the late write is accepted', async () => {
      let accept: () => void = () => undefined;
      const onLateFailure = jest.fn();
      const saving = saveEditIfConnected({
        isConnected: true,
        save: () =>
          new Promise<void>(resolve => {
            accept = resolve;
          }),
        onLateFailure,
      });

      jest.advanceTimersByTime(EDIT_MESSAGE_TIMEOUT_MS);
      await saving;
      accept();
      await Promise.resolve();

      expect(onLateFailure).not.toHaveBeenCalled();
    });
  });
});
