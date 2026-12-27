// W17 sem internet não leva o horário de leitura: na fila, o serverTimestamp
// seria a hora da sincronização e daria ✓✓ falso (STEP-PRS-03, revisão 1).
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useMarkChatAsRead } from '../src/hooks/useMarkChatAsRead';

const mockState = { isConnected: true, isFocused: true, unreadCount: 0 };
const mockMarkConversationAsRead = jest.fn(() => Promise.resolve());

jest.mock('firebase/auth', () => ({}));
jest.mock('../src/config/firebase', () => ({ db: {}, auth: {} }));
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => mockState.isFocused,
}));
jest.mock('../src/hooks/useIsAppActive', () => ({
  useIsAppActive: () => true,
}));
jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockState.isConnected,
}));
jest.mock('../src/hooks/useUnreadCount', () => ({
  useUnreadCount: () => ({ status: 'ready', data: mockState.unreadCount }),
}));
jest.mock('../src/modules/chat/chat.service', () => ({
  ...jest.requireActual('../src/modules/chat/chat.service'),
  markConversationAsRead: (...args: unknown[]) =>
    mockMarkConversationAsRead(...(args as [])),
}));

type ProbeProps = { newestIncomingId?: string; canWriteReadReceipt?: boolean };

function Probe({ newestIncomingId, canWriteReadReceipt = true }: ProbeProps) {
  useMarkChatAsRead('alice_bob', true, {
    canWriteReadReceipt,
    newestIncomingId,
  });
  return null;
}

async function renderProbe(root: Root, props: ProbeProps) {
  await act(async () => {
    root.render(<Probe {...props} />);
  });
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
}

describe('useMarkChatAsRead', () => {
  let root: Root;

  beforeEach(() => {
    jest.useFakeTimers();
    mockMarkConversationAsRead.mockClear();
    Object.assign(mockState, {
      isConnected: true,
      isFocused: true,
      unreadCount: 0,
    });
    root = createRoot();
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
  });

  it('writes the read time with the counter when online', async () => {
    mockState.unreadCount = 2;
    await renderProbe(root, { newestIncomingId: 'm1' });
    expect(mockMarkConversationAsRead).toHaveBeenCalledTimes(1);
    expect(mockMarkConversationAsRead).toHaveBeenCalledWith('alice_bob', true);
  });

  it('resets only the counter when offline, so no read time is queued', async () => {
    mockState.isConnected = false;
    mockState.unreadCount = 2;
    await renderProbe(root, { newestIncomingId: 'm1' });
    expect(mockMarkConversationAsRead).toHaveBeenCalledTimes(1);
    expect(mockMarkConversationAsRead).toHaveBeenCalledWith('alice_bob', false);
  });

  it('writes the read time when the connection returns with the chat in view', async () => {
    mockState.isConnected = false;
    mockState.unreadCount = 2;
    await renderProbe(root, { newestIncomingId: 'm1' });
    mockState.isConnected = true;
    mockState.unreadCount = 0;
    await renderProbe(root, { newestIncomingId: 'm1' });
    expect(mockMarkConversationAsRead).toHaveBeenLastCalledWith(
      'alice_bob',
      true,
    );
    expect(mockMarkConversationAsRead).toHaveBeenCalledTimes(2);
  });

  it('writes nothing when the connection returns after leaving the chat', async () => {
    mockState.isConnected = false;
    await renderProbe(root, { newestIncomingId: 'm1' });
    mockState.isFocused = false;
    await renderProbe(root, { newestIncomingId: 'm1' });
    mockState.isConnected = true;
    await renderProbe(root, { newestIncomingId: 'm2' });
    expect(mockMarkConversationAsRead).toHaveBeenCalledTimes(1);
    expect(mockMarkConversationAsRead).toHaveBeenCalledWith('alice_bob', false);
  });

  it('never writes the read time in a read-only chat, even online', async () => {
    mockState.unreadCount = 1;
    await renderProbe(root, {
      newestIncomingId: 'm1',
      canWriteReadReceipt: false,
    });
    expect(mockMarkConversationAsRead).toHaveBeenCalledWith('alice_bob', false);
  });
});
