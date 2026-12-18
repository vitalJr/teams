import {
  chatDisplayName,
  createPublicProfilesTracker,
  sortByName,
  withPublicProfiles,
  type PublicPeople,
  type PublicPerson,
} from '../src/lib/public-profiles';

const contacts = [
  { id: 'bia', name: 'Bia' },
  { id: 'caio', name: 'Caio' },
];
const idOf = (item: { id: string }) => item.id;

describe('withPublicProfiles (BR-PRF-003)', () => {
  it('should show the public profile name when it arrived', () => {
    const names = new Map([['bia', { name: 'Beatriz' }]]);
    expect(withPublicProfiles(contacts, names, idOf)).toEqual([
      { id: 'bia', name: 'Beatriz', photo: undefined },
      { id: 'caio', name: 'Caio' },
    ]);
  });

  it('should add the photo of the public profile (STEP-PRF-02)', () => {
    const people = new Map([
      ['bia', { name: 'Bia', photo: 'data:image/jpeg;base64,AAAA' }],
    ]);
    expect(withPublicProfiles(contacts, people, idOf)[0]?.photo).toBe(
      'data:image/jpeg;base64,AAAA',
    );
  });

  it('should keep the copy while loading or when it cannot be read', () => {
    expect(withPublicProfiles(contacts, new Map(), idOf)).toEqual(contacts);
  });

  it('should fill a sent request that has no copied name', () => {
    const sent = [
      { id: 'bia', email: 'bia@example.com' } as { id: string; name?: string },
    ];
    const [request] = withPublicProfiles(
      sent,
      new Map([['bia', { name: 'Bia' }]]),
      idOf,
    );
    expect(request?.name).toBe('Bia');
  });
});

describe('sortByName', () => {
  it('should sort by the displayed name, so a renamed contact moves', () => {
    const names = new Map([['bia', { name: 'Zélia' }]]);
    expect(
      sortByName(withPublicProfiles(contacts, names, idOf)).map(idOf),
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

describe('createPublicProfilesTracker', () => {
  type Handlers = {
    onName: (person: PublicPerson | null) => void;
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
    let latest: PublicPeople = new Map();
    const tracker = createPublicProfilesTracker(subscribe, people => {
      latest = people;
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
    last('bia').onName({ name: 'Bia' });
    expect(names().get('bia')?.name).toBe('Bia');
    last('bia').onName({ name: 'Beatriz' });
    expect(names().get('bia')?.name).toBe('Beatriz');
  });

  it('should publish a new photo of the same person (BR-PRF-014)', () => {
    const { tracker, last, names } = setUp();
    tracker.track(['bia']);
    last('bia').onName({ name: 'Bia' });
    const before = names();
    last('bia').onName({ name: 'Bia' });
    expect(names()).toBe(before);
    last('bia').onName({ name: 'Bia', photo: 'data:image/jpeg;base64,AAAA' });
    expect(names().get('bia')?.photo).toBe('data:image/jpeg;base64,AAAA');
  });

  it('should stop listening to who left the list and forget the name', () => {
    const { tracker, last, names } = setUp();
    tracker.track(['bia']);
    last('bia').onName({ name: 'Bia' });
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
