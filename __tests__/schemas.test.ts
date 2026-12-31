import {
  CompleteProfileInputSchema,
  SignInInputSchema,
  SignUpInputSchema,
} from '../src/modules/auth/auth.schema';
import {
  AttachmentSchema,
  ConversationSchema,
  IMAGE_ATTACHMENT_MAX_LENGTH,
  IMAGE_DATA_URL_PREFIX,
  IMAGE_THUMBNAIL_MAX_LENGTH,
  MessageImageSchema,
  MessageMentionsSchema,
  MessageSchema,
  MessageTextSchema,
} from '../src/modules/chat/chat.schema';
import { SentRequestSchema } from '../src/modules/contacts/contacts.schema';
import {
  ChatMemberSchema,
  GroupSchema,
} from '../src/modules/groups/group.schema';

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

describe('MessageMentionsSchema (BR-MEN-004)', () => {
  const many = (count: number) =>
    Object.fromEntries(
      Array.from({ length: count }, (_unused, personIndex) => [`u${personIndex}`, `Nome ${personIndex}`]),
    );

  it('should accept 1 to 19 entries', () => {
    expect(MessageMentionsSchema.safeParse(many(1)).success).toBe(true);
    expect(MessageMentionsSchema.safeParse(many(19)).success).toBe(true);
  });

  it('should reject an empty map and more than 19 entries', () => {
    expect(MessageMentionsSchema.safeParse({}).success).toBe(false);
    expect(MessageMentionsSchema.safeParse(many(20)).success).toBe(false);
  });

  it('should reject empty names and names over 60 characters', () => {
    expect(MessageMentionsSchema.safeParse({ bia: '' }).success).toBe(false);
    expect(MessageMentionsSchema.safeParse({ bia: 'x'.repeat(61) }).success).toBe(false);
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
  it('should keep the mentions map and read old messages without it (STEP-MEN-01)', () => {
    const base = { type: 'text', senderUid: 'a', text: '@Bia oi', createdAt: 1 };
    const mentioned = MessageSchema.safeParse({ ...base, mentions: { bia: 'Bia' } });
    const old = MessageSchema.safeParse(base);

    expect(mentioned.success && mentioned.data.mentions).toEqual({ bia: 'Bia' });
    expect(old.success && old.data.mentions).toBeUndefined();
  });

  it('should drop an invalid mentions value without dropping the message', () => {
    const invalid = MessageSchema.safeParse({
      type: 'text',
      senderUid: 'a',
      text: 'oi',
      createdAt: 1,
      mentions: true,
    });

    expect(invalid.success).toBe(true);
    expect(invalid.success && invalid.data.mentions).toBeUndefined();
  });

  it('should keep deletedAt of a message deleted for everyone and drop an invalid one', () => {
    const base = { type: 'text', senderUid: 'a', createdAt: 1 };
    const deleted = MessageSchema.safeParse({ ...base, deletedAt: 5 });
    const invalid = MessageSchema.safeParse({ ...base, deletedAt: 'x' });

    expect(deleted.success && deleted.data.deletedAt).toBe(5);
    expect(invalid.success && invalid.data.deletedAt).toBeUndefined();
  });

  it('should keep editedAt of an edited message and drop an invalid one', () => {
    const base = { type: 'text', senderUid: 'a', text: 'oi', createdAt: 1 };
    const edited = MessageSchema.safeParse({ ...base, editedAt: 5 });
    const invalid = MessageSchema.safeParse({ ...base, editedAt: 'x' });

    expect(edited.success && edited.data.editedAt).toBe(5);
    expect(invalid.success && invalid.data.editedAt).toBeUndefined();
  });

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

  it('should read an image message with caption, thumbnail and dimensions (DM-12)', () => {
    const image = {
      thumbnail: `${IMAGE_DATA_URL_PREFIX}AAAA`,
      width: 1024,
      height: 768,
    };
    const parsed = MessageSchema.safeParse({
      type: 'image',
      senderUid: 'a',
      text: 'praia',
      image,
      createdAt: 1,
    });

    expect(parsed.success && parsed.data).toEqual({
      type: 'image',
      senderUid: 'a',
      text: 'praia',
      image,
      createdAt: 1,
    });
  });

  it('should keep an image message with an invalid image, without the image', () => {
    const parsed = MessageSchema.safeParse({
      type: 'image',
      senderUid: 'a',
      image: { thumbnail: 'data:image/png;base64,AAAA', width: 10, height: 10 },
      createdAt: 1,
    });

    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.image).toBeUndefined();
    expect(parsed.success && parsed.data.text).toBe('');
  });
});

describe('MessageImageSchema', () => {
  const valid = {
    thumbnail: `${IMAGE_DATA_URL_PREFIX}AAAA`,
    width: 1,
    height: 1024,
  };
  const thumbnailOf = (length: number) =>
    IMAGE_DATA_URL_PREFIX + 'A'.repeat(length - IMAGE_DATA_URL_PREFIX.length);

  it('should accept the limits used by the database rules', () => {
    expect(MessageImageSchema.safeParse(valid).success).toBe(true);
    expect(
      MessageImageSchema.safeParse({
        ...valid,
        thumbnail: thumbnailOf(IMAGE_THUMBNAIL_MAX_LENGTH),
      }).success,
    ).toBe(true);
  });

  it('should reject a thumbnail over the limit or out of format', () => {
    for (const thumbnail of [
      thumbnailOf(IMAGE_THUMBNAIL_MAX_LENGTH + 1),
      'data:image/png;base64,AAAA',
      `${IMAGE_DATA_URL_PREFIX}AA AA`,
      IMAGE_DATA_URL_PREFIX,
    ]) {
      expect(
        MessageImageSchema.safeParse({ ...valid, thumbnail }).success,
      ).toBe(false);
    }
  });

  it('should reject dimensions outside 1 to 1024 or not integers', () => {
    for (const width of [0, 1025, 12.5, '100']) {
      expect(MessageImageSchema.safeParse({ ...valid, width }).success).toBe(
        false,
      );
    }
    expect(
      MessageImageSchema.safeParse({ thumbnail: valid.thumbnail, width: 10 })
        .success,
    ).toBe(false);
  });
});

describe('AttachmentSchema', () => {
  const ofLength = (length: number) =>
    IMAGE_DATA_URL_PREFIX + 'A'.repeat(length - IMAGE_DATA_URL_PREFIX.length);

  it('should accept a full image up to 200,000 characters', () => {
    expect(
      AttachmentSchema.safeParse(ofLength(IMAGE_ATTACHMENT_MAX_LENGTH)).success,
    ).toBe(true);
  });

  it('should reject a full image over the limit, out of format or not a string', () => {
    for (const value of [
      ofLength(IMAGE_ATTACHMENT_MAX_LENGTH + 1),
      'data:image/png;base64,AAAA',
      `${IMAGE_DATA_URL_PREFIX}AA*A`,
      12345,
      null,
    ]) {
      expect(AttachmentSchema.safeParse(value).success).toBe(false);
    }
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

  it('should keep mutedAt of a muted conversation (W50)', () => {
    const parsed = ConversationSchema.safeParse({ ...summary, mutedAt: 123 });

    expect(parsed.success && parsed.data.mutedAt).toBe(123);
  });

  it('should keep the summary and ignore an invalid mutedAt', () => {
    const parsed = ConversationSchema.safeParse({ ...summary, mutedAt: 'x' });

    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.mutedAt).toBeUndefined();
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

describe('group schemas (DM-9, STEP-GRP-03)', () => {
  it('should read a system message with its event and target', () => {
    const parsed = MessageSchema.parse({
      type: 'system',
      senderUid: 'bia',
      event: 'memberAdded',
      targetUid: 'ana',
      createdAt: 1,
    });

    expect(parsed).toMatchObject({ event: 'memberAdded', targetUid: 'ana' });
  });

  it('should drop a malformed target instead of losing the message', () => {
    const parsed = MessageSchema.parse({
      type: 'system',
      senderUid: 'bia',
      event: 'memberAdded',
      targetUid: 42,
      createdAt: 1,
    });

    expect(parsed.targetUid).toBeUndefined();
  });

  it('should treat an unknown member role as a regular member', () => {
    expect(ChatMemberSchema.parse({ role: 'owner', joinedAt: 1 }).role).toBe(
      'member',
    );
  });

  it('should keep leftAt of a member who left', () => {
    expect(
      ChatMemberSchema.parse({ role: 'member', joinedAt: 1, leftAt: 9 }).leftAt,
    ).toBe(9);
  });

  it('should drop an empty copied name (the app uses the fallback, Q-GRP-3 = A)', () => {
    expect(
      ChatMemberSchema.parse({ role: 'member', joinedAt: 1, name: '' }).name,
    ).toBeUndefined();
  });

  it('should read the group name, creation and creator', () => {
    expect(
      GroupSchema.parse({ name: 'Equipe', createdAt: 1, createdBy: 'ana' }),
    ).toEqual({ name: 'Equipe', createdAt: 1, createdBy: 'ana' });
  });
});
