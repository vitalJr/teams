import {
  createSendRejections,
  sendRejectionKey,
} from '../src/lib/send-rejections';

describe('createSendRejections', () => {
  it('should remember the contact createdAt of a rejected chat, per account', () => {
    const rejections = createSendRejections();

    rejections.record('ana', 'ana_bia', 1000);

    expect(
      rejections.getSnapshot().get(sendRejectionKey('ana', 'ana_bia')),
    ).toBe(1000);
    expect(
      rejections.getSnapshot().get(sendRejectionKey('caio', 'ana_bia')),
    ).toBeUndefined();
  });

  it('should remember a rejection that happened with no contact', () => {
    const rejections = createSendRejections();

    rejections.record('ana', 'ana_bia', null);

    expect(
      rejections.getSnapshot().has(sendRejectionKey('ana', 'ana_bia')),
    ).toBe(true);
  });

  it('should notify listeners only when something changes', () => {
    const rejections = createSendRejections();
    const listener = jest.fn();
    rejections.subscribe(listener);

    rejections.record('ana', 'ana_bia', 1000);
    rejections.record('ana', 'ana_bia', 1000);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('should forget everything on clear', () => {
    const rejections = createSendRejections();
    rejections.record('ana', 'ana_bia', 1000);

    rejections.clear();

    expect(rejections.getSnapshot().size).toBe(0);
  });

  it('should stop notifying after unsubscribing', () => {
    const rejections = createSendRejections();
    const listener = jest.fn();
    const unsubscribe = rejections.subscribe(listener);

    unsubscribe();
    rejections.record('ana', 'ana_bia', 1000);

    expect(listener).not.toHaveBeenCalled();
  });
});
