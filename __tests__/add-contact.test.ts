import { addContactEntry } from '../src/lib/add-contact';

describe('addContactEntry', () => {
  it('should open with an empty field and the keyboard from the "+" button', () => {
    expect(addContactEntry(undefined)).toEqual({
      initialEmail: '',
      autoFocus: true,
      focusesSendButton: false,
      returnsToChatOnSuccess: false,
    });
  });

  it('should treat params without email like the "+" button', () => {
    expect(addContactEntry({})).toEqual(addContactEntry(undefined));
  });

  it('should prefill the email from the chat shortcut (BR-CON-006)', () => {
    expect(addContactEntry({ email: 'ana@x.com' }).initialEmail).toBe(
      'ana@x.com',
    );
  });

  it('should not open the keyboard when the email is prefilled', () => {
    expect(addContactEntry({ email: 'ana@x.com' }).autoFocus).toBe(false);
  });

  it('should move screen reader focus to "Enviar pedido" from the shortcut', () => {
    expect(addContactEntry({ email: 'ana@x.com' }).focusesSendButton).toBe(
      true,
    );
  });

  it('should go back to the chat after sending from the shortcut', () => {
    expect(addContactEntry({ email: 'ana@x.com' }).returnsToChatOnSuccess).toBe(
      true,
    );
  });

  it('should treat a blank email like the "+" button', () => {
    expect(addContactEntry({ email: '  ' })).toEqual(
      addContactEntry(undefined),
    );
  });
});
