import {
  subscribeTyping,
  typingWrites,
} from '../src/modules/presence/typing.service';
import { parseTypingEntries } from '../src/modules/presence/presence.schema';

type Listener = (snapshot: { val: () => unknown }) => void;

// Ordem das chamadas ao Firebase, para conferir o W27.
const mockCalls: string[] = [];
const mockListeners = new Map<string, Listener>();

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  set: async (path: string, value: unknown) => {
    mockCalls.push(`set ${path} ${JSON.stringify(value)}`);
  },
  update: async (path: string, value: unknown) => {
    mockCalls.push(`update ${path} ${JSON.stringify(value)}`);
  },
  remove: async (path: string) => {
    mockCalls.push(`remove ${path}`);
  },
  onDisconnect: (path: string) => ({
    remove: async () => {
      mockCalls.push(`onDisconnect.remove ${path}`);
    },
    cancel: async () => {
      mockCalls.push(`onDisconnect.cancel ${path}`);
    },
  }),
  onValue: (path: string, listener: Listener) => {
    mockListeners.set(path, listener);
    return jest.fn();
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

beforeEach(() => {
  mockCalls.length = 0;
  mockListeners.clear();
});

describe('typingWrites (W27)', () => {
  const writes = typingWrites('ana_bia', 'ana');

  it('should register onDisconnect.remove before writing startedAt and updatedAt with the server time', async () => {
    await writes.start();

    expect(mockCalls).toEqual([
      'onDisconnect.remove typing/ana_bia/ana',
      'set typing/ana_bia/ana {"startedAt":"TS","updatedAt":"TS"}',
    ]);
  });

  it('should renew only updatedAt', async () => {
    await writes.renew();

    expect(mockCalls).toEqual(['update typing/ana_bia/ana {"updatedAt":"TS"}']);
  });

  it('should remove the entry and cancel the onDisconnect when stopping', async () => {
    await writes.stop();

    expect(mockCalls).toEqual([
      'remove typing/ana_bia/ana',
      'onDisconnect.cancel typing/ana_bia/ana',
    ]);
  });
});

describe('subscribeTyping', () => {
  it('should listen to the whole chat node and deliver the valid entries', () => {
    const onData = jest.fn();
    subscribeTyping('G1', onData, jest.fn());

    mockListeners.get('typing/G1')?.({
      val: () => ({
        ana: { startedAt: 1, updatedAt: 2 },
        bia: { updatedAt: 2 },
      }),
    });

    expect(onData).toHaveBeenCalledWith({ ana: { startedAt: 1, updatedAt: 2 } });
  });
});

describe('parseTypingEntries', () => {
  it('should return no entries for an empty node', () => {
    expect(parseTypingEntries(null)).toEqual({});
    expect(parseTypingEntries('oops')).toEqual({});
  });

  it('should ignore entries with text values or missing fields', () => {
    expect(
      parseTypingEntries({
        ana: { startedAt: 'x', updatedAt: 2 },
        bia: { startedAt: 1, updatedAt: 2 },
      }),
    ).toEqual({ bia: { startedAt: 1, updatedAt: 2 } });
  });
});
