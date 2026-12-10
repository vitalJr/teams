import { subscribeConnection } from '../src/modules/connection/connection.service';

type Listener = (snapshot: { val: () => unknown }) => void;

const mockUnsubscribe = jest.fn();
let mockListener: Listener | undefined;

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path: string) => path,
  onValue: (_query: unknown, listener: Listener) => {
    mockListener = listener;
    return mockUnsubscribe;
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

function emit(value: unknown) {
  mockListener?.({ val: () => value });
}

describe('subscribeConnection', () => {
  it('should report connected and disconnected states', () => {
    const onChange = jest.fn();
    subscribeConnection(onChange);

    emit(true);
    emit(false);

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('should treat an unexpected value as disconnected', () => {
    const onChange = jest.fn();
    subscribeConnection(onChange);

    emit('yes');

    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('should return the function that cancels the listener', () => {
    expect(subscribeConnection(jest.fn())).toBe(mockUnsubscribe);
  });
});
