// Silenciar conversa (STEP-MUT-01, FR-MUT-001, BR-MUT-002, BR-MUT-007):
// estado, textos do menu, rótulo acessível, W50 e ordem dos menus do chat.
import { groupChatMenuItems } from '../src/hooks/useGroupChatMenu';
import {
  isMuted,
  muteMenuAction,
  withMutedSuffix,
} from '../src/lib/mute';
import { muteChat, unmuteChat } from '../src/modules/chat/mute.service';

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

describe('isMuted (BR-MUT-002)', () => {
  it('should be muted while mutedAt exists', () => {
    expect(isMuted({ mutedAt: 10 })).toBe(true);
  });

  it('should not be muted without mutedAt', () => {
    expect(isMuted({})).toBe(false);
  });
});

describe('muteMenuAction (BR-MUT-007)', () => {
  it('should offer "Silenciar" on a conversation that is not muted', () => {
    expect(muteMenuAction(false)).toEqual({
      label: 'Silenciar',
      icon: 'notifications-off-outline',
    });
  });

  it('should offer "Reativar avisos" on a muted conversation', () => {
    expect(muteMenuAction(true)).toEqual({
      label: 'Reativar avisos',
      icon: 'notifications-outline',
    });
  });
});

describe('withMutedSuffix (BR-MUT-007)', () => {
  it('should add ", silenciada" to the label of a muted conversation', () => {
    expect(withMutedSuffix('Bruno, 4 não lidas, oi, 08:40', true)).toBe(
      'Bruno, 4 não lidas, oi, 08:40, silenciada',
    );
  });

  it('should keep the label of a conversation that is not muted', () => {
    expect(withMutedSuffix('Bruno, oi', false)).toBe('Bruno, oi');
  });
});

describe('W50', () => {
  it('should mute with the server time in my summary', async () => {
    await muteChat('me', 'G1');

    expect(mockSet).toHaveBeenCalledWith('conversations/me/G1/mutedAt', 'TS');
  });

  it('should reactivate the notices by removing mutedAt', async () => {
    await unmuteChat('me', 'ana_me');

    expect(mockRemove).toHaveBeenCalledWith(
      'conversations/me/ana_me/mutedAt',
    );
  });
});

describe('groupChatMenuItems with mute (design fase 6 §3)', () => {
  it('should place "Silenciar" after "Dados do grupo" and before "Sair do grupo"', () => {
    const items = groupChatMenuItems({
      onOpenInfo: noop,
      onToggleMute: noop,
      onLeave: noop,
      onClear: noop,
    });

    expect(items.map(item => item.label)).toEqual([
      'Dados do grupo',
      'Silenciar',
      'Sair do grupo',
      'Apagar conversa',
    ]);
    expect(items[1]?.isDestructive).toBeFalsy();
  });

  it('should offer "Reativar avisos" in a muted group I left', () => {
    const items = groupChatMenuItems({
      onOpenInfo: noop,
      onToggleMute: noop,
      isMuted: true,
      onClear: noop,
    });

    expect(items.map(item => item.label)).toEqual([
      'Dados do grupo',
      'Reativar avisos',
      'Apagar conversa',
    ]);
  });

  it('should not offer "Silenciar" while the summary is not loaded', () => {
    const items = groupChatMenuItems({ onOpenInfo: noop });

    expect(items.map(item => item.label)).toEqual(['Dados do grupo']);
  });
});
