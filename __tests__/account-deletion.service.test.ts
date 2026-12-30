// Fluxo da exclusão da conta (STEP-DEL-02, FR-DEL-001, BR-DEL-005, 012, 013).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppError } from '../src/lib/errors';
import { TimeoutError } from '../src/lib/timeout';
import {
  checkOwnDeletionAtSignIn,
  checkUncertainDeletion,
  completeAccountDeletion,
  deleteMyAccount,
  DELETION_WRITE_TIMEOUT_MS,
  dismissDeletedNotice,
  getAccountDeletionState,
  recheckOwnDeletion,
  resetAccountDeletionForTests,
  UNCERTAIN_DELETION_KEY,
  watchOwnDeletion,
} from '../src/modules/account/account-deletion.service';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockData: Record<string, unknown> = {};
const mockDeniedReads = new Set<string>();
const mockListeners: Record<
  string,
  (snapshot: { exists: () => boolean }) => void
> = {};
const mockGet = jest.fn(async (path: string) => {
  if (mockDeniedReads.has(path)) {
    throw Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
  }
  return {
    val: () => mockData[path] ?? null,
    exists: () => mockData[path] !== undefined,
  };
});
const mockUpdate = jest.fn(
  async (_target: unknown, _changes: Record<string, unknown>) => undefined,
);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  get: (path: string) => mockGet(path),
  update: (target: unknown, changes: Record<string, unknown>) =>
    mockUpdate(target, changes),
  onValue: (
    path: string,
    onData: (snapshot: { exists: () => boolean }) => void,
  ) => {
    mockListeners[path] = onData;
    return () => undefined;
  },
  serverTimestamp: () => ({ '.sv': 'timestamp' }),
  increment: (delta: number) => ({ '.sv': { increment: delta } }),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const mockUser = { uid: 'alice', email: 'alice@example.com' };
const mockReauthenticate = jest.fn(async (_password: string) => mockUser);
const mockDeleteLogin = jest.fn(async (_user: unknown) => undefined);
const mockSignOutDeleted = jest.fn(async () => undefined);
jest.mock('../src/modules/auth/auth.service', () => ({
  reauthenticateForDeletion: (password: string) => mockReauthenticate(password),
  deleteLogin: (user: unknown) => mockDeleteLogin(user),
  signOutDeletedAccount: () => mockSignOutDeleted(),
}));
const mockDiscardSessionData = jest.fn();
jest.mock('../src/modules/chat/chat.service', () => ({
  discardSessionData: () => mockDiscardSessionData(),
}));
const mockDeleteExportFiles = jest.fn();
const mockClearPreviewCache = jest.fn();
const mockDiscardPostImages = jest.fn();
jest.mock('../src/modules/social/preview-cache', () => ({
  clearPreviewCache: () => mockClearPreviewCache(),
}));
jest.mock('../src/modules/social/post-images', () => ({
  discardPostImages: () => mockDiscardPostImages(),
}));
jest.mock('../src/modules/export/export-file.service', () => ({
  deleteExportFiles: () => mockDeleteExportFiles(),
}));
const mockResumePresence = jest.fn();
const mockEndPresence = jest.fn(async () => mockResumePresence);
jest.mock('../src/modules/presence/presence.service', () => ({
  endPresenceBeforeSignOut: () => mockEndPresence(),
}));

const denied = () =>
  Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

/** Uma promessa que o teste resolve ou rejeita quando quiser. */
function deferred() {
  let resolve: () => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<undefined>((onResolve, onReject) => {
    resolve = () => onResolve(undefined);
    reject = onReject;
  });
  return { promise, resolve, reject };
}

/** Deixa as promessas encadeadas terminarem. */
async function flush() {
  for (let round = 0; round < 10; round++) {
    await Promise.resolve();
  }
}

const writtenChanges = (callIndex = 0) =>
  mockUpdate.mock.calls[callIndex]?.[1] ?? {};

beforeEach(async () => {
  for (const key of Object.keys(mockData)) {
    delete mockData[key];
  }
  mockDeniedReads.clear();
  jest.clearAllMocks();
  resetAccountDeletionForTests();
  await AsyncStorage.clear();
});

describe('deleteMyAccount', () => {
  it('should stop with the password error and write nothing', async () => {
    mockReauthenticate.mockRejectedValueOnce(
      new AppError('wrong-current-password', 'Senha incorreta.'),
    );

    await expect(deleteMyAccount('wrong')).rejects.toThrow('Senha incorreta.');
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockEndPresence).not.toHaveBeenCalled();
  });

  it('should keep the timeout of the reads as a connection error and write nothing', async () => {
    mockGet.mockRejectedValueOnce(new TimeoutError());

    await expect(deleteMyAccount('secret')).rejects.toBeInstanceOf(
      TimeoutError,
    );
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should write the W30 built from the lists read on the server', async () => {
    mockData['contacts/alice'] = { bob: true };
    mockData['contactRequests/alice'] = { dave: { name: 'Dave' } };
    mockData['sentRequests/alice'] = { carol: { name: 'Carol' } };
    mockData['conversations/alice'] = { alice_bob: {}, groupOne: {} };
    mockData['chatMembers/groupOne'] = {
      alice: { role: 'admin', joinedAt: 2 },
      bob: { role: 'member', joinedAt: 1 },
    };

    await deleteMyAccount('secret');

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(writtenChanges()).toMatchObject({
      'contacts/bob/alice': null,
      'sentRequests/dave/alice': null,
      'contactRequests/carol/alice': null,
      'conversations/bob/alice_bob/name': null,
      'typing/groupOne/alice': null,
      'chatMembers/groupOne/alice/leftAt': { '.sv': 'timestamp' },
      'chatMembers/groupOne/bob/role': 'admin',
      'deletedUsers/alice': { deletedAt: { '.sv': 'timestamp' } },
    });
  });

  it('should delete the scraps I wrote on others’ profiles and my received ones (STEP-SOC-02)', async () => {
    mockData['socialOut/alice/scraps'] = { w1: { ownerUid: 'bob' } };

    await deleteMyAccount('secret');

    expect(mockGet).toHaveBeenCalledWith('socialOut/alice/scraps');
    expect(writtenChanges()).toMatchObject({
      'scraps/bob/w1': null,
      'socialOut/alice/scraps/w1': null,
      'scraps/alice': null,
      'socialRate/alice': null,
    });
  });

  it('should delete my testimonials on others’ profiles and my received ones (STEP-SOC-03)', async () => {
    mockData['socialOut/alice/testimonials'] = { bob: true };

    await deleteMyAccount('secret');

    expect(mockGet).toHaveBeenCalledWith('socialOut/alice/testimonials');
    expect(writtenChanges()).toMatchObject({
      'testimonialsPending/bob/alice': null,
      'testimonialsApproved/bob/alice': null,
      'socialOut/alice/testimonials/bob': null,
      'testimonialsPending/alice': null,
      'testimonialsApproved/alice': null,
    });
  });

  it('should delete the visits I made, my visitors and my visit setting (STEP-SOC-08)', async () => {
    mockData['socialOut/alice/visits'] = { bob: true };

    await deleteMyAccount('secret');

    expect(mockGet).toHaveBeenCalledWith('socialOut/alice/visits');
    expect(writtenChanges()).toMatchObject({
      'visits/bob/alice': null,
      'socialOut/alice/visits/bob': null,
      'visits/alice': null,
      'visitSettings/alice': null,
    });
  });

  it('should delete the copies of the reports I made and of the reports against me (STEP-SOC-09)', async () => {
    mockData['socialOut/alice/reports'] = { scrap_alice_s1: { authorUid: 'bob', reportId: 'r1' } };

    await deleteMyAccount('secret');

    expect(mockGet).toHaveBeenCalledWith('socialOut/alice/reports');
    expect(writtenChanges()).toMatchObject({
      'reportCopies/bob/r1': null,
      'socialOut/alice/reports/scrap_alice_s1': null,
      'reportCopies/alice': null,
    });
    expect(writtenChanges()).not.toHaveProperty('reports/bob/r1');
  });

  it('should undo my likes on others’ posts with the counter −1 and drop stale entries (STEP-SOC-05)', async () => {
    mockData['socialOut/alice/likes'] = {
      p1: { postAuthorUid: 'bob' },
      p2: { postAuthorUid: 'carol' },
      p3: { postAuthorUid: 'alice' },
    };
    mockData['likes/bob/p1/alice'] = { authorName: 'Alice', createdAt: 1 };

    await deleteMyAccount('secret');

    expect(mockGet).toHaveBeenCalledWith('likes/carol/p2/alice');
    expect(mockGet).not.toHaveBeenCalledWith('likes/alice/p3/alice');
    const changes = writtenChanges();
    expect(changes).toMatchObject({
      'likes/bob/p1/alice': null,
      'posts/bob/p1/likeCount': { '.sv': { increment: -1 } },
      'socialOut/alice/likes/p1': null,
      'socialOut/alice/likes/p2': null,
      'socialOut/alice/likes/p3': null,
      'likes/alice': null,
    });
    expect(changes).not.toHaveProperty('posts/carol/p2/likeCount');
  });

  it('should undo my comments on others’ posts with −k per post, treating a denied read as gone (STEP-SOC-06)', async () => {
    mockData['socialOut/alice/comments'] = {
      c1: { postAuthorUid: 'bob', postId: 'p1' },
      c2: { postAuthorUid: 'bob', postId: 'p1' },
      c3: { postAuthorUid: 'carol', postId: 'p2' },
      c4: { postAuthorUid: 'alice', postId: 'p3' },
    };
    mockData['comments/bob/p1/c1'] = { authorUid: 'alice', authorName: 'Alice', text: 'Oi', createdAt: 1 };
    mockData['comments/bob/p1/c2'] = { authorUid: 'alice', authorName: 'Alice', text: 'Oi', createdAt: 2 };
    // Ex-contact: the rule only lets the author read an existing comment.
    mockDeniedReads.add('comments/carol/p2/c3');

    await deleteMyAccount('secret');

    expect(mockGet).not.toHaveBeenCalledWith('comments/alice/p3/c4');
    const changes = writtenChanges();
    expect(changes).toMatchObject({
      'comments/bob/p1/c1': null,
      'comments/bob/p1/c2': null,
      'posts/bob/p1/commentCount': { '.sv': { increment: -2 } },
      'socialOut/alice/comments/c1': null,
      'socialOut/alice/comments/c3': null,
      'socialOut/alice/comments/c4': null,
      'comments/alice': null,
    });
    expect(changes).not.toHaveProperty('comments/carol/p2/c3');
    expect(changes).not.toHaveProperty('posts/carol/p2/commentCount');
  });

  it('should read 3,000 comments with at most 50 reads in flight', async () => {
    const comments: Record<string, { postAuthorUid: string; postId: string }> = {};
    for (let commentIndex = 0; commentIndex < 3000; commentIndex += 1) {
      comments[`c${commentIndex}`] = { postAuthorUid: 'bob', postId: 'p1' };
    }
    mockData['socialOut/alice/comments'] = comments;
    let inFlight = 0;
    let maxInFlight = 0;
    const defaultGet = mockGet.getMockImplementation();
    mockGet.mockImplementation(async (path: string) => {
      if (!path.startsWith('comments/')) return defaultGet!(path);
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise<void>(resolve => setImmediate(() => resolve()));
      inFlight -= 1;
      return defaultGet!(path);
    });

    await deleteMyAccount('secret');

    expect(maxInFlight).toBeLessThanOrEqual(50);
    expect(writtenChanges()['socialOut/alice/comments/c2999']).toBeNull();
    mockGet.mockImplementation(defaultGet!);
  });

  it('should read 5,000 likes with at most 50 reads in flight and still write the W30', async () => {
    const likes: Record<string, { postAuthorUid: string }> = {};
    for (let likeIndex = 0; likeIndex < 5000; likeIndex += 1) {
      likes[`p${likeIndex}`] = { postAuthorUid: 'bob' };
    }
    mockData['socialOut/alice/likes'] = likes;
    let inFlight = 0;
    let maxInFlight = 0;
    const defaultGet = mockGet.getMockImplementation();
    mockGet.mockImplementation(async (path: string) => {
      if (!path.startsWith('likes/')) return defaultGet!(path);
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise<void>(resolve => setImmediate(() => resolve()));
      inFlight -= 1;
      return defaultGet!(path);
    });

    await deleteMyAccount('secret');

    expect(maxInFlight).toBeLessThanOrEqual(50);
    expect(writtenChanges()['socialOut/alice/likes/p4999']).toBeNull();
    mockGet.mockImplementation(defaultGet!);
  });

  it('should only drop my name in a group whose list I can no longer read', async () => {
    mockData['conversations/alice'] = { groupTwo: {} };
    mockDeniedReads.add('chatMembers/groupTwo');
    mockData['chatMembers/groupTwo/alice'] = { role: 'member', joinedAt: 1 };

    await deleteMyAccount('secret');

    expect(writtenChanges()['chatMembers/groupTwo/alice/name']).toBeNull();
    expect(writtenChanges()['chatMembers/groupTwo/alice/leftAt']).toBe(
      undefined,
    );
  });

  it('should end presence before writing the W30', async () => {
    const order: string[] = [];
    mockEndPresence.mockImplementationOnce(async () => {
      order.push('presence');
      return mockResumePresence;
    });
    mockUpdate.mockImplementationOnce(async () => {
      order.push('write');
      return undefined;
    });

    await deleteMyAccount('secret');

    expect(order).toEqual(['presence', 'write']);
  });

  it('should delete the login only after the write resolves and show the notice', async () => {
    await deleteMyAccount('secret');

    expect(mockDeleteLogin).toHaveBeenCalledWith(mockUser);
    expect(mockDiscardSessionData).toHaveBeenCalledTimes(1);
    expect(getAccountDeletionState()).toMatchObject({
      phase: 'none',
      hasDeletedNotice: true,
    });
  });

  it('should delete the exported data file with the local cleanup (Q-DEL-8 = B)', async () => {
    await deleteMyAccount('secret');

    expect(mockDeleteExportFiles).toHaveBeenCalledTimes(1);
  });

  it('should discard the post images and the preview cache with the local cleanup (S-DEL-6, BR-SOC-018)', async () => {
    mockClearPreviewCache.mockClear();
    mockDiscardPostImages.mockClear();
    await deleteMyAccount('secret');

    expect(mockDiscardPostImages).toHaveBeenCalled();
    expect(mockClearPreviewCache).toHaveBeenCalled();
  });

  it('should hide the notice when it is dismissed', async () => {
    await deleteMyAccount('secret');

    dismissDeletedNotice();

    expect(getAccountDeletionState().hasDeletedNotice).toBe(false);
  });

  it('should read again and retry once when the write is denied', async () => {
    mockData['conversations/alice'] = { groupOne: {} };
    mockData['chatMembers/groupOne'] = {
      alice: { role: 'admin', joinedAt: 2 },
      bob: { role: 'member', joinedAt: 1 },
    };
    mockUpdate.mockImplementationOnce(async () => {
      // Bob saiu no mesmo instante: a promoção dele é negada.
      mockData['chatMembers/groupOne'] = {
        alice: { role: 'admin', joinedAt: 2 },
        bob: { role: 'member', joinedAt: 1, leftAt: 3 },
        hank: { role: 'member', joinedAt: 2 },
      };
      throw denied();
    });

    await deleteMyAccount('secret');

    expect(mockUpdate).toHaveBeenCalledTimes(2);
    expect(writtenChanges(1)['chatMembers/groupOne/hank/role']).toBe('admin');
    expect(mockDeleteLogin).toHaveBeenCalled();
  });

  it('should fail with the deletion message and resume presence when denied twice', async () => {
    mockUpdate.mockRejectedValue(denied());

    await expect(deleteMyAccount('secret')).rejects.toMatchObject({
      code: 'account-deletion-failed',
      message: 'Não foi possível excluir sua conta. Tente novamente.',
    });
    expect(mockUpdate).toHaveBeenCalledTimes(2);
    expect(mockResumePresence).toHaveBeenCalled();
    expect(mockDeleteLogin).not.toHaveBeenCalled();
    expect(getAccountDeletionState().returnsToConfirm).toBe(false);
    mockUpdate.mockReset();
    mockUpdate.mockImplementation(async () => undefined);
  });

  it('should delete the login when the other device wrote the marker first', async () => {
    mockUpdate.mockImplementation(async () => {
      mockData['deletedUsers/alice'] = { deletedAt: 1 };
      throw denied();
    });

    await deleteMyAccount('secret');

    expect(mockDeleteLogin).toHaveBeenCalledWith(mockUser);
    expect(mockResumePresence).not.toHaveBeenCalled();
    expect(getAccountDeletionState().hasDeletedNotice).toBe(true);
    mockUpdate.mockReset();
    mockUpdate.mockImplementation(async () => undefined);
  });

  it('should show the incomplete deletion when the other device deleted first and the login stays', async () => {
    mockUpdate.mockImplementation(async () => {
      mockData['deletedUsers/alice'] = { deletedAt: 1 };
      throw denied();
    });
    mockDeleteLogin.mockRejectedValueOnce(new Error('network'));
    jest.spyOn(console, 'error').mockImplementationOnce(() => undefined);

    await deleteMyAccount('secret');

    expect(getAccountDeletionState().phase).toBe('incomplete');
    mockUpdate.mockReset();
    mockUpdate.mockImplementation(async () => undefined);
  });

  it('should show the incomplete deletion when the login deletion fails', async () => {
    mockDeleteLogin.mockRejectedValueOnce(new Error('network'));
    jest.spyOn(console, 'error').mockImplementationOnce(() => undefined);

    await deleteMyAccount('secret');

    expect(getAccountDeletionState().phase).toBe('incomplete');
    expect(getAccountDeletionState().hasDeletedNotice).toBe(false);
  });

  describe('without an answer in 10 s', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    async function startPendingDeletion() {
      const pending = deferred();
      mockUpdate.mockImplementationOnce(() => pending.promise);
      const deleting = deleteMyAccount('secret');
      deleting.catch(() => undefined);
      await flush();
      await jest.advanceTimersByTimeAsync(DELETION_WRITE_TIMEOUT_MS);
      return { pending, deleting };
    }

    it('should show the uncertain result and keep it on the device', async () => {
      await startPendingDeletion();

      expect(getAccountDeletionState().phase).toBe('uncertain');
      expect(await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY)).toBe('alice');
      expect(mockDeleteLogin).not.toHaveBeenCalled();
    });

    it('should decide by the promise, not by the marker, in the same process', async () => {
      const { pending } = await startPendingDeletion();
      mockData['deletedUsers/alice'] = { deletedAt: 1 };

      await checkUncertainDeletion('alice');

      expect(mockGet).not.toHaveBeenCalledWith('deletedUsers/alice');
      expect(getAccountDeletionState()).toMatchObject({
        phase: 'uncertain',
        isChecking: true,
      });
      pending.resolve();
      await flush();
      expect(mockDeleteLogin).toHaveBeenCalled();
      expect(getAccountDeletionState().hasDeletedNotice).toBe(true);
      expect(await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY)).toBeNull();
    });

    it('should go back to the confirmation when the late promise is rejected', async () => {
      const { pending, deleting } = await startPendingDeletion();

      pending.reject(new Error('server'));
      jest.spyOn(console, 'error').mockImplementationOnce(() => undefined);
      await expect(deleting).rejects.toMatchObject({
        code: 'account-deletion-failed',
      });

      expect(getAccountDeletionState()).toMatchObject({
        phase: 'none',
        returnsToConfirm: true,
      });
      expect(await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY)).toBeNull();
    });
  });
});

describe('completeAccountDeletion', () => {
  it('should delete the login without writing and show the notice', async () => {
    await completeAccountDeletion('secret');

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockDeleteLogin).toHaveBeenCalledWith(mockUser);
    expect(getAccountDeletionState().hasDeletedNotice).toBe(true);
  });

  it('should delete the exported data file when completing the deletion', async () => {
    await completeAccountDeletion('secret');

    expect(mockDeleteExportFiles).toHaveBeenCalledTimes(1);
  });

  it('should fail with the deletion message when the login is not deleted', async () => {
    mockDeleteLogin.mockRejectedValueOnce(new Error('network'));
    jest.spyOn(console, 'error').mockImplementationOnce(() => undefined);

    await expect(completeAccountDeletion('secret')).rejects.toMatchObject({
      code: 'account-deletion-failed',
    });
  });
});

describe('checkOwnDeletionAtSignIn', () => {
  it('should show the uncertain result from the device without any read', async () => {
    await AsyncStorage.setItem(UNCERTAIN_DELETION_KEY, 'alice');

    expect(await checkOwnDeletionAtSignIn('alice')).toBe(true);
    expect(mockGet).not.toHaveBeenCalled();
    expect(getAccountDeletionState().phase).toBe('uncertain');
  });

  it('should show the incomplete deletion when my marker exists', async () => {
    mockData['deletedUsers/alice'] = { deletedAt: 1 };

    expect(await checkOwnDeletionAtSignIn('alice')).toBe(true);
    expect(getAccountDeletionState().phase).toBe('incomplete');
  });

  it('should leave the session to the profile check without the marker', async () => {
    expect(await checkOwnDeletionAtSignIn('alice')).toBe(false);
    expect(getAccountDeletionState().phase).toBe('none');
  });

  it('should forget an uncertain result kept for another account', async () => {
    await AsyncStorage.setItem(UNCERTAIN_DELETION_KEY, 'bob');

    expect(await checkOwnDeletionAtSignIn('alice')).toBe(false);
    await flush();
    expect(await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY)).toBeNull();
  });

  it('should reject when the marker cannot be read', async () => {
    mockGet.mockRejectedValueOnce(new TimeoutError());

    await expect(checkOwnDeletionAtSignIn('alice')).rejects.toBeInstanceOf(
      TimeoutError,
    );
  });
});

describe('checkUncertainDeletion on a new process', () => {
  beforeEach(async () => {
    await AsyncStorage.setItem(UNCERTAIN_DELETION_KEY, 'alice');
    await checkOwnDeletionAtSignIn('alice');
  });

  it('should show the incomplete deletion when the marker exists', async () => {
    mockData['deletedUsers/alice'] = { deletedAt: 1 };

    await checkUncertainDeletion('alice');

    expect(getAccountDeletionState().phase).toBe('incomplete');
    expect(await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY)).toBeNull();
  });

  it('should go back to the confirmation with the error without the marker', async () => {
    await checkUncertainDeletion('alice');

    expect(getAccountDeletionState()).toMatchObject({
      phase: 'none',
      returnsToConfirm: true,
    });
  });

  it('should keep the uncertain result, without "Verificando…", when the read fails', async () => {
    mockGet.mockRejectedValueOnce(new TimeoutError());

    await checkUncertainDeletion('alice');

    expect(getAccountDeletionState()).toMatchObject({
      phase: 'uncertain',
      isChecking: false,
    });
    expect(await AsyncStorage.getItem(UNCERTAIN_DELETION_KEY)).toBe('alice');
  });
});

describe('another device (BR-DEL-012)', () => {
  it('should clean the device, show the notice and sign out when my marker appears', () => {
    watchOwnDeletion('alice');

    mockListeners['deletedUsers/alice']?.({ exists: () => true });

    expect(mockDiscardSessionData).toHaveBeenCalled();
    expect(mockDeleteExportFiles).toHaveBeenCalled();
    expect(mockSignOutDeleted).toHaveBeenCalled();
    expect(getAccountDeletionState().hasDeletedNotice).toBe(true);
  });

  it('should do nothing while my marker does not exist', () => {
    watchOwnDeletion('alice');

    mockListeners['deletedUsers/alice']?.({ exists: () => false });

    expect(mockSignOutDeleted).not.toHaveBeenCalled();
  });

  it('should ignore my own marker while this device is deleting', async () => {
    watchOwnDeletion('alice');
    mockUpdate.mockImplementationOnce(async () => {
      // Escrita otimista: o listener vê o marcador antes da resposta.
      mockListeners['deletedUsers/alice']?.({ exists: () => true });
      return undefined;
    });

    await deleteMyAccount('secret');

    expect(mockSignOutDeleted).not.toHaveBeenCalled();
  });

  it('should sign out when a denied listener leads to my marker', async () => {
    mockData['deletedUsers/alice'] = { deletedAt: 1 };

    await recheckOwnDeletion('alice');

    expect(mockSignOutDeleted).toHaveBeenCalled();
  });

  it('should keep the session when a denied listener is not about my marker', async () => {
    await recheckOwnDeletion('alice');

    expect(mockSignOutDeleted).not.toHaveBeenCalled();
  });
});
