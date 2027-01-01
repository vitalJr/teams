import {
  archivedRowAccessibilityLabel,
  archivedRowSummary,
  isArchived,
  splitArchived,
} from '../src/lib/archive';
import { conversationSearchFields } from '../src/lib/format';
import { createPendingArchive } from '../src/lib/pending-archive';
import { filterBySearch } from '../src/lib/search';
import { ConversationSchema } from '../src/modules/chat/chat.schema';

const conversation = (
  id: string,
  {
    updatedAt = 100,
    archivedAt,
    unreadCount = 0,
    name = id,
    text = 'oi',
  }: {
    updatedAt?: number;
    archivedAt?: number;
    unreadCount?: number;
    name?: string;
    text?: string;
  } = {},
) => ({
  id,
  name,
  updatedAt,
  archivedAt,
  unreadCount,
  lastMessage: text,
  lastMessageType: 'text',
});

describe('isArchived', () => {
  it('should be archived while archivedAt exists (D-MSG-1)', () => {
    expect(isArchived({ archivedAt: 150 })).toBe(true);
  });

  it('should stay archived when a newer message arrives or I send one', () => {
    const archived = conversation('ana', { updatedAt: 100, archivedAt: 50 });

    const withNewerMessage = { ...archived, updatedAt: 999 };

    expect(isArchived(withNewerMessage)).toBe(true);
  });

  it('should not be archived without archivedAt (unarchived or undo)', () => {
    expect(isArchived({})).toBe(false);
  });
});

describe('splitArchived', () => {
  const ana = conversation('ana', { updatedAt: 300 });
  const bia = conversation('bia', { updatedAt: 200, archivedAt: 250 });
  const caio = conversation('caio', { updatedAt: 100 });

  it('should split the main list from the archived ones, keeping the order', () => {
    expect(splitArchived([ana, bia, caio])).toEqual({
      main: [ana, caio],
      archived: [bia],
    });
  });

  it('should keep the previous state while a write is pending', () => {
    const pending = new Map([
      ['ana', false], // arquivando: continua na principal até confirmar
      ['bia', true], // desarquivando: continua nas arquivadas
    ]);

    expect(
      splitArchived(
        [{ ...ana, archivedAt: 400 }, { ...bia, archivedAt: undefined }, caio],
        pending,
      ),
    ).toEqual({
      main: [{ ...ana, archivedAt: 400 }, caio],
      archived: [{ ...bia, archivedAt: undefined }],
    });
  });

  it('should leave archived conversations out of the search (BR-SRC-006)', () => {
    const budget = conversation('bruno', {
      name: 'Bruno',
      text: 'orçamento',
      updatedAt: 100,
      archivedAt: 200,
    });
    const { main } = splitArchived([budget, ana]);

    expect(filterBySearch(main, 'orçamento', conversationSearchFields)).toEqual(
      [],
    );
    expect(
      filterBySearch(
        splitArchived([{ ...budget, archivedAt: undefined }]).main,
        'orçamento',
        conversationSearchFields,
      ),
    ).toHaveLength(1);
  });
});

describe('archivedRowSummary', () => {
  it('should not show the row without archived conversations', () => {
    expect(archivedRowSummary([])).toBeNull();
  });

  it('should count archived conversations with unread messages, not messages (BR-MSG-010)', () => {
    expect(
      archivedRowSummary([
        { unreadCount: 4 },
        { unreadCount: 1 },
        { unreadCount: 0 },
        { unreadCount: 0 },
        { unreadCount: 0 },
      ]),
    ).toEqual({ unreadConversations: 2 });
  });

  it('should show the row without a counter when nothing is unread', () => {
    expect(archivedRowSummary([{ unreadCount: 0 }])).toEqual({
      unreadConversations: 0,
    });
  });
});

describe('archivedRowAccessibilityLabel', () => {
  it('should read the conversations with unread messages', () => {
    expect(archivedRowAccessibilityLabel(2)).toBe(
      'Arquivadas, 2 conversas com mensagens não lidas',
    );
  });

  it('should use the singular for one conversation', () => {
    expect(archivedRowAccessibilityLabel(1)).toBe(
      'Arquivadas, 1 conversa com mensagens não lidas',
    );
  });

  it('should say "mais de 99" above 99', () => {
    expect(archivedRowAccessibilityLabel(120)).toBe(
      'Arquivadas, mais de 99 conversas com mensagens não lidas',
    );
  });

  it('should read only "Arquivadas" without unread conversations', () => {
    expect(archivedRowAccessibilityLabel(0)).toBe('Arquivadas');
  });
});

describe('ConversationSchema archivedAt', () => {
  const summary = {
    lastMessageId: 'm1',
    lastMessage: 'oi',
    lastMessageType: 'text',
    lastSenderUid: 'ana',
    updatedAt: 1,
    unreadCount: 0,
  };

  it('should read archivedAt from the summary', () => {
    expect(
      ConversationSchema.parse({ ...summary, archivedAt: 5 }).archivedAt,
    ).toBe(5);
  });

  it('should accept a summary without archivedAt', () => {
    expect(ConversationSchema.parse(summary).archivedAt).toBeUndefined();
  });
});

describe('createPendingArchive', () => {
  it('should hold the previous state until the write finishes', () => {
    const pending = createPendingArchive();
    const listener = jest.fn();
    pending.subscribe(listener);

    pending.start('ana_me', false);
    expect(pending.getSnapshot().get('ana_me')).toBe(false);

    pending.finish('ana_me');
    expect(pending.getSnapshot().has('ana_me')).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('should ignore finishing a conversation that is not pending', () => {
    const pending = createPendingArchive();
    const listener = jest.fn();
    pending.subscribe(listener);

    pending.finish('ana_me');

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('archivedRowSummary with a mention mark (STEP-MEN-02)', () => {
  it('should count only unread archived conversations, not the mark', () => {
    const readWithMark = { unreadCount: 0, lastMentionAt: 5, lastMentionBy: 'bia' };
    const unreadWithMark = { unreadCount: 2, lastMentionAt: 5, lastMentionBy: 'bia' };

    expect(archivedRowSummary([readWithMark, unreadWithMark])).toEqual({
      unreadConversations: 1,
    });
  });
});
