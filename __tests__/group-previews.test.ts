import type {
  DirectoryMessage,
  GroupDirectorySnapshot,
} from '../src/lib/group-directory';
import {
  groupListPreview,
  groupPreviewRequests,
  type GroupSummary,
} from '../src/lib/group-previews';

const summary = (overrides: Partial<GroupSummary> = {}): GroupSummary => ({
  id: 'G1',
  lastMessageId: 'm1',
  lastMessage: 'Oi, grupo',
  lastMessageType: 'text',
  lastSenderUid: 'bia',
  ...overrides,
});

const directory = (
  members: Record<string, { name?: string } | null> | undefined,
  messages: Record<string, DirectoryMessage | null> = {},
): GroupDirectorySnapshot => ({
  members: new Map(
    members === undefined
      ? []
      : [
          [
            'G1',
            new Map(
              Object.entries(members).map(([uid, entry]) => [
                uid,
                entry === null ? null : { id: uid, ...entry },
              ]),
            ),
          ],
        ],
  ),
  messages: new Map(Object.entries(messages)),
});

const nameOf = (_uid: string, copiedName: string | undefined) =>
  copiedName ?? 'Membro do grupo';

describe('groupPreviewRequests', () => {
  it('should ask for the author of a message from another member', () => {
    expect(
      groupPreviewRequests(summary(), 'ana', directory(undefined)),
    ).toEqual({
      memberUids: ['bia'],
    });
  });

  it('should ask for nothing when the last message is mine', () => {
    expect(
      groupPreviewRequests(
        summary({ lastSenderUid: 'ana' }),
        'ana',
        directory(undefined),
      ),
    ).toEqual({ memberUids: [] });
  });

  it('should ask for nothing when I deleted the last message for me', () => {
    expect(
      groupPreviewRequests(
        summary({ hiddenLastMessageId: 'm1' }),
        'ana',
        directory(undefined),
      ),
    ).toEqual({ memberUids: [] });
  });

  it('should ask for the system message by lastMessageId first (P-GRP-D2 = A)', () => {
    expect(
      groupPreviewRequests(
        summary({ lastMessageType: 'system', lastMessage: '' }),
        'ana',
        directory(undefined),
      ),
    ).toEqual({ memberUids: [], messageId: 'm1' });
  });

  it('should then ask for the actor and the target, without me', () => {
    expect(
      groupPreviewRequests(
        summary({ lastMessageType: 'system' }),
        'ana',
        directory(undefined, {
          'G1/m1': {
            id: 'm1',
            type: 'system',
            senderUid: 'bia',
            event: 'memberAdded',
            targetUid: 'ana',
          },
        }),
      ),
    ).toEqual({ memberUids: ['bia'] });
  });
});

describe('groupListPreview (§25.6)', () => {
  it('should prefix the author first name once the entry is read', () => {
    expect(
      groupListPreview(
        summary(),
        'ana',
        directory({ bia: { name: 'Bia Lima' } }),
        nameOf,
      ).text,
    ).toBe('Bia: Oi, grupo');
  });

  it('should show the text without prefix while the author is not read', () => {
    expect(
      groupListPreview(summary(), 'ana', directory(undefined), nameOf).text,
    ).toBe('Oi, grupo');
  });

  it('should use "Membro" when the author entry is denied (Q-GRP-3 = A)', () => {
    expect(
      groupListPreview(summary(), 'ana', directory({ bia: null }), nameOf).text,
    ).toBe('Membro: Oi, grupo');
  });

  it('should keep the line empty until the system message is read', () => {
    expect(
      groupListPreview(
        summary({ lastMessageType: 'system', lastMessage: '' }),
        'ana',
        directory(undefined),
        nameOf,
      ).text,
    ).toBe('');
  });

  it('should show the same system text as the chat once message and names are read', () => {
    expect(
      groupListPreview(
        summary({ lastMessageType: 'system', lastMessage: '' }),
        'ana',
        directory(
          { bia: { name: 'Bia Lima' } },
          {
            'G1/m1': {
              id: 'm1',
              type: 'system',
              senderUid: 'bia',
              event: 'memberAdded',
              targetUid: 'ana',
            },
          },
        ),
        nameOf,
      ).text,
    ).toBe('Bia Lima adicionou você');
  });

  it('should keep the line empty when the system message cannot be read', () => {
    expect(
      groupListPreview(
        summary({ lastMessageType: 'system', lastMessage: '' }),
        'ana',
        directory(undefined, { 'G1/m1': null }),
        nameOf,
      ).text,
    ).toBe('');
  });
});
