import {
  chatDisplayName,
  createPublicNamesTracker,
  sortByName,
  withPublicNames,
  type PublicNames,
} from '../src/lib/public-names';

const contacts = [
  { id: 'bia', name: 'Bia' },
  { id: 'caio', name: 'Caio' },
];
const idOf = (item: { id: string }) => item.id;

describe('withPublicNames (BR-PRF-003)', () => {
  it('should show the public profile name when it arrived', () => {
    const names = new Map([['bia', 'Beatriz']]);
    expect(withPublicNames(contacts, names, idOf)).toEqual([
      { id: 'bia', name: 'Beatriz' },
      { id: 'caio', name: 'Caio' },
    ]);
  });

  it('should keep the copy while loading or when it cannot be read', () => {
    expect(withPublicNames(contacts, new Map(), idOf)).toEqual(contacts);
  });

  it('should fill a sent request that has no copied name', () => {
    const sent = [
      { id: 'bia', email: 'bia@example.com' } as { id: string; name?: string },
    ];
    const [request] = withPublicNames(sent, new Map([['bia', 'Bia']]), idOf);
    expect(request?.name).toBe('Bia');
  });
});

describe('sortByName', () => {
  it('should sort by the displayed name, so a renamed contact moves', () => {
    const names = new Map([['bia', 'Zélia']]);
    expect(
      sortByName(withPublicNames(contacts, names, idOf)).map(idOf),
    ).toEqual(['caio', 'bia']);
  });
});

describe('chatDisplayName', () => {
  const base = {
    openedWith: 'Bia (cópia)',
    summaryName: 'Bia do resumo',
    publicName: 'Beatriz',
  };

  it('should show the public profile name in an open chat', () => {
    expect(chatDisplayName({ ...base, isReadOnly: false })).toBe('Beatriz');
  });

  it('should fall back to the name the chat was opened with', () => {
    expect(
      chatDisplayName({ ...base, isReadOnly: false, publicName: undefined }),
    ).toBe('Bia (cópia)');
  });

  it('should always show the summary name in a read-only chat (BR-PRF-005)', () => {
    expect(chatDisplayName({ ...base, isReadOnly: true })).toBe(
      'Bia do resumo',
    );
  });

  it('should fall back to the opened name when the summary has no name', () => {
    expect(
      chatDisplayName({ ...base, isReadOnly: true, summaryName: '' }),
    ).toBe('Bia (cópia)');
  });
});

describe('createPublicNamesTracker', () => {
  type Handlers = {
    onName: (name: string | null) => void;
    onError: (error: Error) => void;
    stop: jest.Mock;
  };

  const setUp = () => {
    const listeners = new Map<string, Handlers[]>();
    const subscribe = jest.fn(
      (
        uid: string,
        onName: Handlers['onName'],
        onError: Handlers['onError'],
      ) => {
        const stop = jest.fn();
        listeners.set(uid, [
          ...(listeners.get(uid) ?? []),
          { onName, onError, stop },
        ]);
        return stop;
      },
    );
    let latest: PublicNames = new Map();
    const tracker = createPublicNamesTracker(subscribe, names => {
      latest = names;
    });
    const last = (uid: string) => listeners.get(uid)?.at(-1) as Handlers;
    return { tracker, subscribe, last, names: () => latest };
  };

  it('should listen once per person', () => {
    const { tracker, subscribe } = setUp();
    tracker.track(['bia', 'caio']);
    tracker.track(['bia', 'caio']);
    expect(subscribe).toHaveBeenCalledTimes(2);
  });

  it('should publish the names as they arrive and change', () => {
    const { tracker, last, names } = setUp();
    tracker.track(['bia']);
    last('bia').onName('Bia');
    expect(names().get('bia')).toBe('Bia');
    last('bia').onName('Beatriz');
    expect(names().get('bia')).toBe('Beatriz');
  });

  it('should stop listening to who left the list and forget the name', () => {
    const { tracker, last, names } = setUp();
    tracker.track(['bia']);
    last('bia').onName('Bia');
    tracker.track([]);
    expect(last('bia').stop).toHaveBeenCalled();
    expect(names().has('bia')).toBe(false);
  });

  it('should fall back to the copy and listen again on the next change after a denied read', () => {
    const { tracker, subscribe, last, names } = setUp();
    tracker.track(['bia']);
    last('bia').onError(new Error('permission_denied'));
    expect(names().has('bia')).toBe(false);

    // Ex.: o pedido foi aceito e a lista mudou.
    tracker.track(['bia', 'caio']);
    expect(subscribe.mock.calls.filter(([uid]) => uid === 'bia')).toHaveLength(
      2,
    );
  });

  it('should stop every listener', () => {
    const { tracker, last } = setUp();
    tracker.track(['bia', 'caio']);
    tracker.stop();
    expect(last('bia').stop).toHaveBeenCalled();
    expect(last('caio').stop).toHaveBeenCalled();
  });
});
