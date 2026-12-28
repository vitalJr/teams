// Aviso da conta excluída no chat 1:1 (§16.1, §22.2): anunciado só quando a
// exclusão acontece com o chat aberto.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useReadOnlyNotice } from '../src/hooks/useReadOnlyNotice';
import type { SubscriptionResult } from '../src/hooks/useSubscription';
import type { BlockedUser } from '../src/modules/contacts/contacts.schema';

const ready = <T,>(data: T): SubscriptionResult<T> => ({
  status: 'ready',
  data,
  retry: () => undefined,
});

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('../src/hooks/useContactRequests', () => ({
  useContactRequests: () => ({
    status: 'ready',
    data: [],
    retry: () => undefined,
  }),
  useSentRequests: () => ({
    status: 'ready',
    data: [],
    retry: () => undefined,
  }),
}));
jest.mock('../src/hooks/useChatPartnerCopy', () => ({
  useChatPartnerCopy: () => ({
    status: 'ready',
    data: { email: 'bia@example.com' },
    retry: () => undefined,
  }),
}));
jest.mock('../src/hooks/useUnblockUser', () => ({
  useUnblockUser: () => ({
    confirmUnblock: jest.fn(),
    isUnblocking: () => false,
  }),
}));

let root: Root;
let notice: ReturnType<typeof useReadOnlyNotice>;

function NoticeProbe({ announcesDeletion }: { announcesDeletion: boolean }) {
  notice = useReadOnlyNotice(
    { id: 'bia', name: 'Bia' },
    ready<BlockedUser[]>([]),
    true,
    announcesDeletion,
  );
  return null;
}

beforeEach(() => {
  root = createRoot();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('useReadOnlyNotice for a deleted account', () => {
  it('should not announce the notice when the chat opens with the account already deleted', async () => {
    await act(async () =>
      root.render(<NoticeProbe announcesDeletion={false} />),
    );

    expect(notice.message).toBe('Esta conta foi excluída.');
    expect(notice.announcesChanges).toBe(false);
  });

  it('should announce the notice when the account is deleted with the chat open', async () => {
    await act(async () => root.render(<NoticeProbe announcesDeletion />));

    expect(notice.announcesChanges).toBe(true);
  });
});
