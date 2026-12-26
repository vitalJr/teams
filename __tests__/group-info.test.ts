import {
  groupInfoRows,
  leaveConfirmation,
  leaveOutcome,
  memberRowLabel,
  otherActiveUids,
  type MemberRecord,
} from '../src/lib/group-info';

const admin = (id: string, joinedAt = 1): MemberRecord => ({
  id,
  role: 'admin',
  joinedAt,
});
const member = (id: string, joinedAt = 1): MemberRecord => ({
  id,
  role: 'member',
  joinedAt,
});
const left = (record: MemberRecord): MemberRecord => ({ ...record, leftAt: 9 });

const NAMES: Record<string, string> = {
  ana: 'Ana Souza',
  bia: 'Bia Lima',
  caio: 'Caio Reis',
  davi: 'Davi Costa',
};
const nameOf = (memberUid: string) => NAMES[memberUid] ?? 'Membro do grupo';

describe('leaveOutcome (FR-GRP-003, BR-GRP-005)', () => {
  it('should be a plain exit for a member who is not an admin', () => {
    expect(leaveOutcome([admin('ana'), member('bia')], 'bia')).toEqual({
      kind: 'member',
    });
  });

  it('should be a plain exit for an admin when another admin is active', () => {
    expect(
      leaveOutcome([admin('ana'), admin('bia'), member('caio')], 'ana'),
    ).toEqual({ kind: 'member' });
  });

  it('should promote the active member with the smallest joinedAt when I am the last admin', () => {
    expect(
      leaveOutcome(
        [admin('ana', 1), member('bia', 30), member('caio', 20)],
        'ana',
      ),
    ).toEqual({ kind: 'lastAdmin', nextAdminUid: 'caio' });
  });

  it('should ignore members who left when choosing the oldest', () => {
    expect(
      leaveOutcome(
        [admin('ana', 1), left(member('bia', 5)), member('caio', 20)],
        'ana',
      ),
    ).toEqual({ kind: 'lastAdmin', nextAdminUid: 'caio' });
  });

  it('should ignore an admin who left when checking for another admin', () => {
    expect(
      leaveOutcome([admin('ana'), left(admin('bia')), member('caio')], 'ana'),
    ).toEqual({ kind: 'lastAdmin', nextAdminUid: 'caio' });
  });

  it('should break a joinedAt tie by uid so every device picks the same member', () => {
    expect(
      leaveOutcome([admin('ana'), member('davi', 7), member('caio', 7)], 'ana'),
    ).toEqual({ kind: 'lastAdmin', nextAdminUid: 'caio' });
  });

  it('should end the group when I am the last active member', () => {
    expect(leaveOutcome([admin('ana'), left(member('bia'))], 'ana')).toEqual({
      kind: 'lastMember',
    });
  });
});

describe('otherActiveUids', () => {
  it('should list the other active members, without me and without who left', () => {
    expect(
      otherActiveUids(
        [admin('ana'), member('bia'), left(member('caio'))],
        'ana',
      ),
    ).toEqual(['bia']);
  });
});

describe('leaveConfirmation (P-GRP-D6 = A)', () => {
  it('should explain that I stop receiving messages', () => {
    expect(leaveConfirmation('Projeto', { kind: 'member' }, nameOf)).toEqual({
      title: 'Sair do grupo Projeto?',
      message: 'Você deixará de receber as mensagens deste grupo.',
    });
  });

  it('should name who becomes admin when I am the last admin', () => {
    expect(
      leaveConfirmation(
        'Projeto',
        { kind: 'lastAdmin', nextAdminUid: 'caio' },
        nameOf,
      ).message,
    ).toBe(
      'Você deixará de receber as mensagens deste grupo. Caio Reis passará a ser administrador.',
    );
  });

  it('should use "Membro do grupo" when the next admin has no readable name', () => {
    expect(
      leaveConfirmation(
        'Projeto',
        { kind: 'lastAdmin', nextAdminUid: 'zeca' },
        nameOf,
      ).message,
    ).toContain('Membro do grupo passará a ser administrador.');
  });

  it('should say the group ends when I am the last member', () => {
    expect(
      leaveConfirmation('Projeto', { kind: 'lastMember' }, nameOf).message,
    ).toBe('Você é o último membro. O grupo será encerrado.');
  });
});

describe('groupInfoRows (D50)', () => {
  it('should put me first as "Você" and the others in alphabetical order', () => {
    const rows = groupInfoRows(
      [member('caio'), admin('bia'), member('ana'), member('davi')],
      'bia',
      nameOf,
    );
    expect(rows.map(row => row.name)).toEqual([
      'Você',
      'Ana Souza',
      'Caio Reis',
      'Davi Costa',
    ]);
    expect(rows[0]).toEqual({
      id: 'bia',
      name: 'Você',
      isAdmin: true,
      isMe: true,
    });
  });

  it('should show only active members', () => {
    const rows = groupInfoRows(
      [admin('ana'), left(member('bia')), member('caio')],
      'ana',
      nameOf,
    );
    expect(rows.map(row => row.id)).toEqual(['ana', 'caio']);
  });
});

describe('memberRowLabel', () => {
  it('should add ", administrador" for an admin', () => {
    expect(memberRowLabel({ name: 'Você', isAdmin: true })).toBe(
      'Você, administrador',
    );
  });

  it('should be just the name for a member', () => {
    expect(memberRowLabel({ name: 'Bia Lima', isAdmin: false })).toBe(
      'Bia Lima',
    );
  });
});
