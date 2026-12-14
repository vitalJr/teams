import {
  CompleteProfileInputSchema,
  SignInInputSchema,
  SignUpInputSchema,
} from '../src/modules/auth/auth.schema';
import {
  ConversationSchema,
  MessageSchema,
  MessageTextSchema,
} from '../src/modules/chat/chat.schema';
import { SentRequestSchema } from '../src/modules/contacts/contacts.schema';

describe('SignUpInputSchema', () => {
  it('should accept a valid sign up and trim the name', () => {
    const result = SignUpInputSchema.parse({
      name: '  Ana ',
      email: 'ana@example.com',
      password: 'abc12345',
    });
    expect(result.name).toBe('Ana');
  });

  it('should reject a short password with a friendly message', () => {
    const result = SignUpInputSchema.safeParse({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'abc1234',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      'A senha precisa ter pelo menos 8 caracteres.',
    );
  });

  it('should reject an invalid email', () => {
    const result = SignUpInputSchema.safeParse({
      name: 'Ana',
      email: 'ana@',
      password: 'abc12345',
    });
    expect(result.success).toBe(false);
  });
});

describe('SignInInputSchema', () => {
  it('should reject an empty password', () => {
    expect(
      SignInInputSchema.safeParse({ email: 'ana@example.com', password: '' })
        .success,
    ).toBe(false);
  });
});

describe('MessageTextSchema', () => {
  it('should reject blank messages', () => {
    expect(MessageTextSchema.safeParse('   ').success).toBe(false);
  });

  it('should reject messages over 1000 characters', () => {
    expect(MessageTextSchema.safeParse('x'.repeat(1001)).success).toBe(false);
  });
});

describe('MessageSchema', () => {
  it('should reject records missing required fields coming from the database', () => {
    expect(MessageSchema.safeParse({ text: 'oi' }).success).toBe(false);
    expect(
      MessageSchema.safeParse({ senderUid: 'a', text: 'oi', createdAt: 1 })
        .success,
    ).toBe(true);
  });

  it('should treat an old message without type as text', () => {
    const parsed = MessageSchema.safeParse({
      senderUid: 'a',
      text: 'oi',
      createdAt: 1,
    });

    expect(parsed.success && parsed.data.type).toBe('text');
  });

  it('should accept a message with type text', () => {
    const parsed = MessageSchema.safeParse({
      type: 'text',
      senderUid: 'a',
      text: 'oi',
      createdAt: 1,
    });

    expect(parsed.success && parsed.data.type).toBe('text');
  });

  it('should keep a message of a type this version does not know', () => {
    const parsed = MessageSchema.safeParse({
      type: 'image',
      senderUid: 'a',
      createdAt: 1,
    });

    expect(parsed.success && parsed.data).toEqual({
      type: 'image',
      senderUid: 'a',
      text: '',
      createdAt: 1,
    });
  });
});

describe('ConversationSchema', () => {
  const summary = {
    lastMessageId: '-OH3k',
    lastMessage: 'oi',
    lastMessageType: 'text',
    lastSenderUid: 'ana',
    updatedAt: 1,
    unreadCount: 2,
    name: 'Ana',
    email: 'ana@example.com',
  };

  it('should accept a summary in the new format', () => {
    expect(ConversationSchema.safeParse(summary).success).toBe(true);
  });

  it('should accept a summary without name and email', () => {
    const withoutPeer = {
      lastMessageId: summary.lastMessageId,
      lastMessage: summary.lastMessage,
      lastMessageType: summary.lastMessageType,
      lastSenderUid: summary.lastSenderUid,
      updatedAt: summary.updatedAt,
      unreadCount: summary.unreadCount,
    };

    expect(ConversationSchema.safeParse(withoutPeer).success).toBe(true);
  });

  it('should drop a summary in the old format', () => {
    expect(
      ConversationSchema.safeParse({
        name: 'Ana',
        email: 'ana@example.com',
        lastMessage: 'oi',
        updatedAt: 1,
      }).success,
    ).toBe(false);
  });

  it('should reject a negative or fractional unread count', () => {
    expect(
      ConversationSchema.safeParse({ ...summary, unreadCount: -1 }).success,
    ).toBe(false);
    expect(
      ConversationSchema.safeParse({ ...summary, unreadCount: 1.5 }).success,
    ).toBe(false);
  });
});

describe('CompleteProfileInputSchema', () => {
  it('should trim the name', () => {
    expect(CompleteProfileInputSchema.parse({ name: ' Ana ' }).name).toBe(
      'Ana',
    );
  });

  it('should reject a name with only spaces', () => {
    const result = CompleteProfileInputSchema.safeParse({ name: '   ' });
    expect(result.error?.issues[0]?.message).toBe('Informe seu nome.');
  });

  it('should accept a name with 60 characters', () => {
    const name = 'A'.repeat(60);
    expect(CompleteProfileInputSchema.safeParse({ name }).success).toBe(true);
  });

  it('should reject a name with 61 characters', () => {
    const result = CompleteProfileInputSchema.safeParse({
      name: 'A'.repeat(61),
    });
    expect(result.error?.issues[0]?.message).toBe(
      'O nome pode ter no máximo 60 caracteres.',
    );
  });
});

describe('SentRequestSchema', () => {
  it('should accept a sent request without a name', () => {
    expect(
      SentRequestSchema.safeParse({ email: 'bia@example.com', createdAt: 1 })
        .success,
    ).toBe(true);
  });

  it('should accept a sent request with the profile name', () => {
    expect(
      SentRequestSchema.safeParse({
        name: 'Bia',
        email: 'bia@example.com',
        createdAt: 1,
      }).success,
    ).toBe(true);
  });

  it('should reject a sent request without the date', () => {
    expect(
      SentRequestSchema.safeParse({ email: 'bia@example.com' }).success,
    ).toBe(false);
  });

  it('should reject a sent request with a non-numeric date', () => {
    expect(
      SentRequestSchema.safeParse({
        email: 'bia@example.com',
        createdAt: '2026-12-14',
      }).success,
    ).toBe(false);
  });
});
