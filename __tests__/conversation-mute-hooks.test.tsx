// Silenciar e reativar avisos (STEP-MUT-01, W50, FR-MUT-001, BR-MUT-007):
// conexão no toque, confirmações sem "Desfazer", falhas, estado mostrado até o
// servidor confirmar e a ordem do menu ao segurar a conversa.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useConversationMenu } from '../src/hooks/useConversationMenu';
import {
  useChatMute,
  useConversationMute,
  useShownMuted,
} from '../src/hooks/useConversationMute';

let mockIsConnected = true;
const mockShowSnackbar = jest.fn();
const mockMuteChat = jest.fn();
const mockUnmuteChat = jest.fn();

jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/modules/chat/mute.service', () => ({
  muteChat: (...args: unknown[]) => mockMuteChat(...args),
  unmuteChat: (...args: unknown[]) => mockUnmuteChat(...args),
}));
jest.mock('../src/hooks/useConversationArchive', () => ({
  ARCHIVE_TIMEOUT_MS: 10000,
  useConversationArchive: () => ({ archive: jest.fn(), unarchive: jest.fn() }),
}));
jest.mock('../src/hooks/useConversationPin', () => ({
  useConversationPin: () => ({ togglePin: jest.fn() }),
}));
jest.mock('../src/hooks/useClearConversation', () => ({
  useClearConversation: () => ({ confirmClear: jest.fn() }),
}));

let root: Root;
let probed: any;

function Probe({ use }: { use: () => unknown }) {
  probed = use();
  return null;
}
const renderHook = (use: () => unknown) =>
  act(async () => root.render(<Probe use={use} />));

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockIsConnected = true;
  mockMuteChat.mockResolvedValue(undefined);
  mockUnmuteChat.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => root.unmount());
});

describe('useConversationMute', () => {
  it('should mute and show "Conversa silenciada." without "Desfazer"', async () => {
    await renderHook(useConversationMute);

    await act(() => probed.toggleMute('ana_me', false));

    expect(mockMuteChat).toHaveBeenCalledWith('me', 'ana_me');
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Conversa silenciada.',
    });
  });

  it('should reactivate and show "Avisos reativados."', async () => {
    await renderHook(useConversationMute);

    await act(() => probed.toggleMute('G1', true));

    expect(mockUnmuteChat).toHaveBeenCalledWith('me', 'G1');
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Avisos reativados.',
    });
  });

  it('should change nothing and say there is no connection when offline', async () => {
    mockIsConnected = false;
    await renderHook(useConversationMute);

    await act(() => probed.toggleMute('ana_me', false));

    expect(mockMuteChat).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });

  it('should show the mute failure when the write is denied', async () => {
    mockMuteChat.mockRejectedValue(new Error('PERMISSION_DENIED'));
    await renderHook(useConversationMute);

    await act(() => probed.toggleMute('ana_me', false));

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível silenciar a conversa. Tente de novo.',
    });
  });

  it('should show the reactivate failure when the write fails', async () => {
    mockUnmuteChat.mockRejectedValue(new Error('failed'));
    await renderHook(useConversationMute);

    await act(() => probed.toggleMute('ana_me', true));

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível reativar os avisos. Tente de novo.',
    });
  });

  it('should keep the previous state shown until the server confirms', async () => {
    let confirm: () => void = () => undefined;
    mockMuteChat.mockReturnValue(
      new Promise<void>(resolve => {
        confirm = resolve;
      }),
    );
    await renderHook(() => ({
      ...useConversationMute(),
      // O SDK já mostra mutedAt no aparelho durante a gravação.
      shown: useShownMuted('ana_me', 99),
    }));

    let writing: Promise<void> = Promise.resolve();
    await act(async () => {
      writing = probed.toggleMute('ana_me', false);
    });
    expect(probed.shown).toBe(false);

    await act(async () => {
      confirm();
      await writing;
    });
    expect(probed.shown).toBe(true);
  });
});

describe('useChatMute', () => {
  it('should not offer the item while the summary is loading', async () => {
    await renderHook(() => useChatMute('ana_me', undefined));

    expect(probed.onToggleMute).toBeUndefined();
  });

  it('should not offer the item without a summary', async () => {
    await renderHook(() => useChatMute('ana_me', null));

    expect(probed.onToggleMute).toBeUndefined();
  });

  it('should reactivate a muted conversation from the chat', async () => {
    await renderHook(() => useChatMute('G1', { mutedAt: 5 }));

    expect(probed.isMuted).toBe(true);
    await act(() => probed.onToggleMute());

    expect(mockUnmuteChat).toHaveBeenCalledWith('me', 'G1');
  });
});

describe('useConversationMenu with mute (design fase 6 §3)', () => {
  const conversation = { id: 'ana_me', name: 'Ana', updatedAt: 1 };

  it('should list "Fixar", "Silenciar", "Arquivar" and "Apagar conversa" in the main list', async () => {
    await renderHook(() => useConversationMenu('main'));
    await act(async () => probed.open(conversation));

    expect(probed.sheet.items.map((item: any) => item.label)).toEqual([
      'Fixar',
      'Silenciar',
      'Arquivar',
      'Apagar conversa',
    ]);
  });

  it('should list "Reativar avisos", "Desarquivar" and "Apagar conversa" in Arquivadas', async () => {
    await renderHook(() => useConversationMenu('archived'));
    await act(async () => probed.open({ ...conversation, mutedAt: 5 }));

    expect(probed.sheet.items.map((item: any) => item.label)).toEqual([
      'Reativar avisos',
      'Desarquivar',
      'Apagar conversa',
    ]);
  });

  it('should give the screen reader the same actions in the same order', async () => {
    await renderHook(() => useConversationMenu('main'));

    expect(
      probed.actionsFor(conversation).map((action: any) => action.label),
    ).toEqual(['Fixar', 'Silenciar', 'Arquivar', 'Apagar conversa']);
  });

  it('should mute when "Silenciar" is pressed', async () => {
    await renderHook(() => useConversationMenu('main'));
    await act(async () => probed.open(conversation));

    await act(() => probed.sheet.items[1].onPress());

    expect(mockMuteChat).toHaveBeenCalledWith('me', 'ana_me');
  });
});
