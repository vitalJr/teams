import {
  createTypingSender,
  nextHideAt,
  nextTypingSightings,
  typingLabel,
  typingSpokenText,
  visibleTypers,
  type TypingWrites,
} from '../src/lib/typing';

const permissionDenied = () =>
  Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' });

describe('typingLabel (BR-PRS-007)', () => {
  it('should return null when nobody is typing', () => {
    expect(typingLabel([], true)).toBeNull();
    expect(typingLabel([], false)).toBeNull();
  });

  it('should say only "digitando…" in a 1:1 chat', () => {
    expect(typingLabel(['Bia'], false)).toBe('digitando…');
  });

  it('should name the only member typing in a group', () => {
    expect(typingLabel(['Ana Souza'], true)).toBe('Ana Souza está digitando…');
  });

  it('should name two members in the given order', () => {
    expect(typingLabel(['Ana', 'Bruno'], true)).toBe(
      'Ana e Bruno estão digitando…',
    );
  });

  it('should count 3 or more members', () => {
    expect(typingLabel(['Ana', 'Bruno', 'Carla'], true)).toBe(
      '3 pessoas estão digitando…',
    );
    expect(typingLabel(['A1', 'A2', 'A3', 'A4', 'A5'], true)).toBe(
      '5 pessoas estão digitando…',
    );
  });

  it('should use the fallback name like the messages (BR-GRP-015)', () => {
    expect(typingLabel(['Membro do grupo'], true)).toBe(
      'Membro do grupo está digitando…',
    );
  });
});

describe('typingSpokenText', () => {
  it('should drop the trailing ellipsis for the screen reader', () => {
    expect(typingSpokenText('Ana está digitando…')).toBe('Ana está digitando');
    expect(typingSpokenText('digitando…')).toBe('digitando');
  });
});

describe('nextTypingSightings (BR-PRS-003)', () => {
  it('should show a fresh entry on the first value only for what is left of 5 s, by the server clock', () => {
    // Servidor 1 s à frente; a entrada foi atualizada 2 s antes do "agora" do servidor.
    const sightings = nextTypingSightings(
      null,
      { bia: { startedAt: 9000, updatedAt: 9000 } },
      10000,
      1000,
    );

    expect(sightings.get('bia')?.hideAt).toBe(13000);
  });

  it('should hide on the first value an entry older than 5 s (device that dropped before onDisconnect)', () => {
    const sightings = nextTypingSightings(
      null,
      { bia: { startedAt: 1000, updatedAt: 1000 } },
      10000,
      0,
    );

    expect(visibleTypers(sightings, 10000, 'ana')).toEqual([]);
  });

  it('should count a renewed entry as typing now, for 5 s on the local clock', () => {
    const first = nextTypingSightings(
      null,
      { bia: { startedAt: 1000, updatedAt: 1000 } },
      10000,
      0,
    );
    const renewed = nextTypingSightings(
      first,
      { bia: { startedAt: 1000, updatedAt: 99999 } },
      11000,
      0,
    );

    expect(renewed.get('bia')?.hideAt).toBe(16000);
  });

  it('should keep the hide time of an entry that did not change', () => {
    const first = nextTypingSightings(
      null,
      { bia: { startedAt: 9000, updatedAt: 9000 } },
      10000,
      0,
    );
    const next = nextTypingSightings(
      first,
      {
        bia: { startedAt: 9000, updatedAt: 9000 },
        caio: { startedAt: 12000, updatedAt: 12000 },
      },
      12000,
      0,
    );

    expect(next.get('bia')?.hideAt).toBe(14000);
    expect(next.get('caio')?.hideAt).toBe(17000);
  });

  it('should forget a removed entry (sent, stopped or disconnected)', () => {
    const first = nextTypingSightings(
      null,
      { bia: { startedAt: 9000, updatedAt: 9000 } },
      10000,
      0,
    );

    expect(nextTypingSightings(first, {}, 10500, 0).size).toBe(0);
  });
});

describe('visibleTypers', () => {
  const sightings = new Map([
    ['bruno', { startedAt: 300, updatedAt: 900, hideAt: 6000 }],
    ['ana', { startedAt: 100, updatedAt: 900, hideAt: 6000 }],
    ['me', { startedAt: 50, updatedAt: 900, hideAt: 6000 }],
    ['carla', { startedAt: 200, updatedAt: 100, hideAt: 4000 }],
  ]);

  it('should leave me out and order by who started first (S-PRS-3)', () => {
    expect(visibleTypers(sightings, 3000, 'me')).toEqual([
      'ana',
      'carla',
      'bruno',
    ]);
  });

  it('should drop entries past their hide time', () => {
    expect(visibleTypers(sightings, 4000, 'me')).toEqual(['ana', 'bruno']);
  });

  it('should show only allowed members (active members of the group)', () => {
    expect(
      visibleTypers(sightings, 3000, 'me', typerUid => typerUid !== 'ana'),
    ).toEqual(['carla', 'bruno']);
  });
});

describe('nextHideAt', () => {
  it('should return the next hide time still in the future', () => {
    const sightings = new Map([
      ['ana', { startedAt: 1, updatedAt: 1, hideAt: 4000 }],
      ['bia', { startedAt: 1, updatedAt: 1, hideAt: 6000 }],
    ]);

    expect(nextHideAt(sightings, 3000)).toBe(4000);
    expect(nextHideAt(sightings, 5000)).toBe(6000);
    expect(nextHideAt(sightings, 7000)).toBeNull();
  });
});

describe('createTypingSender (W27, 1 write every 3 s)', () => {
  let clock: number;
  let calls: string[];
  let writes: TypingWrites;

  const flush = async () => {
    for (let step = 0; step < 20; step += 1) {
      await Promise.resolve();
    }
  };
  const advance = async (ms: number) => {
    clock += ms;
    jest.advanceTimersByTime(ms);
    await flush();
  };

  beforeEach(() => {
    jest.useFakeTimers();
    clock = 0;
    calls = [];
    writes = {
      start: jest.fn(async () => {
        calls.push('start');
      }),
      renew: jest.fn(async () => {
        calls.push('renew');
      }),
      stop: jest.fn(async () => {
        calls.push('stop');
      }),
    };
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const newSender = () => createTypingSender(writes, () => clock);

  it('should start on the first change with text', async () => {
    newSender().onTextChange('o');
    await flush();

    expect(calls).toEqual(['start']);
  });

  it('should not write again within 3 s while typing', async () => {
    const sender = newSender();
    sender.onTextChange('o');
    await advance(1000);
    sender.onTextChange('oi');
    await advance(1999);
    sender.onTextChange('oi ');
    await flush();

    expect(calls).toEqual(['start']);
  });

  it('should renew at most once every 3 s while the text keeps changing', async () => {
    const sender = newSender();
    let text = '';
    for (let elapsed = 0; elapsed <= 9000; elapsed += 500) {
      text += 'a';
      sender.onTextChange(text);
      await advance(500);
    }

    expect(calls).toEqual(['start', 'renew', 'renew', 'renew']);
  });

  it('should stop after 5 s without changes', async () => {
    const sender = newSender();
    sender.onTextChange('oi');
    await advance(4999);
    expect(calls).toEqual(['start']);
    await advance(1);

    expect(calls).toEqual(['start', 'stop']);
  });

  it('should stop when the field becomes empty', async () => {
    const sender = newSender();
    sender.onTextChange('oi');
    sender.onTextChange('');
    await flush();

    expect(calls).toEqual(['start', 'stop']);
  });

  it('should treat only spaces as an empty field', async () => {
    newSender().onTextChange('   ');
    await flush();

    expect(calls).toEqual([]);
  });

  it('should not write anything when stopped without typing', async () => {
    newSender().stop();
    await flush();

    expect(calls).toEqual([]);
  });

  it('should start again after stopping', async () => {
    const sender = newSender();
    sender.onTextChange('oi');
    sender.stop();
    sender.onTextChange('oi!');
    await flush();

    expect(calls).toEqual(['start', 'stop', 'start']);
  });

  it('should never let a stop run before the start that came first', async () => {
    let finishStart = () => {};
    writes.start = jest.fn(
      () =>
        new Promise<void>(resolve => {
          finishStart = () => {
            calls.push('start');
            resolve();
          };
        }),
    );
    const sender = newSender();
    sender.onTextChange('o');
    sender.stop();
    await flush();
    expect(calls).toEqual([]);
    finishStart();
    await flush();

    expect(calls).toEqual(['start', 'stop']);
  });

  it('should stop silently and write no more after a permission denial', async () => {
    writes.start = jest.fn(async () => {
      calls.push('start');
      throw permissionDenied();
    });
    const sender = newSender();
    sender.onTextChange('o');
    await flush();
    sender.onTextChange('oi');
    await advance(6000);
    sender.onTextChange('oi!');
    await flush();

    expect(calls).toEqual(['start']);
  });

  it('should keep trying after a failure that is not a denial', async () => {
    writes.start = jest
      .fn()
      .mockImplementationOnce(async () => {
        calls.push('start-failed');
        throw new Error('network');
      })
      .mockImplementation(async () => {
        calls.push('start');
      });
    const sender = newSender();
    sender.onTextChange('o');
    await flush();
    sender.onTextChange('');
    sender.onTextChange('o');
    await flush();

    expect(calls).toEqual(['start-failed', 'stop', 'start']);
  });
});
