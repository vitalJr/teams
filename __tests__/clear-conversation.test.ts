import {
  afterClearedAt,
  buildClearConversationUpdate,
  CLEAR_CONVERSATION_CONFIRM,
  CLEAR_CONVERSATION_TIMEOUT_MS,
  clearConversationIfConnected,
  isCleared,
  withoutCleared,
} from '../src/lib/clear-conversation';

describe('buildClearConversationUpdate (W19)', () => {
  it('should always send clearedAt, unreadCount = 0 and archivedAt = null', () => {
    expect(buildClearConversationUpdate('me', 'ana_me', 'TS')).toEqual({
      'conversations/me/ana_me/clearedAt': 'TS',
      'conversations/me/ana_me/unreadCount': 0,
      'conversations/me/ana_me/archivedAt': null,
    });
  });

  it('should keep a pinned conversation pinned when it is not archived (Q-PIN-4 = A)', () => {
    expect(buildClearConversationUpdate('me', 'ana_me', 'TS')).not.toHaveProperty(
      ['conversations/me/ana_me/pinnedAt'],
    );
  });

  it('should also remove pinnedAt when it unarchives an archived conversation (BR-PIN-006)', () => {
    expect(buildClearConversationUpdate('me', 'G1', 'TS', true)).toEqual({
      'conversations/me/G1/clearedAt': 'TS',
      'conversations/me/G1/unreadCount': 0,
      'conversations/me/G1/archivedAt': null,
      'conversations/me/G1/pinnedAt': null,
      'conversations/me/G1/lastMentionAt': null,
      'conversations/me/G1/lastMentionBy': null,
    });
  });

  it('should not touch the mention mark in a 1:1 (mentions are only in groups)', () => {
    expect(buildClearConversationUpdate('me', 'ana_me', 'TS')).not.toHaveProperty(
      ['conversations/me/ana_me/lastMentionAt'],
    );
  });

  it('should keep the conversation muted (BR-MUT-005, Q-MUT-5 = A)', () => {
    expect(buildClearConversationUpdate('me', 'ana_me', 'TS')).not.toHaveProperty(
      ['conversations/me/ana_me/mutedAt'],
    );
  });
});

describe('isCleared', () => {
  it('should hide a conversation cleared after its last message', () => {
    expect(isCleared({ updatedAt: 10, clearedAt: 20 })).toBe(true);
  });

  it('should hide a conversation cleared at the same time as its last message', () => {
    expect(isCleared({ updatedAt: 20, clearedAt: 20 })).toBe(true);
  });

  it('should show the conversation again when a new message arrives', () => {
    expect(isCleared({ updatedAt: 30, clearedAt: 20 })).toBe(false);
  });

  it('should show a conversation that was never cleared', () => {
    expect(isCleared({ updatedAt: 30 })).toBe(false);
  });
});

describe('withoutCleared', () => {
  it('should keep the order and drop only the cleared conversations', () => {
    const conversations = [
      { id: 'new', updatedAt: 50, clearedAt: 20 },
      { id: 'cleared', updatedAt: 40, clearedAt: 45 },
      { id: 'never', updatedAt: 30 },
    ];

    expect(
      withoutCleared(conversations).map(conversation => conversation.id),
    ).toEqual(['new', 'never']);
  });
});

describe('afterClearedAt', () => {
  const messages = [
    { id: 'before', createdAt: 9 },
    { id: 'same', createdAt: 10 },
    { id: 'after', createdAt: 11 },
  ];

  it('should keep only messages created after clearedAt (BR-MSG-005)', () => {
    expect(afterClearedAt(messages, 10).map(message => message.id)).toEqual([
      'after',
    ]);
  });

  it('should keep everything when the conversation was never cleared', () => {
    expect(afterClearedAt(messages, undefined)).toBe(messages);
  });
});

describe('CLEAR_CONVERSATION_CONFIRM', () => {
  it('should use the copy from the design (screens.md §24.6)', () => {
    expect(CLEAR_CONVERSATION_CONFIRM).toEqual({
      title: 'Apagar conversa?',
      message: 'As mensagens serão apagadas só para você.',
      confirmLabel: 'Apagar',
    });
  });
});

describe('clearConversationIfConnected', () => {
  const run = (
    isConnected: boolean,
    clear: () => Promise<void> = async () => undefined,
  ) => {
    const onStarted = jest.fn();
    const onLateFailure = jest.fn();
    const result = clearConversationIfConnected({
      isConnected,
      clear,
      onStarted,
      onLateFailure,
    });
    return { result, onStarted, onLateFailure };
  };

  afterEach(() => jest.useRealTimers());

  it('should not write nor start when offline on tap (S-MSG-3)', async () => {
    const clear = jest.fn(async () => undefined);
    const { result, onStarted } = run(false, clear);

    await expect(result).resolves.toBe('offline');
    expect(clear).not.toHaveBeenCalled();
    expect(onStarted).not.toHaveBeenCalled();
  });

  it('should start and report a confirmed write', async () => {
    const { result, onStarted } = run(true);

    await expect(result).resolves.toBe('saved');
    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it('should report a write denied by the server', async () => {
    const { result, onLateFailure } = run(true, async () => {
      throw new Error('PERMISSION_DENIED');
    });

    await expect(result).resolves.toBe('failed');
    expect(onLateFailure).not.toHaveBeenCalled();
  });

  it('should report a timeout when the connection drops mid-write (L-MSG-1)', async () => {
    jest.useFakeTimers();
    const { result, onStarted } = run(true, () => new Promise(() => {}));

    jest.advanceTimersByTime(CLEAR_CONVERSATION_TIMEOUT_MS);

    await expect(result).resolves.toBe('timeout');
    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it('should warn when the queued write is denied after the timeout', async () => {
    jest.useFakeTimers();
    let deny: (error: Error) => void = () => undefined;
    const { result, onLateFailure } = run(
      true,
      () =>
        new Promise((_resolve, reject) => {
          deny = reject;
        }),
    );
    jest.advanceTimersByTime(CLEAR_CONVERSATION_TIMEOUT_MS);
    await result;

    deny(new Error('PERMISSION_DENIED'));
    await Promise.resolve();

    expect(onLateFailure).toHaveBeenCalledTimes(1);
  });

  it('should not warn when the queued write is applied after the timeout', async () => {
    jest.useFakeTimers();
    let apply: () => void = () => undefined;
    const { result, onLateFailure } = run(
      true,
      () =>
        new Promise(resolve => {
          apply = resolve;
        }),
    );
    jest.advanceTimersByTime(CLEAR_CONVERSATION_TIMEOUT_MS);
    await result;

    apply();
    await Promise.resolve();

    expect(onLateFailure).not.toHaveBeenCalled();
  });
});
