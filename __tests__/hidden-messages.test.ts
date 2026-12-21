import {
  buildHideMessageUpdate,
  hiddenAwareChatState,
  isLastMessageHidden,
  withoutHiddenMessages,
} from '../src/lib/hidden-messages';
import {
  HIDE_MESSAGE_TIMEOUT_MS,
  hideMessageIfConnected,
} from '../src/modules/chat/hide-message';

describe('withoutHiddenMessages', () => {
  const messages = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }];

  it('should remove the messages I deleted for me, keeping the order', () => {
    expect(withoutHiddenMessages(messages, new Set(['m2']))).toEqual([
      { id: 'm1' },
      { id: 'm3' },
    ]);
  });

  it('should return the same list when nothing is hidden', () => {
    expect(withoutHiddenMessages(messages, new Set())).toBe(messages);
  });
});

describe('isLastMessageHidden', () => {
  it('should be hidden when the mark is the last message', () => {
    expect(
      isLastMessageHidden({ lastMessageId: 'm2', hiddenLastMessageId: 'm2' }),
    ).toBe(true);
  });

  it('should show the preview again when a newer message arrives', () => {
    expect(
      isLastMessageHidden({ lastMessageId: 'm3', hiddenLastMessageId: 'm2' }),
    ).toBe(false);
  });

  it('should show the preview without a mark', () => {
    expect(isLastMessageHidden({ lastMessageId: 'm3' })).toBe(false);
  });
});

describe('buildHideMessageUpdate (W16)', () => {
  it('should hide the message and mark the summary when it is the last one', () => {
    expect(
      buildHideMessageUpdate({
        uid: 'me',
        chatId: 'ana_me',
        messageId: 'm2',
        summaryLastMessageId: 'm2',
      }),
    ).toEqual({
      'hiddenMessages/me/ana_me/m2': true,
      'conversations/me/ana_me/hiddenLastMessageId': 'm2',
    });
  });

  it('should only hide the message when it is not the last one', () => {
    expect(
      buildHideMessageUpdate({
        uid: 'me',
        chatId: 'ana_me',
        messageId: 'm1',
        summaryLastMessageId: 'm2',
      }),
    ).toEqual({ 'hiddenMessages/me/ana_me/m1': true });
  });

  it('should not mark a summary that does not exist', () => {
    expect(
      buildHideMessageUpdate({
        uid: 'me',
        chatId: 'ana_me',
        messageId: 'm1',
        summaryLastMessageId: null,
      }),
    ).toEqual({ 'hiddenMessages/me/ana_me/m1': true });
  });
});

describe('hideMessageIfConnected', () => {
  it('should not write anything without a connection (S-MSG-3)', async () => {
    const hide = jest.fn(async () => undefined);

    expect(
      await hideMessageIfConnected({
        isConnected: false,
        hide,
        onLateFailure: jest.fn(),
      }),
    ).toBe('offline');
    expect(hide).not.toHaveBeenCalled();
  });

  it('should hide the message when connected', async () => {
    const hide = jest.fn(async () => undefined);

    expect(
      await hideMessageIfConnected({
        isConnected: true,
        hide,
        onLateFailure: jest.fn(),
      }),
    ).toBe('hidden');
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it('should report a failure when the write is denied', async () => {
    expect(
      await hideMessageIfConnected({
        isConnected: true,
        hide: async () => {
          throw new Error('PERMISSION_DENIED');
        },
        onLateFailure: jest.fn(),
      }),
    ).toBe('failed');
  });

  describe('when the connection drops after the check', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('should give up waiting after the limit', async () => {
      const hiding = hideMessageIfConnected({
        isConnected: true,
        hide: () => new Promise<void>(() => undefined),
        onLateFailure: jest.fn(),
      });

      await jest.advanceTimersByTimeAsync(HIDE_MESSAGE_TIMEOUT_MS);

      expect(await hiding).toBe('timeout');
    });

    it('should warn when the queued write is denied later', async () => {
      let rejectWrite: (error: Error) => void = () => undefined;
      const onLateFailure = jest.fn();
      const hiding = hideMessageIfConnected({
        isConnected: true,
        hide: () =>
          new Promise<void>((_resolve, reject) => {
            rejectWrite = reject;
          }),
        onLateFailure,
      });
      await jest.advanceTimersByTimeAsync(HIDE_MESSAGE_TIMEOUT_MS);
      await hiding;

      rejectWrite(new Error('PERMISSION_DENIED'));
      await jest.advanceTimersByTimeAsync(0);

      expect(onLateFailure).toHaveBeenCalledTimes(1);
    });

    it('should not warn when the queued write succeeds later', async () => {
      let finishWrite: () => void = () => undefined;
      const onLateFailure = jest.fn();
      const hiding = hideMessageIfConnected({
        isConnected: true,
        hide: () =>
          new Promise<void>(resolve => {
            finishWrite = resolve;
          }),
        onLateFailure,
      });
      await jest.advanceTimersByTimeAsync(HIDE_MESSAGE_TIMEOUT_MS);
      await hiding;

      finishWrite();
      await jest.advanceTimersByTimeAsync(0);

      expect(onLateFailure).not.toHaveBeenCalled();
    });
  });
});

describe('hiddenAwareChatState', () => {
  it('should be a new chat when nothing was loaded', () => {
    expect(
      hiddenAwareChatState({ visibleCount: 0, loadedCount: 0, edge: 'start' }),
    ).toEqual({ isEmpty: true, needsOlder: false });
  });

  it('should load older messages when the whole latest page is hidden', () => {
    expect(
      hiddenAwareChatState({ visibleCount: 0, loadedCount: 50, edge: 'more' }),
    ).toEqual({ isEmpty: false, needsOlder: true });
  });

  it('should keep the list (with the history edge) while older ones load or fail', () => {
    expect(
      hiddenAwareChatState({
        visibleCount: 0,
        loadedCount: 50,
        edge: 'loading',
      }),
    ).toEqual({ isEmpty: false, needsOlder: false });
    expect(
      hiddenAwareChatState({ visibleCount: 0, loadedCount: 50, edge: 'error' }),
    ).toEqual({ isEmpty: false, needsOlder: false });
  });

  it('should be a new chat when everything is hidden and there is nothing older', () => {
    expect(
      hiddenAwareChatState({ visibleCount: 0, loadedCount: 3, edge: 'start' }),
    ).toEqual({ isEmpty: true, needsOlder: false });
  });

  it('should show the list when some messages are visible', () => {
    expect(
      hiddenAwareChatState({ visibleCount: 2, loadedCount: 50, edge: 'more' }),
    ).toEqual({ isEmpty: false, needsOlder: false });
  });
});
