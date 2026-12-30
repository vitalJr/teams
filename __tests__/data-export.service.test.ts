// W31 — "Baixar meus dados" (STEP-DEL-03): leituras e conteúdo do arquivo
// contra um banco em memória que respeita startAt/endAt/limitToLast.
import { collectMyData } from '../src/modules/export/data-export.service';
import {
  createExportCancellation,
  ExportCancelledError,
  type DataExport,
} from '../src/lib/data-export';

type Constraint = { kind: string; value: unknown; key?: string };
type Target = { path: string; constraints: Constraint[] };
type ReadLog = { path: string; constraints: Constraint[] };

const mockTree: Record<string, any> = {};
const mockReads: ReadLog[] = [];
const mockFailingPaths = new Set<string>();
const mockDeniedPaths = new Set<string>();
let mockOnRead: ((path: string) => void) | undefined;

function mockValueAt(path: string): any {
  return path
    .split('/')
    .filter(Boolean)
    .reduce(
      (node: any, part: string) => (node == null ? null : node[part] ?? null),
      mockTree,
    );
}

/** Aplica a consulta de mensagens como o Realtime Database (por createdAt e chave). */
function mockApplyQuery(
  value: Record<string, any> | null,
  constraints: Constraint[],
): [string, any][] {
  let entries = Object.entries(value ?? {}).sort(
    ([firstKey, first], [secondKey, second]) =>
      first.createdAt - second.createdAt ||
      (firstKey < secondKey ? -1 : firstKey > secondKey ? 1 : 0),
  );
  for (const constraint of constraints) {
    if (constraint.kind === 'startAt') {
      entries = entries.filter(
        ([, item]) => item.createdAt >= (constraint.value as number),
      );
    }
    if (constraint.kind === 'endAt') {
      const end = constraint.value as number;
      entries = entries.filter(
        ([itemKey, item]) =>
          item.createdAt < end ||
          (item.createdAt === end &&
            (constraint.key === undefined || itemKey <= constraint.key)),
      );
    }
  }
  const limit = constraints.find(constraint => constraint.kind === 'limitToLast');
  return limit === undefined
    ? entries
    : entries.slice(Math.max(entries.length - (limit.value as number), 0));
}

function mockSnapshot(path: string, entries: [string, any][] | null) {
  const value =
    entries === null ? mockValueAt(path) : Object.fromEntries(entries);
  const children = entries ?? Object.entries(value ?? {});
  return {
    key: path.split('/').pop() ?? null,
    val: () => value,
    exists: () => value !== null,
    size: children.length,
    forEach: (visit: (child: any) => boolean | void) => {
      for (const [childKey, childValue] of children) {
        if (
          visit({
            key: childKey,
            val: () => childValue,
            ref: { toString: () => `${path}/${childKey}` },
          })
        ) {
          return true;
        }
      }
      return false;
    },
  };
}

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => ({ path, constraints: [] }),
  query: (target: Target, ...constraints: Constraint[]) => ({
    path: target.path,
    constraints,
  }),
  orderByChild: (value: string) => ({ kind: 'orderByChild', value }),
  startAt: (value: number) => ({ kind: 'startAt', value }),
  endAt: (value: number, key?: string) => ({ kind: 'endAt', value, key }),
  limitToLast: (value: number) => ({ kind: 'limitToLast', value }),
  get: async (target: Target) => {
    mockReads.push({ path: target.path, constraints: target.constraints });
    mockOnRead?.(target.path);
    if (mockFailingPaths.has(target.path)) {
      throw new Error('network');
    }
    if (mockDeniedPaths.has(target.path)) {
      throw Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
    }
    return target.constraints.length === 0
      ? mockSnapshot(target.path, null)
      : mockSnapshot(
          target.path,
          mockApplyQuery(mockValueAt(target.path), target.constraints),
        );
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const PHOTO = 'data:image/jpeg;base64,PHOTO';
const THUMBNAIL = 'data:image/jpeg;base64,THUMB';
const ACTIVE_GROUP = 'G1234567890123456789';
const LEFT_GROUP = 'H1234567890123456789';
const NOW = new Date(Date.UTC(2026, 11, 27, 12, 0, 0));

const summary = (updatedAt: number, extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'x',
  lastMessage: '',
  lastMessageType: 'text',
  lastSenderUid: 'me',
  updatedAt,
  unreadCount: 0,
  ...extra,
});

const text = (senderUid: string, createdAt: number, body = 'oi') => ({
  type: 'text',
  senderUid,
  text: body,
  createdAt,
});

function manyMessages(
  count: number,
  firstCreatedAt: number,
  senderOf: (messageIndex: number) => string,
): Record<string, unknown> {
  const messages: Record<string, unknown> = {};
  for (let messageIndex = 0; messageIndex < count; messageIndex += 1) {
    const id = `n${String(messageIndex).padStart(4, '0')}`;
    messages[id] = text(senderOf(messageIndex), firstCreatedAt + messageIndex);
  }
  return messages;
}

function seedTree() {
  Object.assign(mockTree, {
    users: { me: { name: 'Eu', email: 'eu@x.com', createdAt: 1 } },
    publicProfiles: {
      me: { name: 'Eu', photo: PHOTO, updatedAt: 1 },
      ana: { name: 'Ana Nova', updatedAt: 1 },
    },
    deletedUsers: { gone: { deletedAt: 5 } },
    contacts: {
      me: {
        ana: { name: 'Ana Antiga', email: 'ana@x.com', createdAt: 10 },
        gone: { name: 'Gone', email: 'gone@x.com', createdAt: 11 },
      },
    },
    blocks: { me: { bob: { name: 'Bob', email: 'bob@x.com', createdAt: 20 } } },
    contactRequests: {
      me: { caio: { name: 'Caio', email: 'caio@x.com', createdAt: 25 } },
    },
    sentRequests: { me: { dani: { email: 'dani@x.com', createdAt: 30 } } },
    conversations: {
      me: {
        ana_me: summary(500, { clearedAt: 1050, archivedAt: 1 }),
        me_zed: summary(400, { name: 'Zed Copia' }),
        [ACTIVE_GROUP]: summary(600, { name: 'Projeto' }),
        [LEFT_GROUP]: summary(300, { name: 'Antigo' }),
      },
    },
    hiddenMessages: { me: { ana_me: { a3: true } } },
    messages: {
      ana_me: {
        a1: text('ana', 1000, 'antes de apagar a conversa'),
        a2: text('ana', 1100, 'olá'),
        a3: text('ana', 1200, 'escondida'),
        a4: {
          type: 'image',
          senderUid: 'me',
          text: 'Praia',
          image: { thumbnail: THUMBNAIL, width: 800, height: 600 },
          createdAt: 1300,
        },
        a5: { type: 'text', senderUid: 'ana', createdAt: 1400, deletedAt: 1500 },
      },
      me_zed: manyMessages(250, 1000, messageIndex =>
        messageIndex % 2 === 0 ? 'zed' : 'me',
      ),
      [ACTIVE_GROUP]: {
        g0: text('ana', 1500, 'antes de eu entrar'),
        g1: {
          type: 'system',
          senderUid: 'ana',
          event: 'memberAdded',
          targetUid: 'me',
          createdAt: 2100,
        },
        g2: text('gone', 2200),
        g3: text('xavi', 2300),
        g4: text('ana', 2400),
      },
      [LEFT_GROUP]: {
        ...manyMessages(130, 1000, () => 'yan'),
        late: text('yan', 6000, 'depois da saída'),
      },
    },
    attachments: { ana_me: { a4: 'data:image/jpeg;base64,FULL' } },
    chats: {
      [ACTIVE_GROUP]: { name: 'Projeto Atual', createdAt: 1000, createdBy: 'ana' },
      [LEFT_GROUP]: { name: 'Antigo Atual', createdAt: 100, createdBy: 'yan' },
    },
    chatMembers: {
      [ACTIVE_GROUP]: {
        me: { role: 'member', joinedAt: 2000 },
        ana: { role: 'admin', joinedAt: 1000, name: 'Ana Copia' },
        gone: { role: 'member', joinedAt: 1000, name: 'Gone Copia' },
        xavi: { role: 'member', joinedAt: 1000, name: 'Xavi' },
      },
      [LEFT_GROUP]: {
        me: { role: 'member', joinedAt: 100, leftAt: 5000 },
        yan: { role: 'admin', joinedAt: 100, name: 'Yan' },
      },
    },
  });
}

beforeEach(() => {
  for (const key of Object.keys(mockTree)) {
    delete mockTree[key];
  }
  mockReads.length = 0;
  mockFailingPaths.clear();
  mockDeniedPaths.clear();
  // Quem saiu não lê a lista inteira de membros (regra).
  mockDeniedPaths.add(`chatMembers/${LEFT_GROUP}`);
  mockOnRead = undefined;
  seedTree();
});

const collect = (): Promise<DataExport> =>
  collectMyData('me', createExportCancellation(), NOW);

const conversationNamed = (data: DataExport, name: string) => {
  const conversation = data.conversations.find(item => item.name === name);
  if (conversation === undefined) {
    throw new Error(`Conversa ${name} não exportada`);
  }
  return conversation;
};

describe('collectMyData — profile and lists', () => {
  it('should identify the format and the generation time', async () => {
    const data = await collect();
    expect(data.format).toBe('prosa-meus-dados');
    expect(data.version).toBe(1);
    expect(data.exportedAt).toBe('2026-12-27T12:00:00.000Z');
  });

  it('should export my name, e-mail and compact photo', async () => {
    const data = await collect();
    expect(data.profile).toEqual({
      name: 'Eu',
      email: 'eu@x.com',
      photo: PHOTO,
    });
  });

  it('should export the rich profile fields (STEP-SOC-01, BR-SOC-015)', async () => {
    mockTree.socialProfiles = {
      me: { mood: 'Feliz', aboutMe: 'Sobre mim', interests: 'Fotos', updatedAt: 1 },
    };
    const data = await collect();
    expect(data.richProfile).toEqual({
      mood: 'Feliz',
      aboutMe: 'Sobre mim',
      interests: 'Fotos',
    });
    expect(mockReads.map(read => read.path)).toContain('socialProfiles/me');
  });

  it('should export empty rich profile fields as null', async () => {
    mockTree.socialProfiles = { me: { mood: 'Feliz', updatedAt: 1 } };
    const data = await collect();
    expect(data.richProfile).toEqual({ mood: 'Feliz', aboutMe: null, interests: null });
  });

  it('should export a rich profile never filled as three nulls', async () => {
    const data = await collect();
    expect(data.richProfile).toEqual({ mood: null, aboutMe: null, interests: null });
  });

  it('should fail the whole export when the rich profile cannot be read', async () => {
    mockFailingPaths.add('socialProfiles/me');
    await expect(collect()).rejects.toThrow('network');
  });

  it('should export contacts with the current name and without deleted accounts', async () => {
    const data = await collect();
    expect(data.contacts).toEqual([
      {
        name: 'Ana Nova',
        email: 'ana@x.com',
        addedAt: new Date(10).toISOString(),
      },
    ]);
  });

  it('should export blocked users and received and sent requests', async () => {
    const data = await collect();
    expect(data.blockedUsers).toEqual([
      { name: 'Bob', email: 'bob@x.com', blockedAt: new Date(20).toISOString() },
    ]);
    expect(data.requests.received).toEqual([
      {
        name: 'Caio',
        email: 'caio@x.com',
        receivedAt: new Date(25).toISOString(),
      },
    ]);
    expect(data.requests.sent).toEqual([
      { name: '', email: 'dani@x.com', sentAt: new Date(30).toISOString() },
    ]);
  });
});

describe('collectMyData — conversations', () => {
  it('should list the conversations from the most recent', async () => {
    const data = await collect();
    expect(data.conversations.map(item => item.name)).toEqual([
      'Projeto Atual',
      'Ana Nova',
      'Zed Copia',
      'Antigo Atual',
    ]);
  });

  it('should leave out hidden messages and those up to "Apagar conversa" in a 1:1 chat', async () => {
    const data = await collect();
    const chat = conversationNamed(data, 'Ana Nova');
    expect(chat.type).toBe('direct');
    expect(chat.archived).toBe(true);
    expect(chat.messages.map(message => message.text)).toEqual([
      'olá',
      'Praia',
      'Mensagem apagada',
    ]);
  });

  it('should start the 1:1 query right after clearedAt', async () => {
    await collect();
    const chatRead = mockReads.find(read => read.path === 'messages/ana_me');
    expect(chatRead?.constraints).toContainEqual({
      kind: 'startAt',
      value: 1051,
    });
  });

  it('should export images with the thumbnail and the caption and never read attachments', async () => {
    const data = await collect();
    const image = conversationNamed(data, 'Ana Nova').messages[1];
    expect(image).toMatchObject({
      author: 'Você',
      type: 'image',
      text: 'Praia',
      thumbnail: THUMBNAIL,
    });
    expect(mockReads.some(read => read.path.startsWith('attachments'))).toBe(
      false,
    );
  });

  it('should export a message deleted for everyone without its content', async () => {
    const data = await collect();
    const deleted = conversationNamed(data, 'Ana Nova').messages[2];
    expect(deleted).toEqual({
      author: 'Ana Nova',
      sentAt: new Date(1400).toISOString(),
      type: 'deleted',
      text: 'Mensagem apagada',
    });
  });

  it('should read a long chat in pages of at most 100 and export all of it', async () => {
    const data = await collect();
    const chat = conversationNamed(data, 'Zed Copia');
    expect(chat.messages).toHaveLength(250);
    const pages = mockReads.filter(read => read.path === 'messages/me_zed');
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      const limit = page.constraints.find(
        constraint => constraint.kind === 'limitToLast',
      );
      expect(limit?.value).toBeLessThanOrEqual(100);
    }
  });

  it('should name a non-contact 1:1 partner by the summary copy', async () => {
    const data = await collect();
    const chat = conversationNamed(data, 'Zed Copia');
    expect(chat.messages[0]?.author).toBe('Zed Copia');
    expect(chat.messages[1]?.author).toBe('Você');
  });

  it('should export an active group only from my joining, with the displayed names', async () => {
    const data = await collect();
    const group = conversationNamed(data, 'Projeto Atual');
    expect(group.left).toBe(false);
    expect(group.messages).toEqual([
      {
        sentAt: new Date(2100).toISOString(),
        type: 'system',
        text: 'Ana Nova adicionou você',
      },
      {
        author: 'Usuário excluído',
        sentAt: new Date(2200).toISOString(),
        type: 'text',
        text: 'oi',
      },
      {
        author: 'Xavi',
        sentAt: new Date(2300).toISOString(),
        type: 'text',
        text: 'oi',
      },
      {
        author: 'Ana Nova',
        sentAt: new Date(2400).toISOString(),
        type: 'text',
        text: 'oi',
      },
    ]);
  });

  it('should query the active group from max(joinedAt, clearedAt + 1)', async () => {
    await collect();
    const groupRead = mockReads.find(
      read => read.path === `messages/${ACTIVE_GROUP}`,
    );
    expect(groupRead?.constraints).toContainEqual({
      kind: 'startAt',
      value: 2000,
    });
  });

  it('should export only the last 100 messages up to the exit of a group I left', async () => {
    const data = await collect();
    const group = conversationNamed(data, 'Antigo Atual');
    expect(group.left).toBe(true);
    expect(group.messages).toHaveLength(100);
    expect(group.messages[0]?.sentAt).toBe(new Date(1030).toISOString());
    expect(group.messages[99]?.sentAt).toBe(new Date(1129).toISOString());
    expect(group.messages[0]?.author).toBe('Yan');
    const reads = mockReads.filter(read => read.path === `messages/${LEFT_GROUP}`);
    expect(reads).toHaveLength(1);
    expect(reads[0]?.constraints).toContainEqual({
      kind: 'endAt',
      value: 5000,
      key: undefined,
    });
  });

  it('should leave out hidden messages in groups too', async () => {
    mockTree.hiddenMessages.me[ACTIVE_GROUP] = { g3: true };
    const data = await collect();
    const group = conversationNamed(data, 'Projeto Atual');
    expect(group.messages.map(message => message.author)).not.toContain('Xavi');
  });

  it('should never put uids in the file nor e-mails in the messages', async () => {
    const data = await collect();
    const messagesJson = JSON.stringify(data.conversations);
    for (const uid of ['me', 'ana', 'gone', 'xavi', 'yan', 'zed', 'bob']) {
      expect(JSON.stringify(data)).not.toContain(`"${uid}"`);
    }
    expect(messagesJson).not.toContain('@');
  });
});

describe('collectMyData — scraps (STEP-SOC-02, BR-SOC-015)', () => {
  const scrap = (authorUid: string, authorName: string, createdAt: number, body = 'oi') => ({
    authorUid,
    authorName,
    text: body,
    createdAt,
  });

  it('should export no scraps when there are none', async () => {
    const data = await collect();
    expect(data.scraps).toEqual({ received: [], written: [] });
  });

  it('should name received scraps by the public name of a contact, the copied name otherwise, oldest first', async () => {
    mockTree.scraps = {
      me: {
        s2: scrap('carla', 'Carla Copia', 3000, 'segundo'),
        s1: scrap('ana', 'Ana Copia', 2000, 'primeiro'),
      },
    };
    const data = await collect();
    expect(data.scraps.received).toEqual([
      { author: 'Ana Nova', sentAt: new Date(2000).toISOString(), text: 'primeiro' },
      { author: 'Carla Copia', sentAt: new Date(3000).toISOString(), text: 'segundo' },
    ]);
  });

  it('should name the author of a received scrap with a deletion marker as "Usuário excluído"', async () => {
    mockTree.scraps = { me: { s1: scrap('gone', 'Gone', 2000) } };
    const data = await collect();
    expect(data.scraps.received[0]?.author).toBe('Usuário excluído');
  });

  it('should read the received scraps in pages of at most 50 and export all of them', async () => {
    const many: Record<string, unknown> = {};
    for (let scrapIndex = 0; scrapIndex < 120; scrapIndex += 1) {
      many[`s${String(scrapIndex).padStart(3, '0')}`] = scrap('ana', 'Ana', 1000 + scrapIndex);
    }
    mockTree.scraps = { me: many };
    const data = await collect();
    const pageReads = mockReads.filter(read => read.path === 'scraps/me');
    expect(data.scraps.received).toHaveLength(120);
    expect(pageReads.length).toBeGreaterThanOrEqual(3);
    for (const read of pageReads) {
      expect(read.constraints).toContainEqual({ kind: 'orderByChild', value: 'createdAt' });
      expect(read.constraints).toContainEqual({ kind: 'limitToLast', value: 50 });
    }
  });

  it('should export the scraps I wrote by reading each one by id, naming the profile as the app does', async () => {
    mockTree.socialOut = {
      me: {
        scraps: {
          w1: { ownerUid: 'ana' },
          w2: { ownerUid: 'zed' },
          w3: { ownerUid: 'carla' },
          w4: { ownerUid: 'gone' },
        },
      },
    };
    mockTree.scraps = {
      ana: { w1: scrap('me', 'Eu', 4000, 'para Ana') },
      zed: { w2: scrap('me', 'Eu', 5000, 'para Zed') },
      carla: { w3: scrap('me', 'Eu', 6000, 'para Carla') },
      gone: { w4: scrap('me', 'Eu', 7000, 'para quem saiu') },
    };
    const data = await collect();
    expect(data.scraps.written).toEqual([
      { profile: 'Ana Nova', sentAt: new Date(4000).toISOString(), text: 'para Ana' },
      { profile: 'Zed Copia', sentAt: new Date(5000).toISOString(), text: 'para Zed' },
      { profile: 'Perfil de outra pessoa', sentAt: new Date(6000).toISOString(), text: 'para Carla' },
      { profile: 'Usuário excluído', sentAt: new Date(7000).toISOString(), text: 'para quem saiu' },
    ]);
    expect(mockReads.map(read => read.path)).toEqual(
      expect.arrayContaining(['socialOut/me/scraps', 'scraps/ana/w1', 'scraps/zed/w2']),
    );
  });

  it('should skip a written scrap already deleted by the owner (missing or denied by id)', async () => {
    mockTree.socialOut = {
      me: { scraps: { w1: { ownerUid: 'ana' }, w2: { ownerUid: 'carla' } } },
    };
    mockDeniedPaths.add('scraps/carla/w2');
    const data = await collect();
    expect(data.scraps.written).toEqual([]);
  });

  it('should never put uids in the scraps part of the file', async () => {
    mockTree.scraps = { me: { s1: scrap('carla', 'Carla', 2000) } };
    mockTree.socialOut = { me: { scraps: { w1: { ownerUid: 'carla' } } } };
    mockTree.scraps.carla = { w1: scrap('me', 'Eu', 3000) };
    const data = await collect();
    expect(JSON.stringify(data.scraps)).not.toContain('"carla"');
    expect(JSON.stringify(data.scraps)).not.toContain('"me"');
  });
});

describe('collectMyData — comments (STEP-SOC-06, BR-SOC-015)', () => {
  const comment = (createdAt: number, body: string) => ({
    authorUid: 'me',
    authorName: 'Eu',
    text: body,
    createdAt,
  });

  it('should export no comments when I wrote none', async () => {
    const data = await collect();
    expect(data.comments).toEqual([]);
  });

  it('should export my comments by id, naming the post owner as the app does, oldest first', async () => {
    mockTree.socialOut = {
      me: {
        comments: {
          c2: { postAuthorUid: 'ana', postId: 'p1' },
          c1: { postAuthorUid: 'me', postId: 'p2' },
          c3: { postAuthorUid: 'gone', postId: 'p3' },
        },
      },
    };
    mockTree.comments = {
      ana: { p1: { c2: comment(5000, 'na Ana') } },
      me: { p2: { c1: comment(4000, 'na minha') } },
      gone: { p3: { c3: comment(6000, 'em quem saiu') } },
    };
    const data = await collect();
    expect(data.comments).toEqual([
      { post: 'Você', sentAt: new Date(4000).toISOString(), text: 'na minha' },
      { post: 'Ana Nova', sentAt: new Date(5000).toISOString(), text: 'na Ana' },
      { post: 'Usuário excluído', sentAt: new Date(6000).toISOString(), text: 'em quem saiu' },
    ]);
    expect(JSON.stringify(data.comments)).not.toContain('"ana"');
  });

  it('should skip a comment that is gone (missing or denied by id)', async () => {
    mockTree.socialOut = {
      me: { comments: { c1: { postAuthorUid: 'ana', postId: 'p1' }, c2: { postAuthorUid: 'carla', postId: 'p2' } } },
    };
    mockDeniedPaths.add('comments/carla/p2/c2');
    const data = await collect();
    expect(data.comments).toEqual([]);
  });
});

describe('collectMyData — testimonials (STEP-SOC-03, BR-SOC-015)', () => {
  const testimonial = (
    authorName: string,
    createdAt: number,
    body: string,
    extra: Record<string, unknown> = {},
  ) => ({ authorName, text: body, createdAt, updatedAt: createdAt + 1, ...extra });

  it('should export no testimonials when there are none', async () => {
    const data = await collect();
    expect(data.testimonials).toEqual({ received: [], written: [] });
  });

  it('should export received testimonials, pending and approved, named as the app does, oldest first', async () => {
    mockTree.testimonialsPending = {
      me: { carla: testimonial('Carla Copia', 3000, 'pendente', { wasApproved: true }) },
    };
    mockTree.testimonialsApproved = {
      me: {
        ana: testimonial('Ana Copia', 2000, 'aprovado', { approvedAt: 2500 }),
        gone: testimonial('Gone', 1000, 'de quem saiu', { approvedAt: 1500 }),
      },
    };
    const data = await collect();
    expect(data.testimonials.received).toEqual([
      {
        author: 'Usuário excluído',
        status: 'approved',
        sentAt: new Date(1000).toISOString(),
        updatedAt: new Date(1001).toISOString(),
        text: 'de quem saiu',
      },
      {
        author: 'Ana Nova',
        status: 'approved',
        sentAt: new Date(2000).toISOString(),
        updatedAt: new Date(2001).toISOString(),
        text: 'aprovado',
      },
      {
        author: 'Carla Copia',
        status: 'pending',
        sentAt: new Date(3000).toISOString(),
        updatedAt: new Date(3001).toISOString(),
        text: 'pendente',
      },
    ]);
  });

  it('should export the testimonials I wrote by reading each profile by id, naming the profile as the app does', async () => {
    mockTree.socialOut = { me: { testimonials: { ana: true, zed: true, carla: true } } };
    mockTree.testimonialsPending = { ana: { me: testimonial('Eu', 4000, 'para Ana') } };
    mockTree.testimonialsApproved = {
      zed: { me: testimonial('Eu', 5000, 'para Zed', { approvedAt: 5500 }) },
      carla: { me: testimonial('Eu', 6000, 'para Carla', { approvedAt: 6500 }) },
    };
    const data = await collect();
    expect(data.testimonials.written).toEqual([
      {
        profile: 'Ana Nova',
        status: 'pending',
        sentAt: new Date(4000).toISOString(),
        updatedAt: new Date(4001).toISOString(),
        text: 'para Ana',
      },
      {
        profile: 'Zed Copia',
        status: 'approved',
        sentAt: new Date(5000).toISOString(),
        updatedAt: new Date(5001).toISOString(),
        text: 'para Zed',
      },
      {
        profile: 'Perfil de outra pessoa',
        status: 'approved',
        sentAt: new Date(6000).toISOString(),
        updatedAt: new Date(6001).toISOString(),
        text: 'para Carla',
      },
    ]);
    expect(mockReads.map(read => read.path)).toEqual(
      expect.arrayContaining([
        'socialOut/me/testimonials',
        'testimonialsPending/ana/me',
        'testimonialsApproved/zed/me',
      ]),
    );
  });

  it('should skip a written testimonial already deleted (missing or denied by id)', async () => {
    mockTree.socialOut = { me: { testimonials: { ana: true, carla: true } } };
    mockDeniedPaths.add('testimonialsPending/carla/me');
    mockDeniedPaths.add('testimonialsApproved/carla/me');
    const data = await collect();
    expect(data.testimonials.written).toEqual([]);
  });

  it('should never put uids in the testimonials part of the file', async () => {
    mockTree.testimonialsPending = { me: { carla: testimonial('Carla', 2000, 'oi') } };
    mockTree.socialOut = { me: { testimonials: { carla: true } } };
    mockTree.testimonialsApproved = {
      carla: { me: testimonial('Eu', 3000, 'oi', { approvedAt: 3500 }) },
    };
    const data = await collect();
    expect(JSON.stringify(data.testimonials)).not.toContain('"carla"');
    expect(JSON.stringify(data.testimonials)).not.toContain('"me"');
  });
});

describe('collectMyData — visits (STEP-SOC-08, BR-SOC-015)', () => {
  it('should export the visit setting off and no visits by default', async () => {
    const data = await collect();
    expect(data.visits).toEqual({ shareVisits: false, made: [] });
  });

  it('should export my visit setting', async () => {
    mockTree.visitSettings = { me: { shareVisits: true, updatedAt: 1 } };
    const data = await collect();
    expect(data.visits.shareVisits).toBe(true);
  });

  it('should export the visits I made by id, naming the profile as the app does, oldest first', async () => {
    mockTree.socialOut = { me: { visits: { ana: true, zed: true, carla: true, gone: true, old: true } } };
    mockTree.visits = {
      ana: { me: { visitedAt: 9000 } },
      zed: { me: { visitedAt: 5000 } },
      carla: { me: { visitedAt: 6000 } },
      gone: { me: { visitedAt: 7000 } },
    };
    const data = await collect();
    expect(data.visits.made).toEqual([
      { profile: 'Zed Copia', visitedAt: new Date(5000).toISOString() },
      { profile: 'Perfil de outra pessoa', visitedAt: new Date(6000).toISOString() },
      { profile: 'Usuário excluído', visitedAt: new Date(7000).toISOString() },
      { profile: 'Ana Nova', visitedAt: new Date(9000).toISOString() },
    ]);
    expect(mockReads.map(read => read.path)).toEqual(
      expect.arrayContaining(['visitSettings/me', 'socialOut/me/visits', 'visits/ana/me', 'visits/old/me']),
    );
  });

  it('should never put a uid in the exported visits', async () => {
    mockTree.socialOut = { me: { visits: { carla: true } } };
    mockTree.visits = { carla: { me: { visitedAt: 6000 } } };
    const data = await collect();
    expect(JSON.stringify(data.visits)).not.toContain('carla');
  });
});

describe('collectMyData — posts (STEP-SOC-04, BR-SOC-015)', () => {
  const PREVIEW = 'data:image/jpeg;base64,PREVIEW';
  const post = (createdAt: number, extra: Record<string, unknown> = {}) => ({
    createdAt,
    likeCount: 0,
    commentCount: 0,
    ...extra,
  });

  it('should export no posts when there are none', async () => {
    const data = await collect();
    expect(data.posts).toEqual([]);
  });

  it('should export my posts oldest first, with text, counts and null for no text', async () => {
    mockTree.posts = {
      me: {
        p2: post(3000, { photo: { width: 800, height: 600 }, likeCount: 2 }),
        p1: post(2000, { text: 'Olá', commentCount: 1 }),
      },
    };
    mockTree.postPreviews = { me: { p2: { image: PREVIEW, createdAt: 3000 } } };
    const data = await collect();
    expect(data.posts).toEqual([
      {
        publishedAt: new Date(2000).toISOString(),
        text: 'Olá',
        likeCount: 0,
        commentCount: 1,
      },
      {
        publishedAt: new Date(3000).toISOString(),
        text: null,
        likeCount: 2,
        commentCount: 0,
        preview: PREVIEW,
      },
    ]);
  });

  it('should read only the preview of a post with a photo, never postPhotos', async () => {
    mockTree.posts = {
      me: { p1: post(2000, { photo: { width: 10, height: 10 } }), p2: post(2100, { text: 'só texto' }) },
    };
    mockTree.postPreviews = { me: { p1: { image: PREVIEW, createdAt: 2000 } } };
    mockTree.postPhotos = { me: { p1: 'data:image/jpeg;base64,FULL' } };
    await collect();
    expect(mockReads.some(read => read.path.startsWith('postPhotos'))).toBe(false);
    expect(mockReads.filter(read => read.path.startsWith('postPreviews')).map(read => read.path)).toEqual([
      'postPreviews/me/p1',
    ]);
  });

  it('should export a post with a photo but no readable preview without the preview', async () => {
    mockTree.posts = { me: { p1: post(2000, { photo: { width: 10, height: 10 } }) } };
    const data = await collect();
    expect(data.posts[0]).not.toHaveProperty('preview');
  });

  it('should read my posts in pages of at most 50 and export all of them', async () => {
    const many: Record<string, unknown> = {};
    for (let postIndex = 0; postIndex < 120; postIndex += 1) {
      many[`p${String(postIndex).padStart(3, '0')}`] = post(1000 + postIndex, { text: 'x' });
    }
    mockTree.posts = { me: many };
    const data = await collect();
    const pageReads = mockReads.filter(read => read.path === 'posts/me');
    expect(data.posts).toHaveLength(120);
    expect(pageReads.length).toBeGreaterThanOrEqual(3);
    for (const read of pageReads) {
      expect(read.constraints).toContainEqual({ kind: 'orderByChild', value: 'createdAt' });
      expect(read.constraints).toContainEqual({ kind: 'limitToLast', value: 50 });
    }
  });
});

describe('collectMyData — failures and cancellation', () => {
  it('should reject when any read fails', async () => {
    mockFailingPaths.add('messages/me_zed');
    await expect(collect()).rejects.toThrow('network');
  });

  it('should stop reading messages once cancelled', async () => {
    const cancellation = createExportCancellation();
    mockOnRead = path => {
      if (path === 'hiddenMessages/me') {
        cancellation.cancel();
      }
    };

    await expect(collectMyData('me', cancellation, NOW)).rejects.toThrow(
      ExportCancelledError,
    );
    expect(mockReads.some(read => read.path.startsWith('messages/'))).toBe(
      false,
    );
  });
});
