import {
  copyableText,
  menuAccessibilityActions,
  menuOptionFromAction,
  menuOptionLabel,
  messageMenuOptions,
} from '../src/lib/message-menu';

const IMAGE = { thumbnail: 'data:image/jpeg;base64,AAAA', width: 1, height: 1 };
const SENDING = { status: 'sending' };
const CAN_DELETE = { canDelete: true };
const FAILED = { status: 'failed' };

describe('messageMenuOptions', () => {
  it('should offer copy and delete for a sent text message', () => {
    expect(
      messageMenuOptions({ type: 'text', text: 'oi' }, CAN_DELETE),
    ).toEqual(['copy', 'delete']);
  });

  it('should offer copy and delete for an image with caption', () => {
    expect(
      messageMenuOptions(
        { type: 'image', text: 'praia', image: IMAGE },
        CAN_DELETE,
      ),
    ).toEqual(['copy', 'delete']);
  });

  it('should offer only delete for an image without caption', () => {
    expect(
      messageMenuOptions({ type: 'image', text: '', image: IMAGE }, CAN_DELETE),
    ).toEqual(['delete']);
  });

  it('should offer only delete for an unsupported image', () => {
    expect(
      messageMenuOptions({ type: 'image', text: 'praia' }, CAN_DELETE),
    ).toEqual(['delete']);
  });

  it('should offer only delete for a system or unknown message', () => {
    expect(
      messageMenuOptions(
        { type: 'system', text: 'Ana removeu Pedro' },
        CAN_DELETE,
      ),
    ).toEqual(['delete']);
  });

  it('should have no menu while sending', () => {
    expect(
      messageMenuOptions(
        { type: 'text', text: 'oi', delivery: SENDING },
        CAN_DELETE,
      ),
    ).toEqual([]);
  });

  it('should have no hold menu when failed (the delivery menu stays)', () => {
    expect(
      messageMenuOptions(
        { type: 'text', text: 'oi', delivery: FAILED },
        CAN_DELETE,
      ),
    ).toEqual([]);
  });
});

describe('messageMenuOptions before the summary is read', () => {
  it('should not offer delete, so W16 never goes without the last-message mark', () => {
    expect(
      messageMenuOptions({ type: 'text', text: 'oi' }, { canDelete: false }),
    ).toEqual(['copy']);
  });

  it('should have no menu for an image without caption', () => {
    expect(
      messageMenuOptions(
        { type: 'image', text: '', image: IMAGE },
        { canDelete: false },
      ),
    ).toEqual([]);
  });
});

describe('messageMenuOptions with edit (STEP-MSG-02)', () => {
  it('should put edit between copy and delete when the message is editable', () => {
    expect(
      messageMenuOptions(
        { type: 'text', text: 'oi' },
        { canDelete: true, canEdit: true },
      ),
    ).toEqual(['copy', 'edit', 'delete']);
  });

  it('should not offer edit by default', () => {
    expect(
      messageMenuOptions({ type: 'text', text: 'oi' }, CAN_DELETE),
    ).not.toContain('edit');
  });

  it('should not offer edit while sending or failed, even if allowed', () => {
    expect(
      messageMenuOptions(
        { type: 'text', text: 'oi', delivery: FAILED },
        { canDelete: true, canEdit: true },
      ),
    ).toEqual([]);
  });

  it('should label the option "Editar" for the screen reader', () => {
    expect(menuAccessibilityActions(['copy', 'edit'])).toEqual([
      { name: 'copy', label: 'Copiar' },
      { name: 'edit', label: 'Editar' },
    ]);
  });
});

describe('copyableText', () => {
  it('should copy the whole text', () => {
    expect(
      copyableText({ type: 'text', text: 'Reunião às 15h na sala 2' }),
    ).toBe('Reunião às 15h na sala 2');
  });

  it('should copy the whole caption of an image', () => {
    expect(copyableText({ type: 'image', text: 'praia', image: IMAGE })).toBe(
      'praia',
    );
  });

  it('should have nothing to copy in an image without caption', () => {
    expect(copyableText({ type: 'image', text: '', image: IMAGE })).toBeNull();
  });
});

describe('menu accessibility actions', () => {
  it('should expose the same items as the menu', () => {
    expect(menuAccessibilityActions(['copy', 'delete'])).toEqual([
      { name: 'copy', label: 'Copiar' },
      { name: 'delete', label: 'Apagar' },
    ]);
  });

  it('should map an action name back to a menu option', () => {
    expect(menuOptionFromAction('delete', ['copy', 'delete'])).toBe('delete');
  });

  it('should ignore an action that is not in the menu', () => {
    expect(menuOptionFromAction('copy', ['delete'])).toBeUndefined();
    expect(menuOptionFromAction('activate', ['copy'])).toBeUndefined();
  });
});

describe('messageMenuOptions for a message deleted for everyone (STEP-MSG-03)', () => {
  const deleted = { type: 'text', text: '', deletedAt: 5 };

  it('should offer only "Apagar" (for me), without copy or edit', () => {
    expect(
      messageMenuOptions(deleted, { canDelete: true, canEdit: true }),
    ).toEqual(['delete']);
  });

  it('should have nothing to copy, even if the text came back', () => {
    expect(copyableText({ ...deleted, text: 'oi' })).toBeNull();
  });
});

describe('menuOptionLabel', () => {
  it('should say "Apagar para mim" on a system message (BR-MSG-007)', () => {
    expect(menuOptionLabel('delete', 'system')).toBe('Apagar para mim');
  });

  it('should keep "Apagar" on a normal message, where the Alert chooses for whom', () => {
    expect(menuOptionLabel('delete', 'text')).toBe('Apagar');
    expect(menuOptionLabel('delete', 'image')).toBe('Apagar');
  });

  it('should keep the other labels on a system message', () => {
    expect(menuOptionLabel('copy', 'system')).toBe('Copiar');
  });

  it('should give the screen reader "Apagar para mim" on a system message', () => {
    expect(menuAccessibilityActions(['delete'], 'system')).toEqual([
      { name: 'delete', label: 'Apagar para mim' },
    ]);
  });

  it('should give the screen reader "Apagar" on a normal message', () => {
    expect(menuAccessibilityActions(['delete'])).toEqual([
      { name: 'delete', label: 'Apagar' },
    ]);
  });
});
