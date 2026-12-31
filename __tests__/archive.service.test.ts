import {
  archiveConversation,
  unarchiveConversation,
} from '../src/modules/chat/archive.service';

const mockUpdate = jest.fn(
  async (_path: string, _value: unknown): Promise<void> => undefined,
);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  update: (path: string, value: unknown) => mockUpdate(path, value),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

describe('W18', () => {
  it('should archive with the server time and unpin in the same write (BR-PIN-006)', async () => {
    await archiveConversation('me', 'ana');

    expect(mockUpdate).toHaveBeenCalledWith(
      'conversations/me/ana_me',
      { archivedAt: 'TS', pinnedAt: null },
    );
  });

  it('should unarchive (and "Desfazer") removing archivedAt and pinnedAt, so it never comes back pinned (BR-PIN-006)', async () => {
    await unarchiveConversation('me', 'ana');

    expect(mockUpdate).toHaveBeenCalledWith('conversations/me/ana_me', {
      archivedAt: null,
      pinnedAt: null,
    });
  });
});
