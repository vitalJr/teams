import {
  readOnlyNoticeVariant,
  type ReadOnlyNoticeReads,
} from '../src/lib/read-only-notice';

/** Ex-contato sem bloqueio nem pedido, com e-mail no resumo (caso 4). */
const removedContact: ReadOnlyNoticeReads = {
  isBlockedByMe: false,
  hasReceivedRequest: false,
  hasSentRequest: false,
  summaryEmail: 'ana@x.com',
};

function variantFor(changes: Partial<ReadOnlyNoticeReads>) {
  return readOnlyNoticeVariant({ ...removedContact, ...changes });
}

describe('readOnlyNoticeVariant', () => {
  describe('priority (screens.md §22.1)', () => {
    it('should offer "Enviar pedido" for a removed contact with an email in the summary', () => {
      expect(variantFor({})).toBe('sendRequest');
    });

    it('should show "Você bloqueou" when I blocked the person', () => {
      expect(variantFor({ isBlockedByMe: true })).toBe('blockedByMe');
    });

    it('should put my block above any pending request', () => {
      expect(
        variantFor({
          isBlockedByMe: true,
          hasReceivedRequest: true,
          hasSentRequest: true,
        }),
      ).toBe('blockedByMe');
    });

    it('should offer "Ver pedido" when the person sent me a request', () => {
      expect(variantFor({ hasReceivedRequest: true })).toBe('viewRequest');
    });

    it('should show "Pedido enviado" when I sent a request', () => {
      expect(variantFor({ hasSentRequest: true })).toBe('requestSent');
    });

    it('should prefer the received request when both requests exist', () => {
      expect(
        variantFor({ hasReceivedRequest: true, hasSentRequest: true }),
      ).toBe('viewRequest');
    });

    it('should show "Pedido enviado" even without an email in the summary', () => {
      expect(variantFor({ hasSentRequest: true, summaryEmail: '' })).toBe(
        'requestSent',
      );
    });

    it('should show no action when the summary has no email', () => {
      expect(variantFor({ summaryEmail: '' })).toBe('none');
    });

    it('should treat a blank email as missing', () => {
      expect(variantFor({ summaryEmail: '   ' })).toBe('none');
    });
  });

  describe('loading and read errors (D30)', () => {
    it.each<keyof ReadOnlyNoticeReads>([
      'isBlockedByMe',
      'hasReceivedRequest',
      'hasSentRequest',
      'summaryEmail',
    ])('should show no action while %s is unknown', read => {
      expect(variantFor({ [read]: undefined })).toBe('none');
    });

    it('should not show "Você bloqueou" before the other reads arrive', () => {
      expect(variantFor({ isBlockedByMe: true, summaryEmail: undefined })).toBe(
        'none',
      );
    });
  });

  describe('live changes (screens.md §22.2)', () => {
    it('should move to "Pedido enviado" when I send a request', () => {
      expect(variantFor({})).toBe('sendRequest');
      expect(variantFor({ hasSentRequest: true })).toBe('requestSent');
    });

    it('should go back to "Enviar pedido" when my request is cancelled or declined', () => {
      expect(variantFor({ hasSentRequest: true })).toBe('requestSent');
      expect(variantFor({ hasSentRequest: false })).toBe('sendRequest');
    });

    it('should move to "Ver pedido" when the person sends me a request', () => {
      expect(variantFor({ hasReceivedRequest: true })).toBe('viewRequest');
    });

    it('should go back to "Enviar pedido" when the received request disappears', () => {
      expect(variantFor({ hasReceivedRequest: false })).toBe('sendRequest');
    });

    it('should move to "Você bloqueou" when I block from the menu', () => {
      expect(variantFor({ isBlockedByMe: true })).toBe('blockedByMe');
    });

    it('should go back to "Enviar pedido" when I unblock', () => {
      expect(variantFor({ isBlockedByMe: false })).toBe('sendRequest');
    });

    it('should go back to no action when I unblock and the summary has no email', () => {
      expect(variantFor({ isBlockedByMe: false, summaryEmail: '' })).toBe(
        'none',
      );
    });
  });
});

describe('readOnlyNoticeVariant with a deleted account (STEP-DEL-01, S-DEL-3)', () => {
  it('should show the deleted account notice for a removed contact', () => {
    expect(variantFor({ isAccountDeleted: true })).toBe('accountDeleted');
  });

  it('should put the deleted account above my block, without "Desbloquear"', () => {
    expect(variantFor({ isAccountDeleted: true, isBlockedByMe: true })).toBe(
      'accountDeleted',
    );
  });

  it('should put the deleted account above a received request', () => {
    expect(
      variantFor({ isAccountDeleted: true, hasReceivedRequest: true }),
    ).toBe('accountDeleted');
  });

  it('should put the deleted account above a sent request', () => {
    expect(variantFor({ isAccountDeleted: true, hasSentRequest: true })).toBe(
      'accountDeleted',
    );
  });

  it('should not wait for the other reads when the marker is known', () => {
    expect(
      variantFor({
        isAccountDeleted: true,
        isBlockedByMe: undefined,
        hasReceivedRequest: undefined,
        hasSentRequest: undefined,
        summaryEmail: undefined,
      }),
    ).toBe('accountDeleted');
  });

  it('should keep the current variants when there is no marker', () => {
    expect(variantFor({ isAccountDeleted: false, isBlockedByMe: true })).toBe(
      'blockedByMe',
    );
  });
});
