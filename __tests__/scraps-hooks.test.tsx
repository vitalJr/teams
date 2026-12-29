// Hooks dos recados (STEP-SOC-02): lista ao vivo com "Ver mais" e autores
// escondidos (A32, BR-SOC-012), envio (FR-SOC-003), exclusão (FR-SOC-004) e
// recados que chegam com Meus recados aberta (BR-SOC-013).
import React, { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot, type Root } from 'test-renderer';
import { useArrivedScraps } from '../src/hooks/useArrivedScraps';
import { useDeleteScrap } from '../src/hooks/useDeleteScrap';
import { useScraps } from '../src/hooks/useScraps';
import { useSendScrap } from '../src/hooks/useSendScrap';
import type { Scrap } from '../src/lib/scraps';

let mockIsConnected = true;
let mockIsOffline = false;
const mockShowSnackbar = jest.fn();
const mockSubscribeLatest = jest.fn();
const mockReadOlder = jest.fn();
const mockDeleteScrap = jest.fn();
const mockSendWithChecks = jest.fn();
const mockConfirm = jest.fn();
let mockDeletedAuthors: ReadonlySet<string> = new Set();
let mockBlocked: { id: string }[] = [];

jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
  useIsOffline: () => mockIsOffline,
  useServerNow: () => () => 1000,
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/hooks/useDeletedUsers', () => ({
  useDeletedUsers: () => mockDeletedAuthors,
}));
jest.mock('../src/hooks/useBlockedUsers', () => ({
  useBlockedUsers: () => ({ status: 'ready', data: mockBlocked, retry: jest.fn() }),
}));
jest.mock('../src/lib/listener-denials', () => ({ reportListenerDenied: jest.fn() }));
jest.mock('../src/lib/confirm', () => ({
  confirmDestructive: (options: unknown) => mockConfirm(options),
}));
jest.mock('../src/modules/social/scraps.service', () => ({
  subscribeLatestScraps: (...args: unknown[]) => mockSubscribeLatest(...args),
  readOlderScraps: (...args: unknown[]) => mockReadOlder(...args),
  deleteScrap: (...args: unknown[]) => mockDeleteScrap(...args),
}));
jest.mock('../src/modules/social/scrap-send-flow', () => ({
  sendScrapWithChecks: (...args: unknown[]) => mockSendWithChecks(...args),
}));

const scrap = (id: string, createdAt: number, authorUid = 'bruno'): Scrap => ({
  id,
  authorUid,
  authorName: 'Bruno',
  text: `texto ${id}`,
  createdAt,
});
const page = (count: number, firstCreatedAt: number) =>
  Array.from({ length: count }, (_unused, scrapIndex) =>
    scrap(`s${firstCreatedAt + scrapIndex}`, firstCreatedAt + scrapIndex),
  );

type Listener = { onData: (scraps: Scrap[]) => void; onError: (error: Error) => void };

let root: Root;
let listener: Listener;
let scraps: ReturnType<typeof useScraps>;

function ScrapsProbe() {
  scraps = useScraps('ana');
  return null;
}

const readyView = () => {
  if (scraps.view.status !== 'ready') {
    throw new Error(`Esperava ready, veio ${scraps.view.status}`);
  }
  return scraps.view;
};

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockIsConnected = true;
  mockIsOffline = false;
  mockDeletedAuthors = new Set();
  mockBlocked = [];
  mockSubscribeLatest.mockImplementation((_owner, _limit, onData, onError) => {
    listener = { onData, onError };
    return jest.fn();
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

describe('useScraps (A32)', () => {
  it('should listen to the 20 latest scraps of the owner', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    expect(mockSubscribeLatest).toHaveBeenCalledWith(
      'ana',
      20,
      expect.any(Function),
      expect.any(Function),
    );
    expect(scraps.view.status).toBe('loading');
  });

  it('should show the scraps newest first', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData([scrap('s1', 1), scrap('s2', 2)]));
    expect(readyView().scraps.map(item => item.id)).toEqual(['s2', 's1']);
  });

  it('should offer "Ver mais" only when the live page is full', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData(page(5, 1)));
    expect(readyView().hasMore).toBe(false);
    await act(async () => listener.onData(page(20, 1)));
    expect(readyView().hasMore).toBe(true);
  });

  it('should load the next 20 from the oldest on screen (45 scraps: 20 + 20 + 5)', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData(page(20, 26)));
    mockReadOlder.mockResolvedValueOnce(page(20, 6));
    await act(async () => scraps.loadMore());
    expect(mockReadOlder).toHaveBeenCalledWith('ana', expect.objectContaining({ id: 's26' }));
    expect(readyView().scraps).toHaveLength(40);
    expect(readyView().hasMore).toBe(true);

    mockReadOlder.mockResolvedValueOnce(page(5, 1));
    await act(async () => scraps.loadMore());
    expect(readyView().scraps).toHaveLength(45);
    expect(readyView().hasMore).toBe(false);
  });

  it('should keep the list and show the error when "Ver mais" fails', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData(page(20, 26)));
    mockReadOlder.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'NETWORK_ERROR' }));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => scraps.loadMore());
    expect(readyView().scraps).toHaveLength(20);
    expect(readyView().loadMoreError).not.toBeNull();
  });

  it('should hide scraps of blocked and deleted authors (BR-SOC-012)', async () => {
    mockBlocked = [{ id: 'blocked' }];
    mockDeletedAuthors = new Set(['gone']);
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () =>
      listener.onData([scrap('s1', 1, 'blocked'), scrap('s2', 2, 'gone'), scrap('s3', 3)]),
    );
    expect(readyView().scraps.map(item => item.id)).toEqual(['s3']);
  });

  it('should take a scrap out of the list right after deleting it', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData([scrap('s1', 1), scrap('s2', 2)]));
    await act(async () => scraps.removeLocally('s2'));
    expect(readyView().scraps.map(item => item.id)).toEqual(['s1']);
  });

  it('should mark as arrived only the scraps that came after the first load', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData([scrap('s1', 1)]));
    expect(readyView().arrivedIds.size).toBe(0);
    await act(async () => listener.onData([scrap('s1', 1), scrap('s2', 2)]));
    expect([...readyView().arrivedIds]).toEqual(['s2']);
  });

  it('should mark the first scrap of an empty profile as arrived', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () => listener.onData([]));
    await act(async () => listener.onData([scrap('s1', 5)]));
    expect([...readyView().arrivedIds]).toEqual(['s1']);
  });

  it('should become denied when the rules cancel the listener', async () => {
    await act(async () => root.render(<ScrapsProbe />));
    await act(async () =>
      listener.onError(Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' })),
    );
    expect(scraps.view.status).toBe('denied');
  });

  it('should show an error with retry when offline on the first load', async () => {
    mockIsOffline = true;
    await act(async () => root.render(<ScrapsProbe />));
    expect(scraps.view).toEqual(
      expect.objectContaining({ status: 'error', message: 'Sem conexão com a internet.' }),
    );
  });
});

describe('useSendScrap (FR-SOC-003)', () => {
  let sending: ReturnType<typeof useSendScrap>;
  function SendProbe() {
    sending = useSendScrap('ana');
    return null;
  }

  it('should send through the checks and return true when written', async () => {
    mockSendWithChecks.mockResolvedValue({ status: 'sent' });
    await act(async () => root.render(<SendProbe />));
    let isSent = false;
    await act(async () => {
      isSent = await sending.send('oi');
    });
    expect(isSent).toBe(true);
    expect(mockSendWithChecks).toHaveBeenCalledWith(
      expect.objectContaining({ authorUid: 'me', ownerUid: 'ana', text: 'oi', isConnected: true }),
    );
    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });

  it('should show the refusal in the Snackbar and return false', async () => {
    mockSendWithChecks.mockResolvedValue({
      status: 'failed',
      message: 'Aguarde alguns segundos para enviar outro recado.',
    });
    await act(async () => root.render(<SendProbe />));
    let isSent = true;
    await act(async () => {
      isSent = await sending.send('oi');
    });
    expect(isSent).toBe(false);
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Aguarde alguns segundos para enviar outro recado.',
      icon: undefined,
    });
  });

  it('should show the offline icon without connection', async () => {
    mockSendWithChecks.mockResolvedValue({ status: 'failed', message: 'Sem conexão com a internet.' });
    await act(async () => root.render(<SendProbe />));
    await act(async () => {
      await sending.send('oi');
    });
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });
});

describe('useDeleteScrap (FR-SOC-004)', () => {
  let requestDelete: ReturnType<typeof useDeleteScrap>;
  const onDeleted = jest.fn();
  function DeleteProbe() {
    requestDelete = useDeleteScrap('ana', onDeleted);
    return null;
  }
  const confirmLast = async () => {
    const options = mockConfirm.mock.calls[mockConfirm.mock.calls.length - 1]?.[0];
    await act(async () => options.onConfirm());
  };

  it('should ask "Apagar recado?" before deleting', async () => {
    await act(async () => root.render(<DeleteProbe />));
    requestDelete(scrap('s1', 1, 'me'));
    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Apagar recado?',
        message: 'Some para todos. Não é possível desfazer.',
        confirmLabel: 'Apagar',
      }),
    );
    expect(mockDeleteScrap).not.toHaveBeenCalled();
  });

  it('should delete after confirming, remove it from the list and show "Recado apagado."', async () => {
    mockDeleteScrap.mockResolvedValue(undefined);
    await act(async () => root.render(<DeleteProbe />));
    requestDelete(scrap('s1', 1, 'bruno'));
    await confirmLast();
    expect(mockDeleteScrap).toHaveBeenCalledWith({
      myUid: 'me',
      ownerUid: 'ana',
      authorUid: 'bruno',
      scrapId: 's1',
    });
    expect(onDeleted).toHaveBeenCalledWith('s1');
    expect(mockShowSnackbar).toHaveBeenCalledWith({ message: 'Recado apagado.' });
  });

  it('should not write without connection', async () => {
    mockIsConnected = false;
    await act(async () => root.render(<DeleteProbe />));
    requestDelete(scrap('s1', 1));
    await confirmLast();
    expect(mockDeleteScrap).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });

  it('should keep the scrap and warn when the deletion fails', async () => {
    mockDeleteScrap.mockRejectedValue(new Error('timeout'));
    await act(async () => root.render(<DeleteProbe />));
    requestDelete(scrap('s1', 1));
    await confirmLast();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível apagar o recado. Tente de novo.',
    });
  });
});

describe('useArrivedScraps (BR-SOC-013)', () => {
  let arrived: ReturnType<typeof useArrivedScraps>;
  function ArrivedProbe({ list, arrivedIds }: { list: Scrap[]; arrivedIds: Set<string> }) {
    arrived = useArrivedScraps(list, arrivedIds, item => item.authorName);
    return null;
  }

  it('should count the arrived scraps not seen yet and drop them once visible', async () => {
    const list = [scrap('s2', 2), scrap('s1', 1)];
    await act(async () => root.render(<ArrivedProbe list={list} arrivedIds={new Set(['s2'])} />));
    expect(arrived.unseenCount).toBe(1);
    await act(async () => arrived.markVisible(['s2']));
    expect(arrived.unseenCount).toBe(0);
  });

  it('should announce "Novo recado de {nome}" once per scrap', async () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
    const list = [scrap('s2', 2), scrap('s1', 1)];
    await act(async () => root.render(<ArrivedProbe list={list} arrivedIds={new Set(['s2'])} />));
    await act(async () => root.render(<ArrivedProbe list={[...list]} arrivedIds={new Set(['s2'])} />));
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Novo recado de Bruno');
  });
});
