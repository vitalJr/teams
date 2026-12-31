// "Baixar meus dados" (STEP-DEL-03, BR-DEL-014): regras puras do arquivo.
import {
  byOldestSentAt,
  createExportCancellation,
  directPartnerName,
  exportAuthorName,
  ExportCancelledError,
  exportFileName,
  lastMessages,
  readAllPages,
  receivedScrapAuthorName,
  toExportDate,
  toExportedMessage,
  visibleMessages,
  writtenCommentPostName,
  writtenScrapProfileName,
  type ExportSourceMessage,
  type FetchedPage,
} from '../src/lib/data-export';

const THUMBNAIL = 'data:image/jpeg;base64,AAAA';
const SENT_AT_MS = Date.UTC(2026, 11, 27, 14, 30, 0);

const baseMessage = (
  fields: Partial<ExportSourceMessage>,
): ExportSourceMessage => ({
  id: 'm1',
  type: 'text',
  senderUid: 'ana',
  text: 'Oi',
  createdAt: SENT_AT_MS,
  ...fields,
});

const context = {
  myUid: 'me',
  nameOf: (uid: string) => (uid === 'ana' ? 'Ana Souza' : 'Outro'),
  systemText: () => 'Ana adicionou você',
};

describe('toExportedMessage', () => {
  it('should export a text message with the author name and the ISO date', () => {
    expect(toExportedMessage(baseMessage({}), context)).toEqual({
      author: 'Ana Souza',
      sentAt: '2026-12-27T14:30:00.000Z',
      type: 'text',
      text: 'Oi',
    });
  });

  it('should export a mention as the text as written, without the uid map (BR-MEN-011)', () => {
    const exported = toExportedMessage(
      { ...baseMessage({ text: '@Bia pode revisar?' }), mentions: { bia: 'Bia' } },
      context,
    );

    expect(exported).toEqual({
      author: 'Ana Souza',
      sentAt: '2026-12-27T14:30:00.000Z',
      type: 'text',
      text: '@Bia pode revisar?',
    });
  });

  it('should name my own messages "Você"', () => {
    const exported = toExportedMessage(baseMessage({ senderUid: 'me' }), context);
    expect(exported.author).toBe('Você');
  });

  it('should export an image with the thumbnail and the caption, never the attachment', () => {
    const exported = toExportedMessage(
      baseMessage({
        type: 'image',
        text: 'Praia',
        image: { thumbnail: THUMBNAIL },
      }),
      context,
    );
    expect(exported).toEqual({
      author: 'Ana Souza',
      sentAt: '2026-12-27T14:30:00.000Z',
      type: 'image',
      text: 'Praia',
      thumbnail: THUMBNAIL,
    });
  });

  it('should keep an image without a valid thumbnail with only the caption', () => {
    const exported = toExportedMessage(
      baseMessage({ type: 'image', text: '' }),
      context,
    );
    expect(exported).toEqual({
      author: 'Ana Souza',
      sentAt: '2026-12-27T14:30:00.000Z',
      type: 'image',
      text: '',
    });
  });

  it('should export a message deleted for everyone only as "Mensagem apagada"', () => {
    const exported = toExportedMessage(
      baseMessage({
        type: 'image',
        text: 'segredo',
        image: { thumbnail: THUMBNAIL },
        deletedAt: SENT_AT_MS + 1,
      }),
      context,
    );
    expect(exported).toEqual({
      author: 'Ana Souza',
      sentAt: '2026-12-27T14:30:00.000Z',
      type: 'deleted',
      text: 'Mensagem apagada',
    });
  });

  it('should mark an edited message', () => {
    const exported = toExportedMessage(
      baseMessage({ editedAt: SENT_AT_MS + 1 }),
      context,
    );
    expect(exported.edited).toBe(true);
  });

  it('should export a system message with the app text and no author', () => {
    const exported = toExportedMessage(baseMessage({ type: 'system' }), context);
    expect(exported).toEqual({
      sentAt: '2026-12-27T14:30:00.000Z',
      type: 'system',
      text: 'Ana adicionou você',
    });
  });

  it('should export an unknown type with the unsupported notice', () => {
    const exported = toExportedMessage(baseMessage({ type: 'poll' }), context);
    expect(exported.type).toBe('unsupported');
    expect(exported.text).toBe('Mensagem não suportada nesta versão.');
  });

  it('should never include the sender uid', () => {
    const exported = toExportedMessage(baseMessage({}), context);
    expect(JSON.stringify(exported)).not.toContain('ana"');
  });
});

describe('exportAuthorName', () => {
  it('should use "Você" for me and the displayed name for others', () => {
    const nameOf = () => 'Usuário excluído';
    expect(exportAuthorName('me', 'me', nameOf)).toBe('Você');
    expect(exportAuthorName('gone', 'me', nameOf)).toBe('Usuário excluído');
  });
});

describe('directPartnerName', () => {
  it('should be "Usuário excluído" for a deleted account, whatever the copies say', () => {
    expect(
      directPartnerName({
        isDeleted: true,
        publicName: 'Ana',
        contactName: 'Ana',
        summaryName: 'Ana',
      }),
    ).toBe('Usuário excluído');
  });

  it('should prefer the current public name of a contact', () => {
    expect(
      directPartnerName({
        isDeleted: false,
        publicName: 'Ana Nova',
        contactName: 'Ana Antiga',
        summaryName: 'Ana Resumo',
      }),
    ).toBe('Ana Nova');
  });

  it('should fall back to the contact copy and then to the summary copy', () => {
    expect(
      directPartnerName({ isDeleted: false, contactName: 'Ana Contato' }),
    ).toBe('Ana Contato');
    expect(
      directPartnerName({ isDeleted: false, summaryName: 'Ana Resumo' }),
    ).toBe('Ana Resumo');
  });

  it('should use the neutral label without any name', () => {
    expect(directPartnerName({ isDeleted: false, summaryName: ' ' })).toBe(
      'Contato',
    );
  });
});

describe('visibleMessages', () => {
  const messages = [
    { id: 'c', createdAt: 300 },
    { id: 'a', createdAt: 100 },
    { id: 'b', createdAt: 200 },
  ];

  it('should leave out the messages hidden "for me"', () => {
    const visible = visibleMessages(messages, new Set(['b']), undefined);
    expect(visible.map(message => message.id)).toEqual(['a', 'c']);
  });

  it('should leave out the messages up to "Apagar conversa"', () => {
    const visible = visibleMessages(messages, new Set(), 200);
    expect(visible.map(message => message.id)).toEqual(['c']);
  });

  it('should keep everything in chronological order without filters', () => {
    const visible = visibleMessages(messages, new Set(), undefined);
    expect(visible.map(message => message.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('lastMessages', () => {
  it('should keep only the newest messages up to the limit', () => {
    const messages = Array.from({ length: 105 }, (_unused, messageIndex) => ({
      id: `m${String(messageIndex).padStart(3, '0')}`,
      createdAt: messageIndex,
    }));
    const kept = lastMessages(messages, 100);
    expect(kept).toHaveLength(100);
    expect(kept[0]?.createdAt).toBe(5);
    expect(kept[99]?.createdAt).toBe(104);
  });
});

describe('readAllPages', () => {
  type Paged = { id: string; createdAt: number };
  const history: Paged[] = Array.from({ length: 250 }, (_unused, messageIndex) => ({
    id: `m${String(messageIndex).padStart(3, '0')}`,
    createdAt: 1000 + messageIndex,
  }));

  /** Simula `endAt(cursor).limitToLast(size)`: inclui o próprio cursor. */
  const fakeFetch =
    (all: readonly Paged[], size: number) =>
    async (cursor: Paged | undefined): Promise<FetchedPage<Paged>> => {
      const upTo =
        cursor === undefined
          ? all
          : all.filter(message => message.createdAt <= cursor.createdAt);
      const page = upTo.slice(Math.max(upTo.length - size, 0));
      return { messages: page, fetchedCount: page.length };
    };

  it('should read the whole history in pages without repeating the cursor', async () => {
    const fetchPage = jest.fn(fakeFetch(history, 100));
    const read = await readAllPages(fetchPage, 100, createExportCancellation());

    expect(read).toHaveLength(250);
    expect(read.map(message => message.id)).toEqual(
      history.map(message => message.id),
    );
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('should stop after one page when the chat has fewer than a page', async () => {
    const fetchPage = jest.fn(fakeFetch(history.slice(0, 40), 100));
    const read = await readAllPages(fetchPage, 100, createExportCancellation());

    expect(read).toHaveLength(40);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it('should stop when a full page brings nothing new', async () => {
    const page = history.slice(0, 100);
    const fetchPage = jest.fn(async () => ({
      messages: page,
      fetchedCount: 100,
    }));
    const read = await readAllPages(fetchPage, 100, createExportCancellation());

    expect(read).toHaveLength(100);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it('should stop reading as soon as the generation is cancelled', async () => {
    const cancellation = createExportCancellation();
    const fetchPage = jest.fn(async (cursor: Paged | undefined) => {
      cancellation.cancel();
      return fakeFetch(history, 100)(cursor);
    });

    await expect(readAllPages(fetchPage, 100, cancellation)).rejects.toThrow(
      ExportCancelledError,
    );
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});

describe('createExportCancellation', () => {
  it('should throw only after cancel', () => {
    const cancellation = createExportCancellation();
    expect(() => cancellation.throwIfCancelled()).not.toThrow();

    cancellation.cancel();

    expect(cancellation.isCancelled()).toBe(true);
    expect(() => cancellation.throwIfCancelled()).toThrow(ExportCancelledError);
  });
});

describe('file name and dates', () => {
  it('should name the file with the local date of the generation', () => {
    expect(exportFileName(new Date(2026, 0, 5, 23, 59))).toBe(
      'prosa-meus-dados-2026-01-05.json',
    );
  });

  it('should write dates as ISO 8601 in UTC', () => {
    expect(toExportDate(SENT_AT_MS)).toBe('2026-12-27T14:30:00.000Z');
  });
});

describe('receivedScrapAuthorName (BR-SOC-015)', () => {
  it('should prefer the public name of a contact over the copied name', () => {
    expect(
      receivedScrapAuthorName({ isDeleted: false, publicName: 'Ana Nova', copiedName: 'Ana' }),
    ).toBe('Ana Nova');
  });

  it('should use the copied name when there is no public name', () => {
    expect(receivedScrapAuthorName({ isDeleted: false, copiedName: 'Carla' })).toBe('Carla');
  });

  it('should name a deleted author "Usuário excluído"', () => {
    expect(
      receivedScrapAuthorName({ isDeleted: true, publicName: 'Ana', copiedName: 'Ana' }),
    ).toBe('Usuário excluído');
  });
});

describe('writtenScrapProfileName (BR-SOC-015, S-SOC-20)', () => {
  it('should prefer the public name of a contact', () => {
    expect(
      writtenScrapProfileName({ isDeleted: false, publicName: 'Ana', summaryName: 'Ana Copia' }),
    ).toBe('Ana');
  });

  it('should fall back to the 1:1 summary name', () => {
    expect(writtenScrapProfileName({ isDeleted: false, summaryName: 'Zed' })).toBe('Zed');
  });

  it('should use "Perfil de outra pessoa" when the app has no name', () => {
    expect(writtenScrapProfileName({ isDeleted: false })).toBe('Perfil de outra pessoa');
    expect(writtenScrapProfileName({ isDeleted: false, summaryName: '  ' })).toBe(
      'Perfil de outra pessoa',
    );
  });

  it('should name a deleted owner "Usuário excluído"', () => {
    expect(writtenScrapProfileName({ isDeleted: true, publicName: 'Ana' })).toBe(
      'Usuário excluído',
    );
  });
});

describe('writtenCommentPostName (BR-SOC-015, S-SOC-20)', () => {
  it('should name my own post "Você"', () => {
    expect(writtenCommentPostName({ isMine: true, isDeleted: false, publicName: 'Eu' })).toBe('Você');
  });

  it('should use the public name of a contact', () => {
    expect(writtenCommentPostName({ isMine: false, isDeleted: false, publicName: 'Ana' })).toBe('Ana');
  });

  it('should name a deleted owner "Usuário excluído"', () => {
    expect(writtenCommentPostName({ isMine: false, isDeleted: true, publicName: 'Ana' })).toBe(
      'Usuário excluído',
    );
  });

  it('should use "Postagem de outra pessoa" when the app has no name', () => {
    expect(writtenCommentPostName({ isMine: false, isDeleted: false })).toBe(
      'Postagem de outra pessoa',
    );
  });
});

describe('byOldestSentAt', () => {
  it('should sort the oldest first', () => {
    const items = [{ sentAt: '2026-12-02T00:00:00.000Z' }, { sentAt: '2026-12-01T00:00:00.000Z' }];
    expect([...items].sort(byOldestSentAt)[0]?.sentAt).toBe('2026-12-01T00:00:00.000Z');
  });
});
