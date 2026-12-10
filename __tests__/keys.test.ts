import { chatIdFor, emailKey } from '../src/lib/keys';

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
});
