import {
  chatIdFor,
  emailKey,
  isDirectChatId,
  isGroupChatId,
  peerUid,
  toGroupId,
} from '../src/lib/keys';

describe('emailKey', () => {
  it('should replace dots with commas because RTDB keys cannot contain dots', () => {
    expect(emailKey('vital.camilo@mail.com.br')).toBe(
      'vital,camilo@mail,com,br',
    );
  });

  it('should normalize case and surrounding spaces', () => {
    expect(emailKey('  Alice@Example.COM ')).toBe('alice@example,com');
  });
});

describe('chatIdFor', () => {
  it('should produce the same id regardless of argument order', () => {
    expect(chatIdFor('bob', 'alice')).toBe('alice_bob');
    expect(chatIdFor('alice', 'bob')).toBe('alice_bob');
  });

  it('should keep producing the existing ids for 1:1 chats', () => {
    expect(
      chatIdFor('zQ8mP2rT5vX9bN1cK4dF7gH0jL3a', 'Kq3wE6rT9yU2iO5pA8sD1fG4hJ7k'),
    ).toBe('Kq3wE6rT9yU2iO5pA8sD1fG4hJ7k_zQ8mP2rT5vX9bN1cK4dF7gH0jL3a');
  });
});

describe('isDirectChatId', () => {
  it('should return true for an id made by chatIdFor', () => {
    expect(isDirectChatId(chatIdFor('alice', 'bob'))).toBe(true);
  });

  it('should return false for a group id without underscore', () => {
    expect(isDirectChatId('-OH3kAbc-123')).toBe(false);
  });

  it('should return false for an empty id', () => {
    expect(isDirectChatId('')).toBe(false);
  });
});

describe('peerUid', () => {
  it('should return the second uid when the user is the first', () => {
    expect(peerUid('alice_bob', 'alice')).toBe('bob');
  });

  it('should return the first uid when the user is the second', () => {
    expect(peerUid('alice_bob', 'bob')).toBe('alice');
  });

  it('should return undefined for a group id without underscore', () => {
    expect(peerUid('-OH3kAbc-123', 'alice')).toBeUndefined();
  });

  it('should return undefined when the user is not in the chat', () => {
    expect(peerUid('alice_bob', 'carol')).toBeUndefined();
  });

  it('should not match a uid that is only part of another uid', () => {
    expect(peerUid('alice_bob', 'ali')).toBeUndefined();
  });

  it('should return undefined when both uids are the same', () => {
    expect(peerUid('alice_alice', 'alice')).toBeUndefined();
  });

  it('should return undefined when the uids are not in canonical order', () => {
    expect(peerUid('bob_alice', 'alice')).toBeUndefined();
    expect(peerUid('bob_alice', 'bob')).toBeUndefined();
  });

  it('should return the peer for any id made by chatIdFor', () => {
    const chatId = chatIdFor(
      'zQ8mP2rT5vX9bN1cK4dF7gH0jL3a',
      'Kq3wE6rT9yU2iO5pA8sD1fG4hJ7k',
    );
    expect(peerUid(chatId, 'zQ8mP2rT5vX9bN1cK4dF7gH0jL3a')).toBe(
      'Kq3wE6rT9yU2iO5pA8sD1fG4hJ7k',
    );
  });

  it.each(['_bob', 'alice_', '_', 'alice_bob_carol', ''])(
    'should return undefined for the malformed id "%s"',
    malformedId => {
      expect(peerUid(malformedId, 'alice')).toBeUndefined();
      expect(peerUid(malformedId, 'bob')).toBeUndefined();
    },
  );
});

describe('isGroupChatId', () => {
  it('should recognize a group id (no "_")', () => {
    expect(isGroupChatId('G0123456789abcdefghi')).toBe(true);
  });

  it('should not treat a 1:1 id as a group', () => {
    expect(isGroupChatId('alice_bob')).toBe(false);
  });

  it('should not treat an empty id as a group', () => {
    expect(isGroupChatId('')).toBe(false);
  });
});

describe('toGroupId (newGroupId, regra G2)', () => {
  it('should turn every underscore of a push key into a hyphen', () => {
    expect(toGroupId('-Nab_cd_EFghijklmnop')).toBe('-Nab-cd-EFghijklmnop');
  });

  it('should keep a key without underscores as it is', () => {
    expect(toGroupId('-NabcdEFghijklmnopqr')).toBe('-NabcdEFghijklmnopqr');
  });

  it('should give an id that is never a 1:1 chat id and matches the rule format', () => {
    const groupId = toGroupId('_abcdefghij_klmnopq_');
    expect(isDirectChatId(groupId)).toBe(false);
    expect(groupId).toMatch(/^[-A-Za-z0-9]{20}$/);
  });
});
