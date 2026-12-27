import {
  firstName,
  groupChatAccess,
  groupConversationPreview,
  groupHeaderAccessibilityLabel,
  groupHistoryStartLabel,
  groupPeopleUids,
  groupQueryStart,
  groupSpokenName,
  memberDisplayName,
  memberPhoto,
  membersSubtitle,
  membershipOf,
} from '../src/lib/group-chat';
import { DELETED_USER_NAME } from '../src/lib/deleted-users';
import { systemMessageText } from '../src/lib/system-messages';

describe('memberDisplayName (BR-PRF-006, screens.md §25.1)', () => {
  it('should prefer the public profile name of a contact', () => {
    expect(
      memberDisplayName({
        copiedName: 'Bia',
        contactName: 'Bia (contato)',
        publicName: 'Bia Lima',
      }),
    ).toBe('Bia Lima');
  });

  it('should use the copied name of a contact while the profile is loading', () => {
    expect(
      memberDisplayName({ copiedName: 'Bia', contactName: 'Bia (contato)' }),
    ).toBe('Bia');
  });

  it('should use my contact data when the entry of a contact cannot be read (Q-GRP-3 = A)', () => {
    expect(memberDisplayName({ contactName: 'Bia (contato)' })).toBe(
      'Bia (contato)',
    );
  });

  it('should use the copied name of someone who is not a contact', () => {
    expect(memberDisplayName({ copiedName: 'Caio Reis' })).toBe('Caio Reis');
  });

  it('should show "Membro do grupo" for a non-contact without a readable entry', () => {
    expect(memberDisplayName({})).toBe('Membro do grupo');
  });

  it('should ignore a blank copied name', () => {
    expect(memberDisplayName({ copiedName: '   ' })).toBe('Membro do grupo');
  });

  it('should ignore the public profile of someone who is not a contact', () => {
    expect(
      memberDisplayName({ copiedName: 'Caio', publicName: 'Caio Público' }),
    ).toBe('Caio');
  });
});

describe('memberPhoto', () => {
  it('should show the photo of a contact', () => {
    expect(memberPhoto({ contactName: 'Bia', publicPhoto: 'data:x' })).toBe(
      'data:x',
    );
  });

  it('should never show the photo of a non-contact', () => {
    expect(memberPhoto({ publicPhoto: 'data:x' })).toBeUndefined();
  });
});

describe('firstName', () => {
  it('should take the first word of the name', () => {
    expect(firstName('  Bruno  Alves Costa ')).toBe('Bruno');
  });
});

describe('groupQueryStart (BR-GRP-003, BR-MSG-005)', () => {
  it('should start at joinedAt without a clear', () => {
    expect(groupQueryStart(100, undefined)).toBe(100);
  });

  it('should start right after clearedAt when I cleared after joining', () => {
    expect(groupQueryStart(100, 200)).toBe(201);
  });

  it('should keep joinedAt when the clear is older than the readmission (Q-DM-6 = A)', () => {
    expect(groupQueryStart(300, 200)).toBe(300);
  });
});

describe('membershipOf', () => {
  it('should be active without leftAt', () => {
    expect(membershipOf({ joinedAt: 1 })).toEqual({
      status: 'active',
      joinedAt: 1,
    });
  });

  it('should be left with leftAt', () => {
    expect(membershipOf({ joinedAt: 1, leftAt: 5 })).toEqual({
      status: 'left',
      joinedAt: 1,
      leftAt: 5,
    });
  });

  it('should be none without an entry', () => {
    expect(membershipOf(null)).toEqual({ status: 'none' });
  });
});

describe('groupChatAccess', () => {
  it('should be unknown while my entry has not arrived', () => {
    expect(groupChatAccess(undefined)).toBe('unknown');
  });

  it('should be open for an active member', () => {
    expect(groupChatAccess({ status: 'active', joinedAt: 1 })).toBe('open');
  });

  it('should be read-only after I left or was removed (BR-GRP-011)', () => {
    expect(groupChatAccess({ status: 'left', joinedAt: 1, leftAt: 2 })).toBe(
      'readOnly',
    );
  });
});

describe('membersSubtitle', () => {
  it('should use the singular for one member', () => {
    expect(membersSubtitle(1)).toBe('1 membro');
  });

  it('should use the plural for more members', () => {
    expect(membersSubtitle(4)).toBe('4 membros');
  });
});

describe('groupHeaderAccessibilityLabel (§25.8)', () => {
  it('should read the name, "grupo" and the members', () => {
    expect(groupHeaderAccessibilityLabel('Equipe', '4 membros')).toBe(
      'Equipe, grupo, 4 membros',
    );
  });

  it('should leave the members out when they are unknown', () => {
    expect(groupHeaderAccessibilityLabel('Equipe', undefined)).toBe(
      'Equipe, grupo',
    );
  });
});

describe('groupHistoryStartLabel (§25.2)', () => {
  it('should show "Início da conversa" to a founder', () => {
    expect(
      groupHistoryStartLabel({
        isLeftWindowFull: false,
        joinedAt: 100,
        queryStart: 100,
        groupCreatedAt: 100,
      }),
    ).toBe('Início da conversa');
  });

  it('should show "Você entrou no grupo" to someone added later', () => {
    expect(
      groupHistoryStartLabel({
        isLeftWindowFull: false,
        joinedAt: 500,
        queryStart: 500,
        groupCreatedAt: 100,
      }),
    ).toBe('Você entrou no grupo');
  });

  it('should show "Início da conversa" after clearing the conversation (Q1 = A)', () => {
    expect(
      groupHistoryStartLabel({
        isLeftWindowFull: false,
        joinedAt: 500,
        queryStart: 901,
        groupCreatedAt: 100,
      }),
    ).toBe('Início da conversa');
  });

  it('should say older messages are unavailable when the left window is full (Q-DM-5 = a)', () => {
    expect(
      groupHistoryStartLabel({
        isLeftWindowFull: true,
        joinedAt: 100,
        queryStart: 100,
        groupCreatedAt: 100,
      }),
    ).toBe('Mensagens anteriores não estão disponíveis.');
  });
});

describe('groupConversationPreview (§25.6)', () => {
  const text = (senderUid: string) => ({
    type: 'text',
    text: 'Preciso enviar hoje',
    senderUid,
  });

  it('should prefix my message with "Você: "', () => {
    expect(groupConversationPreview(text('ana'), 'ana', {}).text).toBe(
      'Você: Preciso enviar hoje',
    );
  });

  it('should prefix the first name of another member', () => {
    expect(
      groupConversationPreview(text('bia'), 'ana', {
        authorName: 'Bruno Alves',
      }).text,
    ).toBe('Bruno: Preciso enviar hoje');
  });

  it('should show the text without a prefix while the author name is unknown', () => {
    expect(groupConversationPreview(text('bia'), 'ana', {}).text).toBe(
      'Preciso enviar hoje',
    );
  });

  it('should prefix "Foto" for an image without caption', () => {
    const preview = groupConversationPreview(
      { type: 'image', text: '', senderUid: 'bia' },
      'ana',
      { authorName: 'Bruno Alves' },
    );

    expect(preview.text).toBe('Bruno: Foto');
    expect(preview.icon).toBe('image-outline');
  });

  it('should show the system text without a prefix (P-GRP-D2 = A)', () => {
    expect(
      groupConversationPreview(
        { type: 'system', text: '', senderUid: 'bia' },
        'ana',
        { systemText: 'Diego Rocha saiu', authorName: 'Bia' },
      ).text,
    ).toBe('Diego Rocha saiu');
  });

  it('should leave the line empty while the system text is not available', () => {
    expect(
      groupConversationPreview(
        { type: 'system', text: '', senderUid: 'bia' },
        'ana',
        {},
      ).text,
    ).toBe('');
  });

  it('should leave the line empty when I deleted the last message for me', () => {
    expect(
      groupConversationPreview({ ...text('bia'), isHidden: true }, 'ana', {
        authorName: 'Bia',
      }).text,
    ).toBe('');
  });
});

describe('groupSpokenName', () => {
  it('should start with "Grupo " for the screen reader (D45)', () => {
    expect(groupSpokenName('Equipe')).toBe('Grupo Equipe');
  });
});

describe('groupPeopleUids', () => {
  it('should list authors and system targets once each', () => {
    expect(
      groupPeopleUids([
        { senderUid: 'bia' },
        { senderUid: 'bia', targetUid: 'caio' },
        { senderUid: 'ana' },
      ]),
    ).toEqual(['bia', 'caio', 'ana']);
  });
});

describe('groupConversationPreview of a message deleted for everyone (§30.4)', () => {
  it('should not prefix the author name (D56)', () => {
    expect(
      groupConversationPreview(
        { type: 'deleted', text: '', senderUid: 'bia' },
        'ana',
        { authorName: 'Bruno Alves' },
      ).text,
    ).toBe('Mensagem apagada');
  });
});

describe('a deleted account in the group (STEP-DEL-01, S-DEL-4)', () => {
  it('should name a contact with the marker "Usuário excluído" over the public profile', () => {
    expect(
      memberDisplayName({
        isDeleted: true,
        contactName: 'Ana',
        publicName: 'Ana Souza',
        copiedName: 'Ana S.',
      }),
    ).toBe(DELETED_USER_NAME);
  });

  it('should name a non-contact with the marker "Usuário excluído" over the copied name', () => {
    expect(memberDisplayName({ isDeleted: true, copiedName: 'Bia' })).toBe(
      DELETED_USER_NAME,
    );
  });

  it('should name a member with the marker and no source "Usuário excluído", not "Membro do grupo"', () => {
    expect(memberDisplayName({ isDeleted: true })).toBe(DELETED_USER_NAME);
  });

  it('should keep the current name when there is no marker', () => {
    expect(memberDisplayName({ isDeleted: false, copiedName: 'Bia' })).toBe(
      'Bia',
    );
  });

  it('should drop the photo of a contact with the marker', () => {
    expect(
      memberPhoto({
        isDeleted: true,
        contactName: 'Ana',
        publicPhoto: 'data:image/jpeg;base64,AAAA',
      }),
    ).toBeUndefined();
  });

  it('should prefix the group preview with the whole "Usuário excluído", not the first name', () => {
    const preview = groupConversationPreview(
      { type: 'text', text: 'oi', senderUid: 'ana' },
      'me',
      { authorName: DELETED_USER_NAME },
    );
    expect(preview.text).toBe('Usuário excluído: oi');
  });

  it('should use "Usuário excluído" in the system messages', () => {
    const nameOf = (uid: string) => (uid === 'ana' ? DELETED_USER_NAME : 'Bia');
    expect(
      systemMessageText(
        { senderUid: 'me', event: 'memberAdded', targetUid: 'ana' },
        'me',
        nameOf,
      ).text,
    ).toBe('Você adicionou Usuário excluído');
    expect(
      systemMessageText(
        { senderUid: 'ana', event: 'memberLeft', targetUid: 'ana' },
        'me',
        nameOf,
      ).text,
    ).toBe('Usuário excluído saiu');
  });
});
