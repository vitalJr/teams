// Fixar e desafixar (STEP-PIN-01, W51, FR-PIN-001, BR-PIN-003, BR-PIN-007):
// limite de 3, conexão no toque, anúncio só falado, falhas, estado mostrado
// até o servidor confirmar, "Fixar" no chat e a ordem do menu ao segurar.
import React, { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot, type Root } from 'test-renderer';
import { useConversationMenu } from '../src/hooks/useConversationMenu';
import {
  useChatPin,
  useConversationPin,
  usePendingPin,
} from '../src/hooks/useConversationPin';

let mockIsConnected = true;
const mockShowSnackbar = jest.fn();
const mockPinChat = jest.fn();
const mockUnpinChat = jest.fn();
const mockSubscribePinStates = jest.fn();
const mockConfirmClear = jest.fn();

jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/modules/chat/pin.service', () => ({
  pinChat: (...args: unknown[]) => mockPinChat(...args),
  unpinChat: (...args: unknown[]) => mockUnpinChat(...args),
}));
jest.mock('../src/modules/chat/chat.service', () => ({
  subscribeChatPinStates: (...args: unknown[]) => mockSubscribePinStates(...args),
}));
jest.mock('../src/modules/chat/mute.service', () => ({
  muteChat: jest.fn(),
  unmuteChat: jest.fn(),
}));
jest.mock('../src/hooks/useConversationArchive', () => ({
  ARCHIVE_TIMEOUT_MS: 10000,
  usePendingArchive: () => new Map(),
  useConversationArchive: () => ({ archive: jest.fn(), unarchive: jest.fn() }),
}));
jest.mock('../src/hooks/useClearConversation', () => ({
  useClearConversation: () => ({ confirmClear: mockConfirmClear }),
}));

let root: Root;
let probed: any;
let pinStatesListener: { onData: (states: unknown[]) => void } | undefined;

function Probe({ use }: { use: () => unknown }) {
  probed = use();
  return null;
}
const renderHook = (use: () => unknown) =>
  act(async () => root.render(<Probe use={use} />));

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  mockIsConnected = true;
  pinStatesListener = undefined;
  mockPinChat.mockResolvedValue(undefined);
  mockUnpinChat.mockResolvedValue(undefined);
  mockSubscribePinStates.mockImplementation((_uid, onData) => {
    pinStatesListener = { onData };
    return jest.fn();
  });
});

afterEach(() => {
  act(() => root.unmount());
});

const ana = { id: 'ana_me' };

describe('useConversationPin', () => {
  it('should pin and only announce "Conversa fixada." to the screen reader', async () => {
    await renderHook(useConversationPin);

    await act(() => probed.togglePin(ana, false, 2));

    expect(mockPinChat).toHaveBeenCalledWith('me', 'ana_me');
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Conversa fixada.',
    );
    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });

  it('should unpin and announce "Conversa desafixada."', async () => {
    await renderHook(useConversationPin);

    await act(() => probed.togglePin({ id: 'G1', pinnedAt: 5 }, true, 3));

    expect(mockUnpinChat).toHaveBeenCalledWith('me', 'G1');
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Conversa desafixada.',
    );
  });

  it('should refuse a fourth pinned conversation and write nothing (Q-PIN-3 = A)', async () => {
    await renderHook(useConversationPin);

    await act(() => probed.togglePin(ana, false, 3));

    expect(mockPinChat).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Você pode fixar até 3 conversas.',
      icon: 'information-circle-outline',
    });
  });

  it('should change nothing and say there is no connection when offline', async () => {
    mockIsConnected = false;
    await renderHook(useConversationPin);

    await act(() => probed.togglePin(ana, false, 0));

    expect(mockPinChat).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });

  it('should show the pin failure when the write is denied', async () => {
    mockPinChat.mockRejectedValue(new Error('PERMISSION_DENIED'));
    await renderHook(useConversationPin);

    await act(() => probed.togglePin(ana, false, 0));

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível fixar a conversa. Tente de novo.',
    });
  });

  it('should show the unpin failure when the write fails', async () => {
    mockUnpinChat.mockRejectedValue(new Error('failed'));
    await renderHook(useConversationPin);

    await act(() => probed.togglePin({ id: 'G1', pinnedAt: 5 }, true, 1));

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível desafixar a conversa. Tente de novo.',
    });
  });

  it('should keep the previous pinnedAt shown until the server confirms', async () => {
    let confirm: () => void = () => undefined;
    mockUnpinChat.mockReturnValue(
      new Promise<void>(resolve => {
        confirm = resolve;
      }),
    );
    await renderHook(() => ({ ...useConversationPin(), pending: usePendingPin() }));

    let writing: Promise<void> = Promise.resolve();
    await act(async () => {
      writing = probed.togglePin({ id: 'G1', pinnedAt: 5 }, true, 1);
    });
    expect(probed.pending.get('G1')).toEqual({ pinnedAt: 5 });

    await act(async () => {
      confirm();
      await writing;
    });
    expect(probed.pending.has('G1')).toBe(false);
  });
});

describe('useChatPin', () => {
  it('should not offer "Fixar" while the summaries are loading', async () => {
    await renderHook(() => useChatPin('ana_me'));

    expect(probed.onTogglePin).toBeUndefined();
  });

  it('should not offer "Fixar" without the summary of this chat', async () => {
    await renderHook(() => useChatPin('ana_me'));
    await act(async () => pinStatesListener?.onData([{ id: 'G1' }]));

    expect(probed.onTogglePin).toBeUndefined();
  });

  it('should not offer "Fixar" in an archived conversation (Q-PIN-2 = A)', async () => {
    await renderHook(() => useChatPin('ana_me'));
    await act(async () => pinStatesListener?.onData([{ id: 'ana_me', archivedAt: 5 }]));

    expect(probed.onTogglePin).toBeUndefined();
  });

  it('should show a pinned chat and unpin it', async () => {
    await renderHook(() => useChatPin('ana_me'));
    await act(async () => pinStatesListener?.onData([{ id: 'ana_me', pinnedAt: 5 }]));

    expect(probed.isPinned).toBe(true);
    await act(() => probed.onTogglePin());

    expect(mockUnpinChat).toHaveBeenCalledWith('me', 'ana_me');
  });

  it('should refuse pinning from the chat with 3 pinned already', async () => {
    await renderHook(() => useChatPin('ana_me'));
    await act(async () =>
      pinStatesListener?.onData([
        { id: 'ana_me' },
        { id: 'a', pinnedAt: 1 },
        { id: 'b', pinnedAt: 2 },
        { id: 'c', pinnedAt: 3 },
      ]),
    );

    await act(() => probed.onTogglePin());

    expect(mockPinChat).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Você pode fixar até 3 conversas.' }),
    );
  });
});

describe('useConversationMenu with pin (design fase 6 §3)', () => {
  const conversation = { id: 'ana_me', name: 'Ana', updatedAt: 1 };

  it('should offer "Desafixar" first on a pinned conversation of the main list', async () => {
    await renderHook(() => useConversationMenu('main', 1));
    await act(async () =>
      probed.open({ ...conversation, pinnedAt: 5, isPinned: true }),
    );

    expect(probed.sheet.items.map((item: any) => item.label)).toEqual([
      'Desafixar',
      'Silenciar',
      'Arquivar',
      'Apagar conversa',
    ]);
  });

  it('should not offer "Fixar" in Arquivadas', async () => {
    await renderHook(() => useConversationMenu('archived'));

    expect(
      probed.actionsFor(conversation).map((action: any) => action.label),
    ).toEqual(['Silenciar', 'Desarquivar', 'Apagar conversa']);
  });

  it('should refuse "Fixar" with 3 pinned in the list', async () => {
    await renderHook(() => useConversationMenu('main', 3));
    await act(async () => probed.open(conversation));

    await act(() => probed.sheet.items[0].onPress());

    expect(mockPinChat).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Você pode fixar até 3 conversas.' }),
    );
  });

  it('should tell "Apagar conversa" in Arquivadas to remove pinnedAt too (BR-PIN-006)', async () => {
    await renderHook(() => useConversationMenu('archived'));
    await act(async () => probed.open({ ...conversation, archivedAt: 5 }));

    await act(async () => probed.sheet.items[2].onPress());

    expect(mockConfirmClear).toHaveBeenCalledWith('ana_me', { wasArchived: true });
  });

  it('should keep the pin when "Apagar conversa" is used in the main list (Q-PIN-4 = A)', async () => {
    await renderHook(() => useConversationMenu('main', 1));
    await act(async () => probed.open({ ...conversation, pinnedAt: 5, isPinned: true }));

    await act(async () => probed.sheet.items[3].onPress());

    expect(mockConfirmClear).toHaveBeenCalledWith('ana_me', { wasArchived: false });
  });

  it('should pin when "Fixar" is pressed with fewer than 3 pinned', async () => {
    await renderHook(() => useConversationMenu('main', 2));
    await act(async () => probed.open(conversation));

    await act(() => probed.sheet.items[0].onPress());

    expect(mockPinChat).toHaveBeenCalledWith('me', 'ana_me');
  });
});
