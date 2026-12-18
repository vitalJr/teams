import {
  contactProfileDetails,
  contactProfileState,
  isLiveLossOfContact,
  NOT_CONTACTS_MESSAGE,
} from '../src/lib/contact-profile';

describe('contactProfileState (screens.md §12.5)', () => {
  it('should be loading while the contacts have not arrived', () => {
    expect(contactProfileState('loading', 'unknown')).toBe('loading');
  });

  it('should show the error when the contacts cannot be read', () => {
    expect(contactProfileState('error', 'open')).toBe('error');
  });

  it('should be a contact when the conversation is open', () => {
    expect(contactProfileState('ready', 'open')).toBe('contact');
  });

  it('should not be a contact when the conversation is read-only', () => {
    expect(contactProfileState('ready', 'readOnly')).toBe('notContact');
  });

  it('should keep loading while the access is still unknown', () => {
    expect(contactProfileState('ready', 'unknown')).toBe('loading');
  });
});

const openedWith = 'Bia (origem)';
const contact = { name: 'Bia cópia', email: 'bia@example.com' };
const summary = { name: 'Bia antiga', email: 'bia.antiga@example.com' };
const publicPerson = { name: 'Beatriz', photo: 'data:image/jpeg;base64,AAAA' };

describe('contactProfileDetails as a contact (BR-PRF-003)', () => {
  it('should show the public profile name, photo and the contact email', () => {
    expect(
      contactProfileDetails({
        isContact: true,
        openedWith,
        publicPerson,
        contact,
        summary,
      }),
    ).toEqual({
      name: 'Beatriz',
      email: 'bia@example.com',
      photo: 'data:image/jpeg;base64,AAAA',
    });
  });

  it('should fall back to the contact copy while the public profile is missing', () => {
    const details = contactProfileDetails({
      isContact: true,
      openedWith,
      publicPerson: undefined,
      contact,
      summary,
    });
    expect(details.name).toBe('Bia cópia');
    expect(details.photo).toBeUndefined();
  });

  it('should fall back to the name of the origin when nothing else has a name', () => {
    const details = contactProfileDetails({
      isContact: true,
      openedWith,
      publicPerson: undefined,
      contact: { name: '  ', email: '' },
      summary: null,
    });
    expect(details).toEqual({
      name: openedWith,
      email: undefined,
      photo: undefined,
    });
  });
});

describe('contactProfileDetails when no longer a contact (BR-PRF-005, Q17 = A)', () => {
  it('should show the summary name and email with initials only', () => {
    expect(
      contactProfileDetails({
        isContact: false,
        openedWith,
        publicPerson,
        contact: undefined,
        summary,
      }),
    ).toEqual({ name: 'Bia antiga', email: 'bia.antiga@example.com' });
  });

  it('should ignore the public profile even when it can still be read', () => {
    const details = contactProfileDetails({
      isContact: false,
      openedWith,
      publicPerson,
      contact: undefined,
      summary,
    });
    expect(details.name).not.toBe('Beatriz');
    expect(details.photo).toBeUndefined();
  });

  it('should hide the email line when the summary has no email', () => {
    const details = contactProfileDetails({
      isContact: false,
      openedWith,
      publicPerson: undefined,
      contact: undefined,
      summary: { name: 'Bia antiga' },
    });
    expect(details.email).toBeUndefined();
  });

  it('should use the name of the origin when there is no summary', () => {
    expect(
      contactProfileDetails({
        isContact: false,
        openedWith,
        publicPerson: undefined,
        contact: undefined,
        summary: null,
      }),
    ).toEqual({ name: openedWith, email: undefined });
  });
});

describe('isLiveLossOfContact (screens.md §12.8)', () => {
  it('should announce when a contact becomes a non-contact with the screen open', () => {
    expect(isLiveLossOfContact(true, 'notContact')).toBe(true);
  });

  it('should not announce the first display as a non-contact', () => {
    expect(isLiveLossOfContact(false, 'notContact')).toBe(false);
  });

  it('should not announce while still a contact', () => {
    expect(isLiveLossOfContact(true, 'contact')).toBe(false);
  });
});

describe('NOT_CONTACTS_MESSAGE (decisions 23A and 24A)', () => {
  it('should be the same text of the read-only conversation', () => {
    expect(NOT_CONTACTS_MESSAGE).toBe('Vocês não são mais contatos.');
  });
});
