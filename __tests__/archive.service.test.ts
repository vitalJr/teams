import {
  archiveConversation,
  unarchiveConversation,
} from '../src/modules/chat/archive.service';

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

describe('W18', () => {
  it('should archive with the server time', async () => {
    await archiveConversation('me', 'ana');

    expect(mockSet).toHaveBeenCalledWith(
      'conversations/me/ana_me/archivedAt',
      'TS',
    );
  });

  it('should unarchive by removing archivedAt', async () => {
    await unarchiveConversation('me', 'ana');

    expect(mockRemove).toHaveBeenCalledWith(
      'conversations/me/ana_me/archivedAt',
    );
  });
});
