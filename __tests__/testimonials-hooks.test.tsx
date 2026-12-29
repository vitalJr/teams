// Hooks dos depoimentos (STEP-SOC-03): listas ao vivo (A33) sem autores
// escondidos (BR-SOC-012), número de pendentes (S-SOC-9), chegada ao vivo
// (BR-SOC-013), aprovar (W36), apagar (W37) e escrever/editar (W35).
import React, { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot, type Root } from 'test-renderer';
import { useAuthorDisplay } from '../src/hooks/useAuthorDisplay';
import { useHiddenAuthorIds } from '../src/hooks/useHiddenAuthorIds';
import {
  useApproveTestimonial,
  useDeleteTestimonial,
  useSaveTestimonial,
} from '../src/hooks/useTestimonialActions';
import {
  useApprovedTestimonials,
  useMyPendingTestimonials,
  useMyTestimonialFor,
  usePendingTestimonialCount,
  useTestimonialArrivalAnnouncement,
} from '../src/hooks/useTestimonials';
import type {
  ApprovedTestimonial,
  MyTestimonial,
  PendingTestimonial,
} from '../src/lib/testimonials';

let mockIsConnected = true;
const mockShowSnackbar = jest.fn();
const mockConfirm = jest.fn();
const mockSubscribePending = jest.fn();
const mockSubscribeApproved = jest.fn();
const mockSubscribeMine = jest.fn();
const mockDeleteTestimonial = jest.fn();
const mockApproveWithChecks = jest.fn();
const mockSaveWithChecks = jest.fn();
let mockDeletedAuthors: ReadonlySet<string> = new Set();
let mockBlocked: { id: string }[] = [];
let mockContacts: { id: string }[] = [];
let mockPeople = new Map<string, { name: string; photo?: string }>();

jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
  useIsOffline: () => !mockIsConnected,
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/hooks/useDeletedUsers', () => ({
  useDeletedUsers: () => mockDeletedAuthors,
}));
jest.mock('../src/hooks/useBlockedUsers', () => ({
  useBlockedUsers: () => ({ status: 'ready', data: mockBlocked, retry: jest.fn() }),
}));
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({ status: 'ready', data: mockContacts, retry: jest.fn() }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => mockPeople,
}));
jest.mock('../src/lib/listener-denials', () => ({ reportListenerDenied: jest.fn() }));
jest.mock('../src/lib/confirm', () => ({
  confirmDestructive: (options: unknown) => mockConfirm(options),
}));
jest.mock('../src/modules/social/testimonials.service', () => ({
  subscribePendingTestimonials: (...args: unknown[]) => mockSubscribePending(...args),
  subscribeApprovedTestimonials: (...args: unknown[]) => mockSubscribeApproved(...args),
  subscribeMyTestimonial: (...args: unknown[]) => mockSubscribeMine(...args),
  deleteTestimonial: (...args: unknown[]) => mockDeleteTestimonial(...args),
}));
jest.mock('../src/modules/social/testimonial-flows', () => ({
  approveTestimonialWithChecks: (...args: unknown[]) => mockApproveWithChecks(...args),
  saveTestimonialWithChecks: (...args: unknown[]) => mockSaveWithChecks(...args),
}));

const pending = (authorUid: string, updatedAt: number): PendingTestimonial => ({
  authorUid,
  authorName: `Nome ${authorUid}`,
  text: 'oi',
  createdAt: 1,
  updatedAt,
  wasApproved: false,
});
const approved = (authorUid: string, approvedAt: number): ApprovedTestimonial => ({
  authorUid,
  authorName: `Nome ${authorUid}`,
  text: 'oi',
  createdAt: 1,
  updatedAt: 2,
  approvedAt,
});
const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

type Listener<T> = { onData: (value: T) => void; onError: (error: Error) => void };
let pendingListener: Listener<PendingTestimonial[]>;
let approvedListener: Listener<ApprovedTestimonial[]>;
let mineListener: Listener<MyTestimonial>;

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
  mockDeletedAuthors = new Set();
  mockBlocked = [];
  mockContacts = [];
  mockPeople = new Map();
  mockSubscribePending.mockImplementation((_owner, onData, onError) => {
    pendingListener = { onData, onError };
    return jest.fn();
  });
  mockSubscribeApproved.mockImplementation((_owner, onData, onError) => {
    approvedListener = { onData, onError };
    return jest.fn();
  });
  mockSubscribeMine.mockImplementation((_owner, _me, onData, onError) => {
    mineListener = { onData, onError };
    return jest.fn();
  });
  mockDeleteTestimonial.mockResolvedValue(undefined);
});

afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

describe('useMyPendingTestimonials (A33, owner)', () => {
  it('should listen to my pending testimonials and start loading', async () => {
    await renderHook(useMyPendingTestimonials);
    expect(mockSubscribePending).toHaveBeenCalledWith(
      'me',
      expect.any(Function),
      expect.any(Function),
    );
    expect(probed.status).toBe('loading');
  });

  it('should show the last written or edited first, with nothing marked as new on the first load', async () => {
    await renderHook(useMyPendingTestimonials);
    await act(async () => pendingListener.onData([pending('bruno', 10), pending('carla', 20)]));

    expect(probed.pending.map((item: PendingTestimonial) => item.authorUid)).toEqual([
      'carla',
      'bruno',
    ]);
    expect(probed.arrivedIds.size).toBe(0);
  });

  it('should mark a testimonial that arrives live as new (BR-SOC-013)', async () => {
    await renderHook(useMyPendingTestimonials);
    await act(async () => pendingListener.onData([pending('bruno', 10)]));
    await act(async () => pendingListener.onData([pending('bruno', 10), pending('carla', 30)]));

    expect([...probed.arrivedIds]).toEqual(['carla']);
  });

  it('should hide authors I blocked or whose account was deleted', async () => {
    mockBlocked = [{ id: 'bruno' }];
    mockDeletedAuthors = new Set(['davi']);
    await renderHook(useMyPendingTestimonials);
    await act(async () =>
      pendingListener.onData([pending('bruno', 1), pending('carla', 2), pending('davi', 3)]),
    );

    expect(probed.pending.map((item: PendingTestimonial) => item.authorUid)).toEqual(['carla']);
  });

  it('should show the error with a retry when the read fails', async () => {
    await renderHook(useMyPendingTestimonials);
    await act(async () => pendingListener.onError(new Error('network')));
    expect(probed.status).toBe('error');
    expect(typeof probed.retry).toBe('function');
  });
});

describe('usePendingTestimonialCount (S-SOC-9)', () => {
  it('should count the visible pending testimonials, 0 while loading', async () => {
    await renderHook(usePendingTestimonialCount);
    expect(probed).toBe(0);
    await act(async () => pendingListener.onData([pending('bruno', 1), pending('carla', 2)]));
    expect(probed).toBe(2);
  });
});

describe('useApprovedTestimonials (A33)', () => {
  it('should show the approved testimonials newest approval first', async () => {
    await renderHook(() => useApprovedTestimonials('ana'));
    await act(async () => approvedListener.onData([approved('bruno', 1), approved('carla', 2)]));

    expect(probed.approved.map((item: ApprovedTestimonial) => item.authorUid)).toEqual([
      'carla',
      'bruno',
    ]);
  });

  it('should become denied when the rules cancel the listener (access lost)', async () => {
    await renderHook(() => useApprovedTestimonials('ana'));
    await act(async () => approvedListener.onError(denied()));
    expect(probed.status).toBe('denied');
  });

  it('should not listen when disabled', async () => {
    await renderHook(() => useApprovedTestimonials('ana', false));
    expect(mockSubscribeApproved).not.toHaveBeenCalled();
  });
});

describe('useMyTestimonialFor (A33, author)', () => {
  it('should deliver my testimonial on the profile', async () => {
    await renderHook(() => useMyTestimonialFor('ana'));
    expect(mockSubscribeMine).toHaveBeenCalledWith(
      'ana',
      'me',
      expect.any(Function),
      expect.any(Function),
    );
    await act(async () => mineListener.onData({ state: 'none' }));
    expect(probed.data).toEqual({ state: 'none' });
  });

  it('should not listen when disabled (my own profile)', async () => {
    await renderHook(() => useMyTestimonialFor('me', false));
    expect(mockSubscribeMine).not.toHaveBeenCalled();
  });
});

describe('useTestimonialArrivalAnnouncement', () => {
  it('should announce "Novo depoimento de {nome}" once per arrival, again for a new edit', async () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
    const nameOf = (testimonial: PendingTestimonial) => testimonial.authorName;
    const arrivedIds = new Set(['bruno']);

    await renderHook(() =>
      useTestimonialArrivalAnnouncement([pending('bruno', 10)], arrivedIds, nameOf),
    );
    await renderHook(() =>
      useTestimonialArrivalAnnouncement([pending('bruno', 10)], arrivedIds, nameOf),
    );
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Novo depoimento de Nome bruno');

    await renderHook(() =>
      useTestimonialArrivalAnnouncement([pending('bruno', 20)], arrivedIds, nameOf),
    );
    expect(announce).toHaveBeenCalledTimes(2);
  });
});

describe('useHiddenAuthorIds', () => {
  it('should join the authors I blocked and the deleted ones', async () => {
    mockBlocked = [{ id: 'bruno' }];
    mockDeletedAuthors = new Set(['davi']);
    await renderHook(() => useHiddenAuthorIds(['bruno', 'davi']));
    expect([...probed].sort()).toEqual(['bruno', 'davi']);
  });
});

describe('useAuthorDisplay (FR-SOC-004)', () => {
  it('should show a contact by the public profile, with a link', async () => {
    mockContacts = [{ id: 'bruno' }];
    mockPeople = new Map([['bruno', { name: 'Bruno Lima', photo: 'p.jpg' }]]);
    await renderHook(() => useAuthorDisplay([pending('bruno', 1)]));

    expect(probed(pending('bruno', 1))).toEqual({
      name: 'Bruno Lima',
      photo: 'p.jpg',
      isContact: true,
    });
  });

  it('should show someone who is not a contact by the copied name, without a link', async () => {
    await renderHook(() => useAuthorDisplay([pending('carla', 1)]));
    expect(probed(pending('carla', 1))).toEqual({ name: 'Nome carla', isContact: false });
  });
});

describe('useApproveTestimonial (W36)', () => {
  it('should show "Depoimento aprovado." on success', async () => {
    mockApproveWithChecks.mockResolvedValue({ status: 'done' });
    await renderHook(useApproveTestimonial);
    await act(async () => probed.approve(pending('bruno', 1)));

    expect(mockApproveWithChecks).toHaveBeenCalledWith({
      isConnected: true,
      ownerUid: 'me',
      pending: pending('bruno', 1),
    });
    expect(mockShowSnackbar).toHaveBeenCalledWith({ message: 'Depoimento aprovado.' });
    expect(probed.approvingId).toBeNull();
  });

  it('should show the refusal message, e.g. the testimonial changed', async () => {
    mockApproveWithChecks.mockResolvedValue({
      status: 'failed',
      message: 'Este depoimento foi alterado. Confira de novo.',
    });
    await renderHook(useApproveTestimonial);
    await act(async () => probed.approve(pending('bruno', 1)));

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Este depoimento foi alterado. Confira de novo.',
    });
  });

  it('should show the offline Snackbar with its icon', async () => {
    mockApproveWithChecks.mockResolvedValue({
      status: 'failed',
      message: 'Sem conexão com a internet.',
    });
    await renderHook(useApproveTestimonial);
    await act(async () => probed.approve(pending('bruno', 1)));

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });
});

describe('useDeleteTestimonial (W37)', () => {
  const confirmLast = () => act(async () => mockConfirm.mock.calls.at(-1)?.[0].onConfirm());

  it('should ask the owner with the author name before deleting', async () => {
    await renderHook(() => useDeleteTestimonial('me'));
    probed({ authorUid: 'bruno', authorName: 'Bruno' });

    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Apagar depoimento?',
        message: 'O depoimento some e Bruno poderá escrever outro.',
        confirmLabel: 'Apagar',
      }),
    );
    await confirmLast();
    expect(mockDeleteTestimonial).toHaveBeenCalledWith({
      myUid: 'me',
      ownerUid: 'me',
      authorUid: 'bruno',
    });
    expect(mockShowSnackbar).toHaveBeenCalledWith({ message: 'Depoimento apagado.' });
  });

  it('should ask the author with the default text and run onDeleted after deleting', async () => {
    const onDeleted = jest.fn();
    await renderHook(() => useDeleteTestimonial('ana', onDeleted));
    probed({ authorUid: 'me', authorName: 'Você' });

    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Some para todos. Não é possível desfazer.' }),
    );
    await confirmLast();
    expect(onDeleted).toHaveBeenCalled();
  });

  it('should not delete without connection', async () => {
    mockIsConnected = false;
    await renderHook(() => useDeleteTestimonial('me'));
    probed({ authorUid: 'bruno', authorName: 'Bruno' });
    await confirmLast();

    expect(mockDeleteTestimonial).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Sem conexão com a internet.' }),
    );
  });

  it('should show the failure and not call onDeleted when the write fails', async () => {
    const onDeleted = jest.fn();
    mockDeleteTestimonial.mockRejectedValue(new Error('network'));
    await renderHook(() => useDeleteTestimonial('ana', onDeleted));
    probed({ authorUid: 'me', authorName: 'Você' });
    await confirmLast();

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível apagar o depoimento. Tente de novo.',
    });
    expect(onDeleted).not.toHaveBeenCalled();
  });
});

describe('useSaveTestimonial (W35)', () => {
  it('should show the sent Snackbar with the owner name and return true', async () => {
    mockSaveWithChecks.mockResolvedValue({ status: 'done' });
    await renderHook(() => useSaveTestimonial('ana', 'Ana'));
    let isSaved = false;
    await act(async () => {
      isSaved = await probed.save('Ótima pessoa', false);
    });

    expect(isSaved).toBe(true);
    expect(mockSaveWithChecks).toHaveBeenCalledWith({
      isConnected: true,
      isEdit: false,
      authorUid: 'me',
      ownerUid: 'ana',
      text: 'Ótima pessoa',
    });
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Depoimento enviado. Ele aparece depois que Ana aprovar.',
    });
  });

  it('should keep the error for the form and return false on a refusal', async () => {
    mockSaveWithChecks.mockResolvedValue({
      status: 'failed',
      message: 'Não foi possível enviar o depoimento.',
    });
    await renderHook(() => useSaveTestimonial('ana', 'Ana'));
    let isSaved = true;
    await act(async () => {
      isSaved = await probed.save('Ótima pessoa', true);
    });

    expect(isSaved).toBe(false);
    expect(probed.errorMessage).toBe('Não foi possível enviar o depoimento.');
    expect(probed.isSaving).toBe(false);
    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });
});
