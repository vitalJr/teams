import { AppError } from '../src/lib/errors';
import {
  activeUidsExcept,
  addSelectionHelpText,
  adminNotice,
  canPromote,
  canRemove,
  hasGroupNameChange,
  isActiveAdmin,
  MAX_GROUP_MEMBERS,
  memberActions,
  membersAddedMessage,
  promoteConfirmation,
  promotedMessage,
  promoteFailedMessage,
  planMembersToAdd,
  remainingSlots,
  removeConfirmation,
  runAdminAction,
  toAdminOutcome,
  type AdminActionOutcome,
} from '../src/lib/group-admin';
import type { MemberRecord } from '../src/lib/group-info';
import { toggleSelected } from '../src/lib/new-group';

const admin = (id: string): MemberRecord => ({ id, role: 'admin', joinedAt: 1 });
const member = (id: string): MemberRecord => ({ id, role: 'member', joinedAt: 1 });
const left = (record: MemberRecord): MemberRecord => ({ ...record, leftAt: 9 });

const activeMembers = (count: number) =>
  Array.from({ length: count }, (_unused, memberIndex) =>
    member(`m${memberIndex}`),
  );

describe('isActiveAdmin (BR-GRP-017)', () => {
  it('should be true for an active admin', () => {
    expect(isActiveAdmin([admin('ana'), member('bia')], 'ana')).toBe(true);
  });

  it('should be false for a member who is not an admin', () => {
    expect(isActiveAdmin([admin('ana'), member('bia')], 'bia')).toBe(false);
  });

  it('should be false for an admin who left or was removed', () => {
    expect(isActiveAdmin([left(admin('ana'))], 'ana')).toBe(false);
  });

  it('should be false without a readable member list', () => {
    expect(isActiveAdmin(null, 'ana')).toBe(false);
    expect(isActiveAdmin(undefined, 'ana')).toBe(false);
  });
});

describe('memberActions (screens.md §29.2, BR-GRP-012)', () => {
  it('should offer profile, promote and remove to an admin viewing a contact who is a member', () => {
    expect(
      memberActions({
        isViewerAdmin: true,
        isContact: true,
        member: { role: 'member' },
      }),
    ).toEqual(['profile', 'promote', 'remove']);
  });

  it('should not offer promote for someone who is already an admin', () => {
    expect(
      memberActions({
        isViewerAdmin: true,
        isContact: false,
        member: { role: 'admin' },
      }),
    ).toEqual(['remove']);
  });

  it('should not offer promote for someone who left', () => {
    expect(
      memberActions({
        isViewerAdmin: true,
        isContact: false,
        member: { role: 'member', leftAt: 9 },
      }),
    ).toEqual(['remove']);
  });

  it('should offer only the profile to someone who is not an admin', () => {
    expect(
      memberActions({
        isViewerAdmin: false,
        isContact: true,
        member: { role: 'member' },
      }),
    ).toEqual(['profile']);
  });

  it('should offer nothing to a non admin viewing a non contact', () => {
    expect(
      memberActions({
        isViewerAdmin: false,
        isContact: false,
        member: { role: 'member' },
      }),
    ).toEqual([]);
  });
});

describe('planMembersToAdd (W21, BR-GRP-001, §9)', () => {
  it('should skip who is already an active member', () => {
    const plan = planMembersToAdd(
      [admin('ana'), member('bia')],
      [{ uid: 'bia' }, { uid: 'caio' }],
    );
    expect(plan.toAdd).toEqual([{ uid: 'caio' }]);
    expect(plan.isOverLimit).toBe(false);
  });

  it('should keep who left, for readmission (BR-GRP-013)', () => {
    const plan = planMembersToAdd(
      [admin('ana'), left(member('bia'))],
      [{ uid: 'bia' }],
    );
    expect(plan.toAdd).toEqual([{ uid: 'bia' }]);
  });

  it('should accept reaching exactly 20 active members', () => {
    const plan = planMembersToAdd(activeMembers(19), [{ uid: 'new' }]);
    expect(plan.isOverLimit).toBe(false);
  });

  it('should flag going over 20 active members', () => {
    const plan = planMembersToAdd(activeMembers(19), [
      { uid: 'new1' },
      { uid: 'new2' },
    ]);
    expect(plan.isOverLimit).toBe(true);
  });

  it('should not count who left towards the limit', () => {
    const members = [...activeMembers(19), left(member('gone'))];
    expect(planMembersToAdd(members, [{ uid: 'new' }]).isOverLimit).toBe(
      false,
    );
  });
});

describe('canRemove and canPromote (S-GRP-8, S-GRP-1)', () => {
  const members = [admin('ana'), member('bia'), left(member('caio'))];

  it('should allow removing an active member, admin or not', () => {
    expect(canRemove(members, 'bia')).toBe(true);
    expect(canRemove(members, 'ana')).toBe(true);
  });

  it('should have no effect removing who already left or has no entry', () => {
    expect(canRemove(members, 'caio')).toBe(false);
    expect(canRemove(members, 'davi')).toBe(false);
  });

  it('should allow promoting only an active member', () => {
    expect(canPromote(members, 'bia')).toBe(true);
    expect(canPromote(members, 'ana')).toBe(false);
    expect(canPromote(members, 'caio')).toBe(false);
  });

  it('should allow removing with 3 active members (BR-GRP-016)', () => {
    expect(
      canRemove([admin('ana'), member('bia'), member('caio')], 'caio'),
    ).toBe(true);
  });
});

describe('activeUidsExcept', () => {
  it('should list the active members without the excluded ones', () => {
    expect(
      activeUidsExcept(
        [admin('ana'), member('bia'), member('caio'), left(member('davi'))],
        ['ana', 'caio'],
      ),
    ).toEqual(['bia']);
  });
});

describe('add selection (screens.md §29.5)', () => {
  it('should leave 20 − active slots', () => {
    expect(remainingSlots(4)).toBe(16);
    expect(remainingSlots(MAX_GROUP_MEMBERS)).toBe(0);
    expect(remainingSlots(25)).toBe(0);
  });

  it('should ask whom to add with nothing selected', () => {
    expect(addSelectionHelpText(0, 16)).toBe('Escolha quem adicionar.');
  });

  it('should show "{n} de {k} selecionados"', () => {
    expect(addSelectionHelpText(1, 16)).toBe('1 de 16 selecionados');
  });

  it('should not mark more than the free slots', () => {
    expect(toggleSelected(['a', 'b'], 'c', 2)).toEqual({
      selected: ['a', 'b'],
      isOverLimit: true,
    });
  });
});

describe('texts (BR-GRP-018, FR-GRP-007)', () => {
  it('should say one member or n members added', () => {
    expect(membersAddedMessage(1)).toBe('Membro adicionado.');
    expect(membersAddedMessage(2)).toBe('2 membros adicionados.');
  });

  it('should describe the promotion that cannot be undone (P-GRP-D8 = A)', () => {
    expect(promoteConfirmation('Bruno')).toEqual({
      title: 'Tornar Bruno administrador?',
      message:
        'Bruno poderá adicionar e remover membros, renomear o grupo e tornar outros administradores. Isso não pode ser desfeito.',
    });
  });

  it('should confirm the removal', () => {
    expect(removeConfirmation('Diego')).toEqual({
      title: 'Remover Diego do grupo?',
      message: 'Diego deixará de receber as mensagens deste grupo.',
    });
  });

  it('should name the member in the promotion results', () => {
    expect(promotedMessage('Bruno')).toBe('Bruno agora é administrador.');
    expect(promoteFailedMessage('Bruno')).toBe(
      'Não foi possível tornar Bruno administrador. Tente de novo.',
    );
  });
});

describe('hasGroupNameChange (FR-GRP-006)', () => {
  it('should be false for the same name, also with spaces around it', () => {
    expect(hasGroupNameChange('Projeto', 'Projeto')).toBe(false);
    expect(hasGroupNameChange('  Projeto ', 'Projeto')).toBe(false);
  });

  it('should be true for another name or an empty field', () => {
    expect(hasGroupNameChange('Projeto 2027', 'Projeto')).toBe(true);
    expect(hasGroupNameChange('', 'Projeto')).toBe(true);
  });
});

describe('toAdminOutcome and adminNotice', () => {
  const texts = {
    success: (count: number) => `ok ${count}`,
    failure: 'falhou',
  };

  it('should report offline without a write', () => {
    const outcome = toAdminOutcome('offline', undefined, undefined);
    expect(adminNotice(outcome, texts)).toEqual({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });

  it('should report the count of a saved action', () => {
    const outcome = toAdminOutcome('saved', { kind: 'saved', count: 2 }, undefined);
    expect(adminNotice(outcome, texts)?.message).toBe('ok 2');
  });

  it('should show nothing when the action had no effect', () => {
    const outcome = toAdminOutcome('saved', { kind: 'unchanged' }, undefined);
    expect(outcome).toEqual({ kind: 'unchanged' });
    expect(adminNotice(outcome, texts)).toBeNull();
  });

  it('should say I am no longer an admin (BR-GRP-017)', () => {
    const outcome = toAdminOutcome(
      'failed',
      undefined,
      new AppError('not-group-admin', 'x'),
    );
    expect(adminNotice(outcome, texts)?.message).toBe(
      'Você não é mais administrador.',
    );
  });

  it('should show the limit message when the group got full', () => {
    const outcome = toAdminOutcome(
      'failed',
      undefined,
      new AppError('validation', 'Um grupo pode ter no máximo 20 membros.'),
    );
    expect(adminNotice(outcome, texts)?.message).toBe(
      'Um grupo pode ter no máximo 20 membros.',
    );
  });

  it('should not claim a failure after 10 s: the write is still queued (BR-GRP-018)', () => {
    const outcome = toAdminOutcome('timeout', undefined, undefined);
    expect(outcome).toEqual({ kind: 'timeout' });
    expect(adminNotice(outcome, texts)).toEqual({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });

  it('should show the failure text on another refusal', () => {
    expect(
      adminNotice(
        toAdminOutcome('failed', undefined, new Error('PERMISSION_DENIED')),
        texts,
      )?.message,
    ).toBe('falhou');
  });
});

describe('runAdminAction (10 s limit, late result)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  /** Uma gravação que só termina quando o teste manda. */
  function queuedWrite() {
    let finish: (result: { kind: 'saved'; count: number }) => void = () =>
      undefined;
    let refuse: (error: unknown) => void = () => undefined;
    const action = () =>
      new Promise<{ kind: 'saved'; count: number }>((resolve, reject) => {
        finish = resolve;
        refuse = reject;
      });
    return {
      action,
      finish: (result: { kind: 'saved'; count: number }) => finish(result),
      refuse: (error: unknown) => refuse(error),
    };
  }

  it('should not write and report offline without a connection', async () => {
    const action = jest.fn();
    await expect(
      runAdminAction({ isConnected: false, action, timeoutMs: 10000 }),
    ).resolves.toEqual({ kind: 'offline' });
    expect(action).not.toHaveBeenCalled();
  });

  it('should report the saved result in time, with no late call', async () => {
    const onLateOutcome = jest.fn();
    await expect(
      runAdminAction({
        isConnected: true,
        action: async () => ({ kind: 'saved', count: 1 }),
        timeoutMs: 10000,
        onLateOutcome,
      }),
    ).resolves.toEqual({ kind: 'saved', count: 1 });
    expect(onLateOutcome).not.toHaveBeenCalled();
  });

  it('should report timeout and later the real success when the queued write applies', async () => {
    const write = queuedWrite();
    const late: AdminActionOutcome[] = [];
    const running = runAdminAction({
      isConnected: true,
      action: write.action,
      timeoutMs: 10000,
      onLateOutcome: outcome => late.push(outcome),
    });
    jest.advanceTimersByTime(10000);
    await expect(running).resolves.toEqual({ kind: 'timeout' });
    write.finish({ kind: 'saved', count: 1 });
    await Promise.resolve();
    await Promise.resolve();
    expect(late).toEqual([{ kind: 'saved', count: 1 }]);
  });

  it('should report later that I am no longer an admin when the queued write is refused for that', async () => {
    const write = queuedWrite();
    const late: AdminActionOutcome[] = [];
    const running = runAdminAction({
      isConnected: true,
      action: write.action,
      timeoutMs: 10000,
      onLateOutcome: outcome => late.push(outcome),
    });
    jest.advanceTimersByTime(10000);
    await running;
    write.refuse(new AppError('not-group-admin', 'x'));
    await Promise.resolve();
    await Promise.resolve();
    expect(late).toEqual([{ kind: 'notAdmin' }]);
  });
});
