import {
  bubbleAccessibilityLabel,
  deliveryStatusOf,
  failureLineText,
  type PendingDelivery,
} from '../src/lib/delivery-status';

const pending = (
  overrides: Partial<PendingDelivery> = {},
): PendingDelivery => ({
  status: 'sending',
  failureReason: null,
  canRetry: false,
  canDelete: false,
  ...overrides,
});

describe('deliveryStatusOf', () => {
  it('should mark my unconfirmed message as sending', () => {
    expect(
      deliveryStatusOf(
        { senderUid: 'ana', createdAt: 1, delivery: pending() },
        'ana',
      ),
    ).toBe('sending');
  });

  it('should mark my message that failed as failed', () => {
    expect(
      deliveryStatusOf(
        {
          senderUid: 'ana',
          createdAt: 1,
          delivery: pending({ status: 'failed' }),
        },
        'ana',
      ),
    ).toBe('failed');
  });

  it('should mark my confirmed message as sent', () => {
    expect(deliveryStatusOf({ senderUid: 'ana', createdAt: 1 }, 'ana')).toBe(
      'sent',
    );
  });

  it('should not give a status to the other person messages', () => {
    expect(
      deliveryStatusOf(
        { senderUid: 'bia', createdAt: 1, delivery: pending() },
        'ana',
      ),
    ).toBeUndefined();
  });
});

describe('deliveryStatusOf with read receipts (FR-PRS-003)', () => {
  const isReadUpTo10 = (createdAt: number) => createdAt <= 10;

  it('should mark my confirmed message read by who counts as read', () => {
    expect(
      deliveryStatusOf({ senderUid: 'ana', createdAt: 5 }, 'ana', isReadUpTo10),
    ).toBe('read');
  });

  it('should keep a message not read yet as sent', () => {
    expect(
      deliveryStatusOf(
        { senderUid: 'ana', createdAt: 20 },
        'ana',
        isReadUpTo10,
      ),
    ).toBe('sent');
  });

  it('should never mark a message still sending as read', () => {
    expect(
      deliveryStatusOf(
        { senderUid: 'ana', createdAt: 5, delivery: pending() },
        'ana',
        isReadUpTo10,
      ),
    ).toBe('sending');
  });

  it('should give no status to a message deleted for everyone', () => {
    expect(
      deliveryStatusOf(
        { senderUid: 'ana', createdAt: 5, deletedAt: 6 },
        'ana',
        isReadUpTo10,
      ),
    ).toBeUndefined();
  });

  it('should read "Lida." at the end of the bubble label', () => {
    expect(bubbleAccessibilityLabel('Você', '10:22', 'Oi', 'read')).toBe(
      'Você, 10:22: Oi. Lida.',
    );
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

  it('should invite to retry a failed message', () => {
    expect(bubbleAccessibilityLabel('Você', '14:07', 'Oi', 'failed')).toBe(
      'Você, 14:07: Oi. Falha no envio, toque para tentar de novo.',
    );
  });

  it('should read the reason of a message rejected without retry', () => {
    expect(
      bubbleAccessibilityLabel(
        'Você',
        '14:07',
        'Oi',
        'failed',
        'Sem permissão.',
      ),
    ).toBe('Você, 14:07: Oi. Falha no envio: Sem permissão.');
  });

  it('should read the other person message without a status', () => {
    expect(bubbleAccessibilityLabel('Bia', '14:05', 'Oi', undefined)).toBe(
      'Bia, 14:05: Oi',
    );
  });
});

describe('bubbleAccessibilityLabel of an edited message', () => {
  it('should end with ", editada" before the status', () => {
    expect(
      bubbleAccessibilityLabel('Você', '14:06', 'Oi', 'sent', null, true),
    ).toBe('Você, 14:06: Oi, editada. Enviada.');
  });

  it('should end with ", editada" in a message from someone else', () => {
    expect(
      bubbleAccessibilityLabel('Bia', '14:05', 'Oi', undefined, null, true),
    ).toBe('Bia, 14:05: Oi, editada');
  });
});

describe('failureLineText', () => {
  it('should invite to retry when there is no rejection reason', () => {
    expect(failureLineText(null)).toBe(
      'Não enviada. Toque para tentar de novo.',
    );
  });

  it('should show the reason of a rejection by permission', () => {
    const reason = 'Não foi possível enviar. Vocês não são mais contatos.';
    expect(failureLineText(reason)).toBe(reason);
  });
});
