import {
  buildEditMessageUpdate,
  canEditMessage,
  decideEditSave,
  EDIT_WINDOW_MS,
  editedTextToSave,
  editRefusalMessage,
  isWithinEditWindow,
} from '../src/lib/message-edit';

const MINUTE = 60 * 1000;
const NOW = 100 * MINUTE;
const MINE = { type: 'text', senderUid: 'me', createdAt: NOW - MINUTE };
const OPEN_CHAT = { myUid: 'me', serverNow: NOW, isReadOnly: false };

describe('isWithinEditWindow', () => {
  it('should accept a message sent 14 minutes ago', () => {
    expect(isWithinEditWindow(NOW - 14 * MINUTE, NOW)).toBe(true);
  });

  it('should reject a message sent exactly 15 minutes ago', () => {
    expect(isWithinEditWindow(NOW - EDIT_WINDOW_MS, NOW)).toBe(false);
  });

  it('should reject a message sent 16 minutes ago', () => {
    expect(isWithinEditWindow(NOW - 16 * MINUTE, NOW)).toBe(false);
  });
});

describe('canEditMessage', () => {
  it('should allow my sent text message within 15 minutes', () => {
    expect(canEditMessage(MINE, OPEN_CHAT)).toBe(true);
  });

  it('should not allow after 15 minutes', () => {
    expect(
      canEditMessage({ ...MINE, createdAt: NOW - 16 * MINUTE }, OPEN_CHAT),
    ).toBe(false);
  });

  it("should not allow someone else's message", () => {
    expect(canEditMessage({ ...MINE, senderUid: 'ana' }, OPEN_CHAT)).toBe(
      false,
    );
  });

  it('should not allow an image (caption) or a system message', () => {
    expect(canEditMessage({ ...MINE, type: 'image' }, OPEN_CHAT)).toBe(false);
    expect(canEditMessage({ ...MINE, type: 'system' }, OPEN_CHAT)).toBe(false);
  });

  it('should not allow a message still sending or failed', () => {
    expect(
      canEditMessage({ ...MINE, delivery: { status: 'sending' } }, OPEN_CHAT),
    ).toBe(false);
    expect(
      canEditMessage({ ...MINE, delivery: { status: 'failed' } }, OPEN_CHAT),
    ).toBe(false);
  });

  it('should not allow in a read-only conversation', () => {
    expect(canEditMessage(MINE, { ...OPEN_CHAT, isReadOnly: true })).toBe(
      false,
    );
  });
});

describe('editedTextToSave', () => {
  it('should return the new text without surrounding spaces', () => {
    expect(editedTextToSave('  olá  ', 'oi')).toBe('olá');
  });

  it('should return null for an empty or blank text', () => {
    expect(editedTextToSave('', 'oi')).toBeNull();
    expect(editedTextToSave('   ', 'oi')).toBeNull();
  });

  it('should return null when the text equals the original', () => {
    expect(editedTextToSave('oi', 'oi')).toBeNull();
    expect(editedTextToSave(' oi ', 'oi')).toBeNull();
  });
});

describe('decideEditSave', () => {
  const target = {
    messageId: 'm1',
    originalText: 'oi',
    createdAt: NOW - MINUTE,
  };
  const base = { typed: 'olá', target, serverNow: NOW, isConnected: true };

  it('should save the trimmed new text', () => {
    expect(decideEditSave({ ...base, typed: ' olá ' })).toEqual({
      kind: 'save',
      text: 'olá',
    });
  });

  it('should keep editing without writing when the text is unchanged or empty', () => {
    expect(decideEditSave({ ...base, typed: 'oi' })).toEqual({
      kind: 'unchanged',
    });
    expect(decideEditSave({ ...base, typed: '' })).toEqual({
      kind: 'unchanged',
    });
  });

  it('should report expired when the deadline passed while editing', () => {
    expect(
      decideEditSave({ ...base, serverNow: NOW + 15 * MINUTE }),
    ).toEqual({ kind: 'expired' });
  });

  it('should report offline when there is no connection at the tap', () => {
    expect(decideEditSave({ ...base, isConnected: false })).toEqual({
      kind: 'offline',
    });
  });

  it('should check the deadline before the connection', () => {
    expect(
      decideEditSave({
        ...base,
        serverNow: NOW + 15 * MINUTE,
        isConnected: false,
      }),
    ).toEqual({ kind: 'expired' });
  });
});

describe('buildEditMessageUpdate', () => {
  const TS = { '.sv': 'timestamp' };

  it('should rewrite the whole mentions map in a group edit (BR-MEN-008)', () => {
    expect(
      buildEditMessageUpdate({
        chatId: 'G1',
        messageId: 'm1',
        text: '@Ana oi',
        summaryUids: [],
        serverTimestamp: TS,
        mentions: { ana: 'Ana' },
      }),
    ).toEqual({
      'messages/G1/m1/text': '@Ana oi',
      'messages/G1/m1/editedAt': TS,
      'messages/G1/m1/mentions': { ana: 'Ana' },
    });
  });

  it('should remove the mentions when the edit leaves none', () => {
    const changes = buildEditMessageUpdate({
      chatId: 'G1',
      messageId: 'm1',
      text: 'oi',
      summaryUids: [],
      serverTimestamp: TS,
      mentions: null,
    });

    expect(changes['messages/G1/m1/mentions']).toBeNull();
  });

  it('should not touch mentions in a 1:1 edit', () => {
    const changes = buildEditMessageUpdate({
      chatId: 'ana_me',
      messageId: 'm1',
      text: '@Ana',
      summaryUids: [],
      serverTimestamp: TS,
    });

    expect(changes).not.toHaveProperty('messages/ana_me/m1/mentions');
  });

  it('should write only text and editedAt for an older message', () => {
    expect(
      buildEditMessageUpdate({
        chatId: 'ana_me',
        messageId: 'm1',
        text: 'olá',
        summaryUids: [],
        serverTimestamp: TS,
      }),
    ).toEqual({
      'messages/ana_me/m1/text': 'olá',
      'messages/ana_me/m1/editedAt': TS,
    });
  });

  it('should rewrite only lastMessage of each given summary for the last message', () => {
    expect(
      buildEditMessageUpdate({
        chatId: 'G1',
        messageId: 'm1',
        text: 'olá',
        summaryUids: ['me', 'ana', 'bia'],
        serverTimestamp: TS,
      }),
    ).toEqual({
      'messages/G1/m1/text': 'olá',
      'messages/G1/m1/editedAt': TS,
      'conversations/me/G1/lastMessage': 'olá',
      'conversations/ana/G1/lastMessage': 'olá',
      'conversations/bia/G1/lastMessage': 'olá',
    });
  });
});

describe('editRefusalMessage', () => {
  const withinDeadline = { createdAt: NOW - MINUTE, serverNow: NOW };

  it('should show the deadline text when 15 minutes passed by server time', () => {
    expect(
      editRefusalMessage({
        createdAt: NOW - 15 * MINUTE,
        serverNow: NOW,
        isGroup: false,
      }),
    ).toBe('O prazo para esta ação expirou.');
  });

  it('should show the neutral 1:1 send refusal within the deadline, without revealing a block', () => {
    expect(editRefusalMessage({ ...withinDeadline, isGroup: false })).toBe(
      'Não foi possível enviar. Vocês não são mais contatos.',
    );
  });

  it('should show the group send refusal within the deadline in a group', () => {
    expect(editRefusalMessage({ ...withinDeadline, isGroup: true })).toBe(
      'Não foi possível enviar. Você não faz mais parte deste grupo.',
    );
  });
});

describe('canEditMessage for a message deleted for everyone (STEP-MSG-03)', () => {
  it('should not allow editing it', () => {
    expect(canEditMessage({ ...MINE, deletedAt: NOW }, OPEN_CHAT)).toBe(false);
  });
});

describe('decideEditSave com menções (BR-MEN-008)', () => {
  const target = { messageId: 'm1', originalText: '@Ana oi', createdAt: NOW - MINUTE };

  it('should save the same text when only the mentions changed', () => {
    expect(
      decideEditSave({ typed: ' @Ana oi ', target, serverNow: NOW, isConnected: true, mentionsChanged: true }),
    ).toEqual({ kind: 'save', text: '@Ana oi' });
  });

  it('should keep "unchanged" for the same text and the same mentions', () => {
    expect(
      decideEditSave({ typed: '@Ana oi', target, serverNow: NOW, isConnected: true, mentionsChanged: false }),
    ).toEqual({ kind: 'unchanged' });
  });
});
