import {
  badgeLabel,
  conversationPreview,
  messageBodyText,
  UNSUPPORTED_MESSAGE_TEXT,
} from '../src/lib/format';

describe('badgeLabel', () => {
  it('should hide the badge when the count is zero', () => {
    expect(badgeLabel(0)).toBeNull();
  });

  it('should show the exact count up to 99', () => {
    expect(badgeLabel(1)).toBe('1');
    expect(badgeLabel(99)).toBe('99');
  });

  it('should cap the label at 99+', () => {
    expect(badgeLabel(100)).toBe('99+');
  });
});

describe('messageBodyText', () => {
  it('should show the text of a text message', () => {
    expect(messageBodyText({ type: 'text', text: 'oi' })).toBe('oi');
  });

  it('should show a neutral notice for a type this version does not know', () => {
    expect(messageBodyText({ type: 'image', text: '' })).toBe(
      UNSUPPORTED_MESSAGE_TEXT,
    );
    expect(UNSUPPORTED_MESSAGE_TEXT).toBe(
      'Mensagem não suportada nesta versão.',
    );
  });
});

describe('conversationPreview', () => {
  const text = (senderUid: string) => ({
    type: 'text',
    text: 'Combinado!',
    senderUid,
  });

  it('should prefix "Você: " when the last message is mine', () => {
    expect(conversationPreview(text('ana'), 'ana')).toBe('Você: Combinado!');
  });

  it('should show only the text when the last message is from the other person', () => {
    expect(conversationPreview(text('bia'), 'ana')).toBe('Combinado!');
  });

  it('should prefix the unsupported message notice when it is mine', () => {
    const message = { type: 'image', text: '', senderUid: 'ana' };

    expect(conversationPreview(message, 'ana')).toBe(
      `Você: ${UNSUPPORTED_MESSAGE_TEXT}`,
    );
  });
});
