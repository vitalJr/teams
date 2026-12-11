import {
  bubbleAccessibilityLabel,
  deliveryStatusOf,
} from '../src/lib/delivery-status';

describe('deliveryStatusOf', () => {
  it('should mark my unconfirmed message as sending', () => {
    expect(deliveryStatusOf({ senderUid: 'ana', isPending: true }, 'ana')).toBe(
      'sending',
    );
  });

  it('should mark my confirmed message as sent', () => {
    expect(deliveryStatusOf({ senderUid: 'ana' }, 'ana')).toBe('sent');
  });

  it('should not give a status to the other person messages', () => {
    expect(
      deliveryStatusOf({ senderUid: 'bia', isPending: false }, 'ana'),
    ).toBeUndefined();
  });
});

describe('bubbleAccessibilityLabel', () => {
  it('should read the status after the text', () => {
    expect(bubbleAccessibilityLabel('Você', '14:06', 'Oi', 'sending')).toBe(
      'Você, 14:06: Oi. Enviando.',
    );
  });

  it('should read a sent message', () => {
    expect(bubbleAccessibilityLabel('Você', '14:06', 'Oi', 'sent')).toBe(
      'Você, 14:06: Oi. Enviada.',
    );
  });

  it('should read the other person message without a status', () => {
    expect(bubbleAccessibilityLabel('Bia', '14:05', 'Oi', undefined)).toBe(
      'Bia, 14:05: Oi',
    );
  });
});
