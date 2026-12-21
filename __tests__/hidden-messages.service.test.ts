import {
  hideMessageForMe,
  subscribeHiddenMessages,
} from '../src/modules/chat/hidden-messages.service';

type Listener = (snapshot: { val: () => unknown }) => void;

const mockUpdate = jest.fn(
  async (_path: string, _value: unknown): Promise<void> => undefined,
);
const mockUnsubscribe = jest.fn();
let mockListener: Listener | undefined;
let mockPath: string | undefined;

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  update: (path: string, value: unknown) => mockUpdate(path, value),
  onValue: (path: string, listener: Listener) => {
    mockPath = path;
    mockListener = listener;
    return mockUnsubscribe;
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

describe('subscribeHiddenMessages', () => {
  it('should listen to my hidden messages of the open conversation', () => {
    subscribeHiddenMessages('me', 'ana', jest.fn(), jest.fn());

    expect(mockPath).toBe('hiddenMessages/me/ana_me');
  });

  it('should deliver the hidden ids', () => {
    const onData = jest.fn();
    subscribeHiddenMessages('me', 'ana', onData, jest.fn());

    mockListener?.({ val: () => ({ m1: true, m2: true }) });

    expect(onData).toHaveBeenCalledWith(new Set(['m1', 'm2']));
  });

  it('should deliver no ids when there is nothing hidden or the value is invalid', () => {
    const onData = jest.fn();
    subscribeHiddenMessages('me', 'ana', onData, jest.fn());

    mockListener?.({ val: () => null });
    mockListener?.({ val: () => ({ m1: 'yes' }) });

    expect(onData.mock.calls).toEqual([[new Set()], [new Set()]]);
  });

  it('should return the function that closes the listener', () => {
    expect(subscribeHiddenMessages('me', 'ana', jest.fn(), jest.fn())).toBe(
      mockUnsubscribe,
    );
  });
});

describe('hideMessageForMe', () => {
  it('should write W16 in a single update at the root', async () => {
    await hideMessageForMe({
      uid: 'me',
      partnerUid: 'ana',
      messageId: 'm9',
      summaryLastMessageId: 'm9',
    });

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith('', {
      'hiddenMessages/me/ana_me/m9': true,
      'conversations/me/ana_me/hiddenLastMessageId': 'm9',
    });
  });
});
