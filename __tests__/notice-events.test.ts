import type { DirectConversation } from '../src/modules/chat/chat.schema';
import type {
  Contact,
  ContactRequest,
  SentRequest,
} from '../src/modules/contacts/contacts.schema';
import { createNoticeEventTracker } from '../src/modules/notices/notice-events';

const MY_UID = 'me';

function conversationWith(
  changes: Partial<DirectConversation> = {},
): DirectConversation {
  return {
    id: 'ana_me',
    peerUid: 'ana',
    name: 'Ana',
    lastMessageId: 'm1',
    lastMessage: 'Oi',
    lastMessageType: 'text',
    lastSenderUid: 'ana',
    updatedAt: 1000,
    unreadCount: 1,
    ...changes,
  };
}

const contact = (id: string, name = id): Contact => ({
  id,
  name,
  email: `${id}@x.com`,
  createdAt: 1,
});

const receivedRequest = (id: string, createdAt = 1): ContactRequest => ({
  id,
  name: id.toUpperCase(),
  email: `${id}@x.com`,
  createdAt,
});

const sentRequest = (id: string): SentRequest => ({
  id,
  email: `${id}@x.com`,
  createdAt: 1,
});

describe('createNoticeEventTracker', () => {
  describe('conversations', () => {
    it('should ignore what already existed when the app opened (BR-PSH-004)', () => {
      const tracker = createNoticeEventTracker();

      expect(tracker.conversations([conversationWith()])).toEqual([]);
    });

    it('should report a new message from the other person', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith()]);

      const events = tracker.conversations([
        conversationWith({
          lastMessageId: 'm2',
          lastMessage: 'Tudo bem?',
          unreadCount: 2,
        }),
      ]);

      expect(events).toEqual([
        {
          kind: 'message',
          peerUid: 'ana',
          senderUid: 'ana',
          name: 'Ana',
          messageType: 'text',
          text: 'Tudo bem?',
          isArchived: false,
          isMuted: false,
        },
      ]);
    });

    it('should mark a message that arrives in an archived conversation', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith({ archivedAt: 5 })]);

      const events = tracker.conversations([
        conversationWith({
          lastMessageId: 'm2',
          unreadCount: 2,
          archivedAt: 5,
        }),
      ]);

      expect(events).toEqual([expect.objectContaining({ isArchived: true })]);
    });

    it('should mark a message that arrives in a muted conversation (BR-MUT-003)', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith({ mutedAt: 5 })]);

      const events = tracker.conversations([
        conversationWith({ lastMessageId: 'm2', unreadCount: 2, mutedAt: 5 }),
      ]);

      expect(events).toEqual([expect.objectContaining({ isMuted: true })]);
    });

    it('should report the first message of a new conversation', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([]);

      expect(tracker.conversations([conversationWith()])).toHaveLength(1);
    });

    it('should not report my own message sent from another device (unread does not grow)', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith({ unreadCount: 0 })]);

      const events = tracker.conversations([
        conversationWith({
          lastMessageId: 'm2',
          lastSenderUid: MY_UID,
          unreadCount: 0,
        }),
      ]);

      expect(events).toEqual([]);
    });

    it('should not report the chat being marked as read', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith({ unreadCount: 3 })]);

      expect(
        tracker.conversations([conversationWith({ unreadCount: 0 })]),
      ).toEqual([]);
    });

    it('should not report an edit of the last message (same id)', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith()]);

      expect(
        tracker.conversations([
          conversationWith({ lastMessage: 'Oi!', unreadCount: 2 }),
        ]),
      ).toEqual([]);
    });

    it('should list several new messages from the oldest to the newest', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([
        conversationWith(),
        conversationWith({ id: 'bia_me', peerUid: 'bia', name: 'Bia' }),
      ]);

      const events = tracker.conversations([
        conversationWith({
          lastMessageId: 'a2',
          updatedAt: 3000,
          unreadCount: 2,
        }),
        conversationWith({
          id: 'bia_me',
          peerUid: 'bia',
          name: 'Bia',
          lastMessageId: 'b2',
          updatedAt: 2000,
          unreadCount: 2,
        }),
      ]);

      expect(events.map(event => event.peerUid)).toEqual(['bia', 'ana']);
    });

    it('should take the list after a failure as a new baseline', () => {
      const tracker = createNoticeEventTracker();
      tracker.conversations([conversationWith()]);
      tracker.conversations(undefined);

      expect(
        tracker.conversations([
          conversationWith({ lastMessageId: 'm2', unreadCount: 2 }),
        ]),
      ).toEqual([]);
    });
  });

  describe('received requests', () => {
    it('should ignore requests that existed when the app opened (BR-PSH-004)', () => {
      const tracker = createNoticeEventTracker();

      expect(
        tracker.receivedRequests([
          receivedRequest('ana'),
          receivedRequest('bia'),
          receivedRequest('caio'),
        ]),
      ).toEqual([]);
    });

    it('should report a new request with the sender name', () => {
      const tracker = createNoticeEventTracker();
      tracker.receivedRequests([]);

      expect(tracker.receivedRequests([receivedRequest('ana')])).toEqual([
        { kind: 'requestReceived', fromUid: 'ana', name: 'ANA' },
      ]);
    });

    it('should use the email when the request has no name', () => {
      const tracker = createNoticeEventTracker();
      tracker.receivedRequests([]);

      const [event] = tracker.receivedRequests([
        { ...receivedRequest('ana'), name: '' },
      ]);

      expect(event?.name).toBe('ana@x.com');
    });

    it('should not report a request leaving the list', () => {
      const tracker = createNoticeEventTracker();
      tracker.receivedRequests([receivedRequest('ana')]);

      expect(tracker.receivedRequests([])).toEqual([]);
    });
  });

  describe('accepted requests', () => {
    it('should report a new contact who had a request from me', () => {
      const tracker = createNoticeEventTracker();
      tracker.sentRequests([sentRequest('caio')]);
      tracker.contacts([]);
      // O aceite apaga o meu pedido; a ordem das listas não importa.
      tracker.sentRequests([]);

      expect(tracker.contacts([contact('caio', 'Caio')])).toEqual([
        { kind: 'requestAccepted', contactUid: 'caio', name: 'Caio' },
      ]);
    });

    it('should not report a request I accepted myself', () => {
      const tracker = createNoticeEventTracker();
      tracker.receivedRequests([receivedRequest('bia')]);
      tracker.contacts([]);
      tracker.receivedRequests([]);

      expect(tracker.contacts([contact('bia')])).toEqual([]);
    });

    it('should not report a contact that existed when the app opened (BR-PSH-004)', () => {
      const tracker = createNoticeEventTracker();
      tracker.sentRequests([sentRequest('caio')]);

      expect(tracker.contacts([contact('caio')])).toEqual([]);
    });

    it('should not report the same person again after being removed and added back by a request I accepted', () => {
      const tracker = createNoticeEventTracker();
      tracker.sentRequests([sentRequest('caio')]);
      tracker.contacts([]);
      tracker.contacts([contact('caio')]);
      tracker.contacts([]);
      tracker.receivedRequests([receivedRequest('caio')]);

      expect(tracker.contacts([contact('caio')])).toEqual([]);
    });

    it('should know the current contacts for the blocked check', () => {
      const tracker = createNoticeEventTracker();
      tracker.contacts([contact('ana'), contact('caio')]);

      expect([...tracker.contactIds()]).toEqual(['ana', 'caio']);
    });
  });
});
