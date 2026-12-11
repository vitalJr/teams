import { isNearEnd, newestMessageAction } from '../src/lib/new-messages';

const MY_UID = 'ana';
const fromPartner = { id: 'm2', senderUid: 'bia' };
const fromMe = { id: 'm2', senderUid: MY_UID };

describe('isNearEnd', () => {
  it('should be near the end at the bottom of the list', () => {
    expect(isNearEnd(0, 600)).toBe(true);
  });

  it('should be near the end up to one screen away', () => {
    expect(isNearEnd(600, 600)).toBe(true);
  });

  it('should be far from the end more than one screen away', () => {
    expect(isNearEnd(601, 600)).toBe(false);
  });
});

describe('newestMessageAction', () => {
  it('should do nothing when the list first shows its messages', () => {
    expect(newestMessageAction(undefined, fromPartner, MY_UID, false)).toBe(
      'none',
    );
  });

  it('should do nothing when the newest message did not change', () => {
    expect(newestMessageAction('m2', fromPartner, MY_UID, false)).toBe('none');
  });

  it('should do nothing when there are no messages', () => {
    expect(newestMessageAction('m1', undefined, MY_UID, true)).toBe('none');
  });

  it('should scroll to the end when a message arrives while at the end', () => {
    expect(newestMessageAction('m1', fromPartner, MY_UID, true)).toBe(
      'scrollToEnd',
    );
  });

  it('should show the new messages button when a message arrives while reading older ones', () => {
    expect(newestMessageAction('m1', fromPartner, MY_UID, false)).toBe(
      'showNewMessages',
    );
  });

  it('should always scroll to the end when I send a message', () => {
    expect(newestMessageAction('m1', fromMe, MY_UID, false)).toBe(
      'scrollToEnd',
    );
  });
});
