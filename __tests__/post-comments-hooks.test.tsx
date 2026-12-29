// Hooks dos comentários (STEP-SOC-06, FR-SOC-011, FR-SOC-012, BR-SOC-013):
// lista ao vivo com escondidos e "Novo", envio e exclusão com Snackbar.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useDeleteComment } from '../src/hooks/useDeleteComment';
import { usePostComments, type PostCommentsView } from '../src/hooks/usePostComments';
import { useSendComment } from '../src/hooks/useSendComment';
import type { Comment } from '../src/lib/comments';

let mockIsConnected = true;
let mockIsOffline = false;
let mockServerTime = 1000;
const mockShowSnackbar = jest.fn();
let mockHidden: ReadonlySet<string> = new Set();
const mockPageListeners: {
  cursor: unknown;
  onData: (comments: Comment[]) => void;
  onError: (error: Error) => void;
}[] = [];
const mockArrivalListeners: { after: number; onData: (comments: Comment[]) => void }[] = [];
const mockSendWithChecks = jest.fn();
const mockDeleteWithChecks = jest.fn();
let mockConfirm: (() => void) | null = null;

jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'ana' }) }));
jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
  useIsOffline: () => mockIsOffline,
  useServerNow: () => () => mockServerTime,
}));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/hooks/useHiddenAuthorIds', () => ({ useHiddenAuthorIds: () => mockHidden }));
jest.mock('../src/modules/social/comments.service', () => ({
  subscribeCommentPage: (
    _post: unknown,
    cursor: unknown,
    onData: (comments: Comment[]) => void,
    onError: (error: Error) => void,
  ) => {
    mockPageListeners.push({ cursor, onData, onError });
    return () => undefined;
  },
  subscribeCommentArrivals: (
    _post: unknown,
    after: number,
    onData: (comments: Comment[]) => void,
  ) => {
    mockArrivalListeners.push({ after, onData });
    return () => undefined;
  },
}));
jest.mock('../src/modules/social/comment-flows', () => ({
  sendCommentWithChecks: (...args: unknown[]) => mockSendWithChecks(...args),
  deleteCommentWithChecks: (...args: unknown[]) => mockDeleteWithChecks(...args),
}));
jest.mock('../src/lib/confirm', () => ({
  confirmDestructive: ({ onConfirm }: { onConfirm: () => void }) => {
    mockConfirm = onConfirm;
  },
}));

const POST = { authorUid: 'ana', id: 'p1' };
const comment = (id: string, createdAt: number, authorUid = 'bruno'): Comment => ({
  id,
  authorUid,
  authorName: authorUid,
  text: 'Oi',
  createdAt,
});

let root: Root;
let view: PostCommentsView;
let sender: ReturnType<typeof useSendComment>;
let requestDelete: ReturnType<typeof useDeleteComment>;

function Probe() {
  view = usePostComments(POST);
  sender = useSendComment(POST);
  requestDelete = useDeleteComment(POST);
  return null;
}

const ready = () => {
  if (view.status !== 'ready') {
    throw new Error(`expected ready, got ${view.status}`);
  }
  return view;
};

beforeEach(async () => {
  root = createRoot();
  jest.clearAllMocks();
  mockIsConnected = true;
  mockIsOffline = false;
  mockServerTime = 1000;
  mockHidden = new Set();
  mockPageListeners.length = 0;
  mockArrivalListeners.length = 0;
  mockConfirm = null;
  await act(async () => root.render(<Probe />));
});

afterEach(() => {
  act(() => root.unmount());
});

describe('usePostComments', () => {
  it('should be loading until the first page arrives', () => {
    expect(view.status).toBe('loading');
  });

  it('should turn the first load without connection into an error with retry', async () => {
    mockIsOffline = true;
    await act(async () => root.render(<Probe />));

    expect(view).toMatchObject({ status: 'error', message: 'Sem conexão com a internet.' });
  });

  it('should show the comments without blocked authors', async () => {
    mockHidden = new Set(['frank']);
    await act(async () =>
      mockPageListeners[0]!.onData([comment('c1', 10), comment('c2', 20, 'frank')]),
    );

    expect(ready().comments.map(item => item.id)).toEqual(['c1']);
  });

  it('should tag as "Novo" a comment of another person that arrives after the first load', async () => {
    await act(async () => mockPageListeners[0]!.onData([comment('c1', 10)]));
    await act(async () =>
      mockPageListeners[0]!.onData([comment('c1', 10), comment('c2', 2000), comment('c3', 3000, 'ana')]),
    );

    expect([...ready().arrivedIds]).toEqual(['c2']);
  });

  it('should listen to arrivals only while pages are missing, and add them at the end', async () => {
    const thirtyOne = Array.from({ length: 31 }, (_unused, index) => comment(`c${100 + index}`, index));
    await act(async () => mockPageListeners[0]!.onData(thirtyOne));

    expect(ready().hasMore).toBe(true);
    expect(mockArrivalListeners[0]?.after).toBe(1000);
    await act(async () => mockArrivalListeners[0]!.onData([comment('new', 2000)]));

    const shown = ready().comments;
    expect(shown[shown.length - 1]?.id).toBe('new');
  });

  it('should become denied when the rules cancel the page listener', async () => {
    await act(async () =>
      mockPageListeners[0]!.onError(Object.assign(new Error('x'), { code: 'PERMISSION_DENIED' })),
    );

    expect(view.status).toBe('denied');
  });
});

describe('useSendComment', () => {
  it('should return true when the comment was written', async () => {
    mockSendWithChecks.mockResolvedValue({ status: 'done' });
    let isSent = false;

    await act(async () => {
      isSent = await sender.send('Que foto linda!');
    });

    expect(isSent).toBe(true);
    expect(mockSendWithChecks).toHaveBeenCalledWith(
      expect.objectContaining({ authorUid: 'ana', post: POST, text: 'Que foto linda!' }),
    );
  });

  it('should show the failure in the Snackbar (offline with the cloud icon) and keep the text', async () => {
    mockSendWithChecks.mockResolvedValue({ status: 'failed', message: 'Sem conexão com a internet.' });
    let isSent = true;

    await act(async () => {
      isSent = await sender.send('Oi');
    });

    expect(isSent).toBe(false);
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });
});

describe('useDeleteComment', () => {
  it('should ask for confirmation and then show "Comentário apagado."', async () => {
    mockDeleteWithChecks.mockResolvedValue({ status: 'done' });

    act(() => requestDelete(comment('c1', 1)));
    expect(mockDeleteWithChecks).not.toHaveBeenCalled();
    await act(async () => mockConfirm?.());

    expect(mockDeleteWithChecks).toHaveBeenCalledWith(
      expect.objectContaining({ myUid: 'ana', post: POST, comment: comment('c1', 1) }),
    );
    expect(mockShowSnackbar).toHaveBeenCalledWith({ message: 'Comentário apagado.' });
  });

  it('should show the failure message', async () => {
    mockDeleteWithChecks.mockResolvedValue({
      status: 'failed',
      message: 'Não foi possível apagar o comentário. Tente de novo.',
    });

    act(() => requestDelete(comment('c1', 1)));
    await act(async () => mockConfirm?.());

    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível apagar o comentário. Tente de novo.',
      icon: undefined,
    });
  });
});
