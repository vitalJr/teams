import {
  canAdvance,
  keepContacts,
  MAX_SELECTED_CONTACTS,
  membersLine,
  nameCounter,
  selectionHelpText,
  toggleSelected,
} from '../src/lib/new-group';
import { GroupNameSchema } from '../src/modules/groups/group.schema';

const contactUids = (count: number) =>
  Array.from({ length: count }, (_unused, contactIndex) => `c${contactIndex}`);

describe('toggleSelected (FR-GRP-001, BR-GRP-001)', () => {
  it('should add a new contact at the end of the selection', () => {
    expect(toggleSelected(['ana'], 'bia')).toEqual({
      selected: ['ana', 'bia'],
      isOverLimit: false,
    });
  });

  it('should remove a contact that was already selected', () => {
    expect(toggleSelected(['ana', 'bia'], 'ana')).toEqual({
      selected: ['bia'],
      isOverLimit: false,
    });
  });

  it('should accept the 19th contact (20 members with me)', () => {
    const change = toggleSelected(contactUids(18), 'last');
    expect(change.isOverLimit).toBe(false);
    expect(change.selected).toHaveLength(MAX_SELECTED_CONTACTS);
  });

  it('should not select a 20th contact and report the limit', () => {
    const change = toggleSelected(contactUids(19), 'extra');
    expect(change.isOverLimit).toBe(true);
    expect(change.selected).toEqual(contactUids(19));
  });

  it('should still allow removing a contact when the limit is reached', () => {
    const change = toggleSelected(contactUids(19), 'c0');
    expect(change.isOverLimit).toBe(false);
    expect(change.selected).toHaveLength(18);
  });
});

describe('canAdvance (D26)', () => {
  it.each([
    [0, false],
    [1, false],
    [2, true],
    [19, true],
  ])('with %i contacts should be %s', (selectedCount, expected) => {
    expect(canAdvance(selectedCount)).toBe(expected);
  });
});

describe('selectionHelpText', () => {
  it.each([0, 1])(
    'should ask for at least 2 contacts with %i selected',
    count => {
      expect(selectionHelpText(count)).toBe('Escolha pelo menos 2 contatos.');
    },
  );

  it.each([
    [2, '2 de 19 selecionados'],
    [19, '19 de 19 selecionados'],
  ])('with %i selected should say "%s"', (selectedCount, expected) => {
    expect(selectionHelpText(selectedCount)).toBe(expected);
  });
});

describe('keepContacts', () => {
  it('should drop a selected uid that is no longer a contact, keeping the order', () => {
    expect(
      keepContacts(['bia', 'caio', 'ana'], new Set(['ana', 'bia'])),
    ).toEqual(['bia', 'ana']);
  });
});

describe('nameCounter', () => {
  it('should count the name without the spaces at the ends', () => {
    expect(nameCounter('  Equipe  ')).toBe('6/60');
  });

  it('should show 0/60 for an empty name', () => {
    expect(nameCounter('')).toBe('0/60');
  });
});

describe('membersLine', () => {
  it('should count me together with the selected contacts', () => {
    expect(membersLine(2)).toBe('Membros: 3 (você e mais 2)');
  });
});

describe('GroupNameSchema (BR-GRP-008)', () => {
  it.each(['', '   '])(
    'should reject %j with "Digite o nome do grupo."',
    name => {
      const result = GroupNameSchema.safeParse(name);
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe('Digite o nome do grupo.');
    },
  );

  it('should remove the spaces at the ends', () => {
    expect(GroupNameSchema.parse('  Projeto  ')).toBe('Projeto');
  });

  it('should accept 60 characters and reject 61', () => {
    expect(GroupNameSchema.safeParse('A'.repeat(60)).success).toBe(true);
    expect(GroupNameSchema.safeParse('A'.repeat(61)).success).toBe(false);
  });
});
