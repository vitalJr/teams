import {
  groupSystemNoticeText,
  noticeMemberName,
  resolveGroupNotice,
} from '../src/modules/notices/group-notices';
import {
  noticeContentFor,
  shouldShowNotice,
  type NoticeContext,
} from '../src/modules/notices/in-app-notices';
import {
  createNoticeEventTracker,
  type GroupSummaryNoticeEvent,
} from '../src/modules/notices/notice-events';
import type { GroupConversation } from '../src/modules/chat/chat.schema';

const MY_UID = 'me';

const groupEvent = (
  changes: Partial<GroupSummaryNoticeEvent> = {},
): GroupSummaryNoticeEvent => ({
  kind: 'groupSummary',
  groupId: 'G1',
  groupName: 'Equipe',
  senderUid: 'bia',
  messageId: 'm1',
  messageType: 'text',
  text: 'Preciso enviar hoje',
  isArchived: false,
  isMuted: false,
  isMentionToMe: false,
  ...changes,
});

const idleContext: NoticeContext = {
  myUid: MY_UID,
  openChatPeerUid: null,
  openGroupId: null,
  contactIds: new Set(),
  blockedIds: new Set(),
  isQuiet: false,
  isOfflineBannerVisible: false,
  isBlockingOverlayOpen: false,
};

describe('shouldShowNotice for groups (FR-PSH-001, BR-PSH-005)', () => {
  it('should show a message from a member who is not my contact', () => {
    expect(shouldShowNotice(groupEvent(), idleContext)).toBe(true);
  });

  it('should not show a message from someone I blocked (FR-GRP-005)', () => {
    expect(
      shouldShowNotice(groupEvent(), {
        ...idleContext,
        blockedIds: new Set(['bia']),
      }),
    ).toBe(false);
  });

  it('should not show my own message', () => {
    expect(
      shouldShowNotice(groupEvent({ senderUid: MY_UID }), idleContext),
    ).toBe(false);
  });

  it('should not show a message of an archived group', () => {
    expect(
      shouldShowNotice(groupEvent({ isArchived: true }), idleContext),
    ).toBe(false);
  });

  it('should not show a message of a muted group (BR-MUT-003)', () => {
    expect(shouldShowNotice(groupEvent({ isMuted: true }), idleContext)).toBe(
      false,
    );
  });

  it('should not show a system message about me in a muted group (Q-MUT-4 = A)', () => {
    expect(
      shouldShowNotice(
        groupEvent({ messageType: 'system', text: '', isMuted: true }),
        idleContext,
      ),
    ).toBe(false);
  });

  it('should not show a message while that group chat is open', () => {
    expect(
      shouldShowNotice(groupEvent(), { ...idleContext, openGroupId: 'G1' }),
    ).toBe(false);
  });

  it('should not show anything while the app is quiet', () => {
    expect(
      shouldShowNotice(groupEvent(), { ...idleContext, isQuiet: true }),
    ).toBe(false);
  });
});

describe('groupSystemNoticeText', () => {
  it('should tell me someone added me', () => {
    expect(
      groupSystemNoticeText(
        { event: 'memberAdded', senderUid: 'bia', targetUid: MY_UID },
        MY_UID,
        'Bia Lima',
      ),
    ).toBe('Bia Lima adicionou você.');
  });

  it('should tell me someone created the group with me', () => {
    expect(
      groupSystemNoticeText(
        { event: 'groupCreated', senderUid: 'bia' },
        MY_UID,
        'Bia Lima',
      ),
    ).toBe('Bia Lima criou o grupo.');
  });

  it('should not tell me about my own removal', () => {
    expect(
      groupSystemNoticeText(
        { event: 'memberRemoved', senderUid: 'bia', targetUid: MY_UID },
        MY_UID,
        'Bia Lima',
      ),
    ).toBeNull();
  });

  it('should not tell me someone else was added', () => {
    expect(
      groupSystemNoticeText(
        { event: 'memberAdded', senderUid: 'bia', targetUid: 'caio' },
        MY_UID,
        'Bia Lima',
      ),
    ).toBeNull();
  });
});

describe('resolveGroupNotice', () => {
  const readers = (message: Record<string, string> | null = null) => ({
    nameOf: jest.fn(async (_groupId: string, uid: string) =>
      uid === 'bia' ? 'Bia Lima' : 'Membro do grupo',
    ),
    readMessage: jest.fn(async () =>
      message === null ? null : { senderUid: 'bia', ...message },
    ),
  });

  it('should complete a text message with the author name', async () => {
    expect(await resolveGroupNotice(groupEvent(), MY_UID, readers())).toEqual({
      kind: 'groupMessage',
      groupId: 'G1',
      groupName: 'Equipe',
      authorName: 'Bia Lima',
      messageType: 'text',
      text: 'Preciso enviar hoje',
      isMentionToMe: false,
    });
  });

  it('should read the system message and tell me I was added', async () => {
    const notice = await resolveGroupNotice(
      groupEvent({ messageType: 'system', text: '' }),
      MY_UID,
      readers({ event: 'memberAdded', targetUid: MY_UID }),
    );

    expect(notice).toEqual({
      kind: 'groupSystem',
      groupId: 'G1',
      groupName: 'Equipe',
      text: 'Bia Lima adicionou você.',
    });
  });

  it('should drop a system message that is not about me', async () => {
    expect(
      await resolveGroupNotice(
        groupEvent({ messageType: 'system', text: '' }),
        MY_UID,
        readers({ event: 'memberLeft', targetUid: 'caio' }),
      ),
    ).toBeNull();
  });

  it('should drop a system message that cannot be read', async () => {
    expect(
      await resolveGroupNotice(
        groupEvent({ messageType: 'system', text: '' }),
        MY_UID,
        readers(null),
      ),
    ).toBeNull();
  });
});

describe('noticeContentFor groups (screens.md §19 [GRP-03])', () => {
  it('should show "{grupo} · {autor}" and the text, opening the group chat', () => {
    const content = noticeContentFor({
      kind: 'groupMessage',
      groupId: 'G1',
      groupName: 'Equipe',
      authorName: 'Bia Lima',
      messageType: 'text',
      text: 'Preciso enviar hoje',
    });

    expect(content.title).toBe('Equipe · Bia Lima');
    expect(content.text).toBe('Preciso enviar hoje');
    expect(content.announcement).toBe(
      'Nova mensagem no grupo Equipe, de Bia Lima: Preciso enviar hoje',
    );
    expect(content.leading).toEqual({
      kind: 'avatar',
      name: 'Equipe',
      uid: 'G1',
    });
    expect(content.target).toEqual({
      kind: 'groupChat',
      groupId: 'G1',
      name: 'Equipe',
    });
  });

  it('should show "Foto" for an image without caption', () => {
    const content = noticeContentFor({
      kind: 'groupMessage',
      groupId: 'G1',
      groupName: 'Equipe',
      authorName: 'Bia Lima',
      messageType: 'image',
      text: '',
    });

    expect(content.text).toBe('Foto');
    expect(content.textIcon).toBe('image-outline');
  });

  it('should show the group name as title for a system notice', () => {
    const content = noticeContentFor({
      kind: 'groupSystem',
      groupId: 'G1',
      groupName: 'Equipe',
      text: 'Bia Lima adicionou você.',
    });

    expect(content.title).toBe('Equipe');
    expect(content.text).toBe('Bia Lima adicionou você.');
    expect(content.announcement).toBe('Equipe: Bia Lima adicionou você.');
  });
});

describe('createNoticeEventTracker groups', () => {
  const group = (
    changes: Partial<GroupConversation> = {},
  ): GroupConversation => ({
    id: 'G1',
    name: 'Equipe',
    lastMessageId: 'm1',
    lastMessage: 'Oi',
    lastMessageType: 'text',
    lastSenderUid: 'bia',
    updatedAt: 1000,
    unreadCount: 1,
    ...changes,
  });

  it('should take the first list as the base, without events (BR-PSH-004)', () => {
    const tracker = createNoticeEventTracker();

    expect(tracker.groups([group()])).toEqual([]);
  });

  it('should report a new message in a group', () => {
    const tracker = createNoticeEventTracker();
    tracker.groups([group()]);

    const events = tracker.groups([
      group({
        lastMessageId: 'm2',
        lastMessage: 'Tudo certo?',
        unreadCount: 2,
      }),
    ]);

    expect(events).toEqual([
      {
        kind: 'groupSummary',
        groupId: 'G1',
        groupName: 'Equipe',
        senderUid: 'bia',
        messageId: 'm2',
        messageType: 'text',
        text: 'Tudo certo?',
        isArchived: false,
        isMuted: false,
        isMentionToMe: false,
      },
    ]);
  });

  it('should report a group that appears with an unread message (I was added)', () => {
    const tracker = createNoticeEventTracker();
    tracker.groups([]);

    expect(
      tracker.groups([group({ lastMessageType: 'system', lastMessage: '' })]),
    ).toHaveLength(1);
  });

  it('should mark the readmission of a muted group I had left as muted (FR-MUT-002)', () => {
    const tracker = createNoticeEventTracker();
    tracker.groups([group({ mutedAt: 5, unreadCount: 0 })]);

    expect(
      tracker.groups([
        group({
          mutedAt: 5,
          lastMessageId: 'm2',
          lastMessageType: 'system',
          lastMessage: '',
        }),
      ]),
    ).toEqual([expect.objectContaining({ isMuted: true })]);
  });

  it('should not report a change without a new unread message', () => {
    const tracker = createNoticeEventTracker();
    tracker.groups([group()]);

    expect(tracker.groups([group({ unreadCount: 0 })])).toEqual([]);
  });
});

describe('noticeMemberName (BR-GRP-015)', () => {
  it('should use "Membro do grupo" when the entry cannot be read and nothing else is known', async () => {
    expect(
      await noticeMemberName(() => Promise.reject(new Error('denied')), {}),
    ).toBe('Membro do grupo');
  });

  it('should use "Membro do grupo" when the entry has no name', async () => {
    expect(await noticeMemberName(async () => ({}), {})).toBe(
      'Membro do grupo',
    );
  });

  it('should use the copied name of a non-contact', async () => {
    expect(await noticeMemberName(async () => ({ name: 'Caio' }), {})).toBe(
      'Caio',
    );
  });

  it('should use my contact data when the entry of a contact is missing', async () => {
    expect(
      await noticeMemberName(async () => null, { contactName: 'Bia' }),
    ).toBe('Bia');
  });

  it('should prefer the loaded public profile of a contact', async () => {
    expect(
      await noticeMemberName(async () => ({ name: 'Bia' }), {
        contactName: 'Bia (contato)',
        publicName: 'Bia Lima',
      }),
    ).toBe('Bia Lima');
  });
});

describe('mention notice (STEP-MEN-02, FR-MEN-003, BR-MEN-006)', () => {
  const mentionEvent = (changes: Partial<GroupSummaryNoticeEvent> = {}) =>
    groupEvent({ isMentionToMe: true, ...changes });

  describe('shouldShowNotice', () => {
    it('should show a mention in a group that is not muted', () => {
      expect(shouldShowNotice(mentionEvent(), idleContext)).toBe(true);
    });

    it('should show a mention in a muted group (BR-MUT-006)', () => {
      expect(
        shouldShowNotice(mentionEvent({ isMuted: true }), idleContext),
      ).toBe(true);
    });

    it('should keep hiding an ordinary message in a muted group', () => {
      expect(
        shouldShowNotice(groupEvent({ isMuted: true }), idleContext),
      ).toBe(false);
    });

    it('should not show a mention in an archived group (BR-PSH-002)', () => {
      expect(
        shouldShowNotice(
          mentionEvent({ isArchived: true, isMuted: true }),
          idleContext,
        ),
      ).toBe(false);
    });

    it('should not show a mention from someone I blocked (BR-MEN-002)', () => {
      expect(
        shouldShowNotice(mentionEvent({ isMuted: true }), {
          ...idleContext,
          blockedIds: new Set(['bia']),
        }),
      ).toBe(false);
    });

    it('should treat a message from someone who blocked me as ordinary (no mark reaches me)', () => {
      // A regra nega a menção de quem me bloqueou; o evento chega sem marca.
      expect(
        shouldShowNotice(groupEvent({ isMuted: true }), idleContext),
      ).toBe(false);
      expect(shouldShowNotice(groupEvent(), idleContext)).toBe(true);
    });

    it('should not show a mention while that group chat is open', () => {
      expect(
        shouldShowNotice(mentionEvent(), { ...idleContext, openGroupId: 'G1' }),
      ).toBe(false);
    });

    it('should not show a mention while a sheet or alert is open (BR-PSH-007)', () => {
      expect(
        shouldShowNotice(mentionEvent(), {
          ...idleContext,
          isBlockingOverlayOpen: true,
        }),
      ).toBe(false);
    });
  });

  describe('createNoticeEventTracker', () => {
    const summary = (
      changes: Partial<GroupConversation> = {},
    ): GroupConversation => ({
      id: 'G1',
      name: 'Equipe',
      lastMessageId: 'm1',
      lastMessage: 'Oi',
      lastMessageType: 'text',
      lastSenderUid: 'bia',
      updatedAt: 1000,
      unreadCount: 1,
      ...changes,
    });
    const mentionedMessage = summary({
      lastMessageId: 'm2',
      lastMessage: '@Eu e @Caio, olhem',
      updatedAt: 2000,
      unreadCount: 2,
      lastMentionAt: 2000,
      lastMentionBy: 'bia',
    });

    it('should report one mention event for a message that mentions me and another member', () => {
      const tracker = createNoticeEventTracker();
      tracker.groups([summary()]);

      expect(tracker.groups([mentionedMessage])).toEqual([
        expect.objectContaining({ messageId: 'm2', isMentionToMe: true }),
      ]);
    });

    it('should report an ordinary message when the mark is from an earlier message', () => {
      const tracker = createNoticeEventTracker();
      tracker.groups([mentionedMessage]);

      expect(
        tracker.groups([
          {
            ...mentionedMessage,
            lastMessageId: 'm3',
            lastSenderUid: 'caio',
            updatedAt: 3000,
            unreadCount: 3,
          },
        ]),
      ).toEqual([expect.objectContaining({ isMentionToMe: false })]);
    });

    it('should not report anything when the mentioned message is edited (Q-MEN-5 = A)', () => {
      const tracker = createNoticeEventTracker();
      tracker.groups([mentionedMessage]);

      expect(
        tracker.groups([
          { ...mentionedMessage, lastMessage: '@Eu e @Caio, olhem agora' },
        ]),
      ).toEqual([]);
    });
  });

  describe('noticeContentFor', () => {
    const content = noticeContentFor({
      kind: 'groupMessage',
      groupId: 'G1',
      groupName: 'Equipe',
      authorName: 'Bia Lima',
      messageType: 'text',
      text: '@Eu olha isso',
      isMentionToMe: true,
    });

    it('should split the title so only the group name shrinks', () => {
      expect(content.title).toBe('Equipe');
      expect(content.titleFixed).toBe(' · Bia Lima mencionou você');
    });

    it('should put the "@" seal on the group avatar', () => {
      expect(content.leading).toEqual({
        kind: 'avatar',
        name: 'Equipe',
        uid: 'G1',
        seal: 'mention',
      });
    });

    it('should announce who mentioned me, where and the text', () => {
      expect(content.text).toBe('@Eu olha isso');
      expect(content.announcement).toBe(
        'Bia Lima mencionou você no grupo Equipe: @Eu olha isso',
      );
      expect(content.target).toEqual({
        kind: 'groupChat',
        groupId: 'G1',
        name: 'Equipe',
      });
    });
  });

  it('should pass the mention flag through resolveGroupNotice', async () => {
    const notice = await resolveGroupNotice(mentionEvent(), MY_UID, {
      nameOf: jest.fn(async () => 'Bia Lima'),
      readMessage: jest.fn(async () => null),
    });

    expect(notice).toEqual(expect.objectContaining({ isMentionToMe: true }));
  });
});
