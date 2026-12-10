import {
  SignInInputSchema,
  SignUpInputSchema,
} from '../src/modules/auth/auth.schema';
import {
  MessageSchema,
  MessageTextSchema,
} from '../src/modules/chat/chat.schema';

describe('SignUpInputSchema', () => {
  it('should accept a valid sign up and trim the name', () => {
    const result = SignUpInputSchema.parse({
      name: '  Ana ',
      email: 'ana@example.com',
      password: '123456',
    });
    expect(result.name).toBe('Ana');
  });

  it('should reject a short password with a friendly message', () => {
    const result = SignUpInputSchema.safeParse({
      name: 'Ana',
      email: 'ana@example.com',
      password: '123',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      'A senha precisa ter pelo menos 6 caracteres.',
    );
  });

  it('should reject an invalid email', () => {
    const result = SignUpInputSchema.safeParse({
      name: 'Ana',
      email: 'ana@',
      password: '123456',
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
