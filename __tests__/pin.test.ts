// Fixar conversas (STEP-PIN-01, FR-PIN-001 a 003, BR-PIN-002 a 007): estado,
// fixadas do topo (limite de 3), ordem da lista, textos, W51 e menus do chat.
import { groupChatMenuItems } from '../src/hooks/useGroupChatMenu';
import { listedConversationSearchFields } from '../src/lib/conversation-list';
import {
  hasPin,
  pinDecision,
  pinMenuAction,
  pinnedFirst,
  visiblePinnedIds,
  withPinFlags,
  withPinnedSuffix,
  withShownPins,
} from '../src/lib/pin';
import { pinChat, unpinChat } from '../src/modules/chat/pin.service';

const mockSet = jest.fn(
  async (_path: string, _value: unknown): Promise<void> => undefined,
);
const mockRemove = jest.fn(async (_path: string): Promise<void> => undefined);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  set: (path: string, value: unknown) => mockSet(path, value),
  remove: (path: string) => mockRemove(path),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const noop = () => undefined;
const summary = (
  id: string,
  updatedAt: number,
  extra: { pinnedAt?: number; archivedAt?: number; clearedAt?: number } = {},
) => ({ id, updatedAt, ...extra });

describe('hasPin (BR-PIN-002)', () => {
  it('should be pinned while pinnedAt exists and it is not archived', () => {
    expect(hasPin({ pinnedAt: 5 })).toBe(true);
  });

  it('should not be pinned when archived by an old app that kept pinnedAt', () => {
    expect(hasPin({ pinnedAt: 5, archivedAt: 6 })).toBe(false);
  });

  it('should not be pinned without pinnedAt', () => {
    expect(hasPin({})).toBe(false);
  });
});

describe('visiblePinnedIds (BR-PIN-003, BR-PIN-004)', () => {
  it('should put the last pinned first', () => {
    expect(
      visiblePinnedIds([
        summary('ana', 1, { pinnedAt: 1000 }),
        summary('bruno', 2, { pinnedAt: 1005 }),
        summary('carla', 3),
      ]),
    ).toEqual(['bruno', 'ana']);
  });

  it('should keep only the 3 most recently pinned when there are more (two devices)', () => {
    expect(
      visiblePinnedIds([
        summary('a', 1, { pinnedAt: 1 }),
        summary('b', 1, { pinnedAt: 2 }),
        summary('c', 1, { pinnedAt: 3 }),
        summary('d', 1, { pinnedAt: 4 }),
        summary('e', 1, { pinnedAt: 5 }),
      ]),
    ).toEqual(['e', 'd', 'c']);
  });

  it('should leave out an archived conversation with pinnedAt', () => {
    expect(
      visiblePinnedIds([summary('a', 1, { pinnedAt: 1, archivedAt: 2 })]),
    ).toEqual([]);
  });
});

describe('pinnedFirst (FR-PIN-002 example)', () => {
  it('should show Bruno, Ana and then the others by last message', () => {
    const byLastMessage = [
      summary('carla', 30),
      summary('ana', 20, { pinnedAt: 1000 }),
      summary('davi', 15),
      summary('bruno', 10, { pinnedAt: 1005 }),
    ];

    expect(
      pinnedFirst(byLastMessage, ['bruno', 'ana']).map(item => item.id),
    ).toEqual(['bruno', 'ana', 'carla', 'davi']);
  });

  it('should keep a pinned conversation in place when it gets a new message', () => {
    const afterMessageToAna = [
      summary('ana', 40, { pinnedAt: 1000 }),
      summary('carla', 30),
      summary('bruno', 10, { pinnedAt: 1005 }),
    ];

    expect(
      pinnedFirst(afterMessageToAna, ['bruno', 'ana']).map(item => item.id),
    ).toEqual(['bruno', 'ana', 'carla']);
  });

  it('should keep the order of today without pinned conversations', () => {
    const list = [summary('carla', 30), summary('davi', 15)];

    expect(pinnedFirst(list, [])).toEqual(list);
  });
});

describe('withPinFlags', () => {
  it('should flag the pinned conversations of the top', () => {
    const { data, pinnedIds } = withPinFlags([
      summary('ana', 20, { pinnedAt: 1000 }),
      summary('carla', 30),
    ]);

    expect(pinnedIds).toEqual(['ana']);
    expect(data.map(item => [item.id, item.isPinned])).toEqual([
      ['ana', true],
      ['carla', false],
    ]);
  });

  it('should keep a pinned conversation cleared without a new message (Q-PIN-4 = A)', () => {
    const { data } = withPinFlags([
      summary('ana', 20, { pinnedAt: 1000, clearedAt: 25 }),
    ]);

    expect(data).toEqual([
      expect.objectContaining({ id: 'ana', isPinned: true, isCleared: true }),
    ]);
  });

  it('should hide a cleared pinned conversation once it is unpinned before a new message (FR-PIN-003, FR-MSG-006)', () => {
    const clearedPinned = summary('ana', 20, { pinnedAt: 1000, clearedAt: 25 });
    const afterUnpin = { ...clearedPinned, pinnedAt: undefined };

    expect(withPinFlags([clearedPinned]).data).toHaveLength(1);
    expect(withPinFlags([afterUnpin]).data).toEqual([]);
  });

  it('should still hide a cleared conversation that is not pinned (W19)', () => {
    expect(withPinFlags([summary('carla', 20, { clearedAt: 25 })]).data).toEqual(
      [],
    );
  });
});

describe('withShownPins', () => {
  it('should show the previous pinnedAt while the write is pending', () => {
    const [shown] = withShownPins(
      [summary('ana', 1, { pinnedAt: 99 })],
      new Map([['ana', { pinnedAt: undefined }]]),
    );

    expect(shown?.pinnedAt).toBeUndefined();
  });

  it('should show a conversation being archived as not archived yet', () => {
    const [shown] = withShownPins(
      [summary('ana', 1, { archivedAt: 50 })],
      new Map(),
      new Map([['ana', false]]),
    );

    expect(shown?.archivedAt).toBeUndefined();
  });
});

describe('pinDecision (BR-PIN-003, Q-PIN-3 = A)', () => {
  it('should pin with fewer than 3 pinned', () => {
    expect(pinDecision(false, 2)).toBe('pin');
  });

  it('should refuse a fourth pinned conversation', () => {
    expect(pinDecision(false, 3)).toBe('limit');
  });

  it('should always unpin a pinned conversation', () => {
    expect(pinDecision(true, 3)).toBe('unpin');
  });
});

describe('texts (BR-PIN-007)', () => {
  it('should offer "Fixar" and "Desafixar" with the pin icon', () => {
    expect(pinMenuAction(false)).toEqual({ label: 'Fixar', icon: 'pin-outline' });
    expect(pinMenuAction(true)).toEqual({
      label: 'Desafixar',
      icon: 'pin-outline',
    });
  });

  it('should add ", fixada" to the label of a pinned conversation', () => {
    expect(withPinnedSuffix('Ana, oi', true)).toBe('Ana, oi, fixada');
    expect(withPinnedSuffix('Ana, oi', false)).toBe('Ana, oi');
  });
});

describe('W51', () => {
  it('should pin with the server time in my summary', async () => {
    await pinChat('me', 'G1');

    expect(mockSet).toHaveBeenCalledWith('conversations/me/G1/pinnedAt', 'TS');
  });

  it('should unpin by removing pinnedAt', async () => {
    await unpinChat('me', 'ana_me');

    expect(mockRemove).toHaveBeenCalledWith('conversations/me/ana_me/pinnedAt');
  });
});

describe('groupChatMenuItems with pin (design fase 6 §3)', () => {
  it('should place "Fixar" after "Dados do grupo" and before "Silenciar"', () => {
    const items = groupChatMenuItems({
      onOpenInfo: noop,
      onTogglePin: noop,
      onToggleMute: noop,
      onLeave: noop,
      onClear: noop,
    });

    expect(items.map(item => item.label)).toEqual([
      'Dados do grupo',
      'Fixar',
      'Silenciar',
      'Sair do grupo',
      'Apagar conversa',
    ]);
  });

  it('should offer "Desafixar" in a pinned group', () => {
    const items = groupChatMenuItems({ onTogglePin: noop, isPinned: true });

    expect(items.map(item => item.label)).toEqual(['Desafixar']);
  });
});

describe('search of a cleared pinned conversation', () => {
  it('should search only by the name, without the old preview', () => {
    expect(
      listedConversationSearchFields({
        kind: 'group',
        name: 'Projeto',
        preview: { text: 'texto antigo' },
        isCleared: true,
      }),
    ).toEqual(['Projeto']);
  });
});
