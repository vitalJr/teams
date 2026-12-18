import { isChangeApplied } from '../src/lib/pending-change';
import {
  isLiveLossOfRequest,
  keepsShownView,
  readsPublicProfile,
  REQUEST_NOT_PENDING_MESSAGE,
  requestProfileDetails,
  requestProfileView,
} from '../src/lib/request-profile';
import { TimeoutError } from '../src/lib/timeout';

const ready = {
  contactState: 'notContact',
  receivedStatus: 'ready',
  sentStatus: 'ready',
  hasReceived: false,
  hasSent: false,
  hasBeenContact: false,
} as const;

describe('requestProfileView (BR-PRF-015)', () => {
  it('should show the contact profile when the person is a contact', () => {
    expect(
      requestProfileView({
        ...ready,
        contactState: 'contact',
        hasReceived: true,
      }),
    ).toBe('contact');
  });

  it('should show the received request actions when there is a received request', () => {
    expect(requestProfileView({ ...ready, hasReceived: true })).toBe(
      'received',
    );
  });

  it('should show the sent request action when there is a sent request', () => {
    expect(requestProfileView({ ...ready, hasSent: true })).toBe('sent');
  });

  it('should say the request is no longer pending when there is no relation', () => {
    expect(requestProfileView(ready)).toBe('notPending');
  });

  it('should say they are no longer contacts when the screen already showed a contact (26A)', () => {
    expect(requestProfileView({ ...ready, hasBeenContact: true })).toBe(
      'notContact',
    );
  });

  it('should prefer a new request over the no-longer-contacts message', () => {
    expect(
      requestProfileView({ ...ready, hasBeenContact: true, hasReceived: true }),
    ).toBe('received');
  });

  it('should be loading while any of the three lists has not arrived', () => {
    expect(requestProfileView({ ...ready, sentStatus: 'loading' })).toBe(
      'loading',
    );
    expect(requestProfileView({ ...ready, contactState: 'loading' })).toBe(
      'loading',
    );
  });

  it('should show the error when any of the three lists cannot be read', () => {
    expect(
      requestProfileView({ ...ready, receivedStatus: 'error', hasSent: true }),
    ).toBe('error');
    expect(requestProfileView({ ...ready, contactState: 'error' })).toBe(
      'error',
    );
  });
});

describe('requestProfileView live changes (BR-PRF-015)', () => {
  it('should turn a received request into the contact profile when it is accepted', () => {
    const before = requestProfileView({ ...ready, hasReceived: true });
    const after = requestProfileView({ ...ready, contactState: 'contact' });
    expect([before, after]).toEqual(['received', 'contact']);
  });

  it('should turn a sent request into the contact profile when the other person accepts', () => {
    const before = requestProfileView({ ...ready, hasSent: true });
    const after = requestProfileView({ ...ready, contactState: 'contact' });
    expect([before, after]).toEqual(['sent', 'contact']);
  });

  it('should say no longer pending when the request disappears without becoming a contact', () => {
    const before = requestProfileView({ ...ready, hasSent: true });
    const after = requestProfileView(ready);
    expect([before, after]).toEqual(['sent', 'notPending']);
  });

  it('should say no longer contacts after accepting and then losing the contact', () => {
    const views = [
      requestProfileView({ ...ready, hasReceived: true }),
      requestProfileView({ ...ready, contactState: 'contact' }),
      requestProfileView({ ...ready, hasBeenContact: true }),
    ];
    expect(views).toEqual(['received', 'contact', 'notContact']);
  });
});

describe('readsPublicProfile', () => {
  it('should read the public profile only while a request is pending', () => {
    expect(readsPublicProfile('received')).toBe(true);
    expect(readsPublicProfile('sent')).toBe(true);
    expect(readsPublicProfile('notPending')).toBe(false);
    expect(readsPublicProfile('notContact')).toBe(false);
    expect(readsPublicProfile('loading')).toBe(false);
  });
});

const photo = 'data:image/jpeg;base64,AAAA';

describe('requestProfileDetails (§12.11.3)', () => {
  it('should show the public name, photo and the copied email while pending', () => {
    expect(
      requestProfileDetails({
        isPending: true,
        publicPerson: { name: 'Bruno Lima', photo },
        copy: { name: 'Bruno', email: 'bruno@example.com' },
      }),
    ).toEqual({ name: 'Bruno Lima', email: 'bruno@example.com', photo });
  });

  it('should fall back to the copied name and initials without a public profile', () => {
    expect(
      requestProfileDetails({
        isPending: true,
        publicPerson: undefined,
        copy: { name: 'Bruno', email: 'bruno@example.com' },
      }),
    ).toEqual({ name: 'Bruno', email: 'bruno@example.com', photo: undefined });
  });

  it('should show only the email for an old sent request without a name', () => {
    expect(
      requestProfileDetails({
        isPending: true,
        publicPerson: undefined,
        copy: { email: 'carla@example.com' },
      }),
    ).toEqual({
      name: 'carla@example.com',
      email: undefined,
      photo: undefined,
    });
  });

  it('should keep the copied name and initials when no longer pending', () => {
    expect(
      requestProfileDetails({
        isPending: false,
        publicPerson: { name: 'Bruno Lima', photo },
        copy: { name: 'Bruno', email: 'bruno@example.com' },
      }),
    ).toEqual({ name: 'Bruno', email: 'bruno@example.com', photo: undefined });
  });

  it('should hide the email line when the opening email is empty', () => {
    const details = requestProfileDetails({
      isPending: false,
      publicPerson: undefined,
      copy: { name: 'Bruno', email: '' },
    });
    expect(details.email).toBeUndefined();
  });
});

describe('keepsShownView (§12.11.4, no intermediate state)', () => {
  const idle = {
    isActing: false,
    isLeaving: false,
    isAwaitingContact: false,
    view: 'notPending',
  } as const;

  it('should follow the live state when nothing is happening', () => {
    expect(keepsShownView(idle)).toBe(false);
  });

  it('should keep the shown state while an action is being saved', () => {
    expect(keepsShownView({ ...idle, isActing: true })).toBe(true);
  });

  it('should keep the shown state after declining, cancelling or blocking until the screen closes', () => {
    expect(keepsShownView({ ...idle, isLeaving: true })).toBe(true);
  });

  it('should keep the shown state after accepting until the contact arrives', () => {
    expect(keepsShownView({ ...idle, isAwaitingContact: true })).toBe(true);
    expect(
      keepsShownView({ ...idle, isAwaitingContact: true, view: 'contact' }),
    ).toBe(false);
  });
});

describe('isLiveLossOfRequest (§12.11.7)', () => {
  it('should announce when a pending request stops being pending on screen', () => {
    expect(isLiveLossOfRequest(true, 'notPending')).toBe(true);
  });

  it('should not announce when the screen opens already not pending', () => {
    expect(isLiveLossOfRequest(false, 'notPending')).toBe(false);
  });

  it('should not announce other states', () => {
    expect(isLiveLossOfRequest(true, 'contact')).toBe(false);
  });
});

describe('REQUEST_NOT_PENDING_MESSAGE', () => {
  it('should be the same text used by the Requests tab', () => {
    expect(REQUEST_NOT_PENDING_MESSAGE).toBe(
      'Este pedido não está mais pendente.',
    );
  });
});

describe('isChangeApplied', () => {
  it('should treat a timeout as applied on the device', () => {
    expect(isChangeApplied(new TimeoutError())).toBe(true);
  });

  it('should not treat other errors as applied', () => {
    expect(isChangeApplied(new Error('permission_denied'))).toBe(false);
  });
});
