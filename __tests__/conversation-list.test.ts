import {
  listedConversationSearchFields,
  mergeConversations,
} from '../src/lib/conversation-list';

describe('mergeConversations', () => {
  it('should put 1:1 conversations and groups in one list, newest first', () => {
    const merged = mergeConversations(
      [
        { name: 'Bia', updatedAt: 10 },
        { name: 'Caio', updatedAt: 30 },
      ],
      [{ name: 'Equipe', updatedAt: 20 }],
    );

    expect(merged.map(conversation => conversation.name)).toEqual([
      'Caio',
      'Equipe',
      'Bia',
    ]);
  });

  it('should order a tie by name', () => {
    const merged = mergeConversations(
      [{ name: 'Zeca', updatedAt: 10 }],
      [{ name: 'Ana', updatedAt: 10 }],
    );

    expect(merged.map(conversation => conversation.name)).toEqual([
      'Ana',
      'Zeca',
    ]);
  });
});

describe('listedConversationSearchFields (BR-SRC-001)', () => {
  it('should search a group by its name and the shown preview', () => {
    expect(
      listedConversationSearchFields({
        kind: 'group',
        name: 'Equipe',
        preview: { text: 'Bruno: Preciso enviar' },
      }),
    ).toEqual(['Equipe', 'Bruno: Preciso enviar']);
  });

  it('should keep the 1:1 fields unchanged', () => {
    expect(
      listedConversationSearchFields({
        kind: 'direct',
        name: 'Bia',
        lastMessageType: 'text',
        lastMessage: 'Oi',
      }),
    ).toEqual(['Bia', 'Oi']);
  });
});
