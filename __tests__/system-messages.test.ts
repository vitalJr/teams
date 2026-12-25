import {
  systemMessageAccessibilityLabel,
  systemMessageText,
  textParts,
} from '../src/lib/system-messages';

const NAMES: Record<string, string> = { bia: 'Bia Lima', caio: 'Caio Reis' };
const nameOf = (uid: string) => NAMES[uid] ?? 'Membro do grupo';
const textOf = (fields: Parameters<typeof systemMessageText>[0]) =>
  systemMessageText(fields, 'ana', nameOf).text;

describe('systemMessageText (BR-GRP-004, screens.md §25.2)', () => {
  it('should say who created the group', () => {
    expect(textOf({ event: 'groupCreated', senderUid: 'bia' })).toBe(
      'Bia Lima criou o grupo',
    );
  });

  it('should use "Você" when I am the actor (P-GRP-D3)', () => {
    expect(textOf({ event: 'groupCreated', senderUid: 'ana' })).toBe(
      'Você criou o grupo',
    );
  });

  it('should name the actor and the target of an addition', () => {
    expect(
      textOf({ event: 'memberAdded', senderUid: 'bia', targetUid: 'caio' }),
    ).toBe('Bia Lima adicionou Caio Reis');
  });

  it('should use "você" when I am the target', () => {
    expect(
      textOf({ event: 'memberAdded', senderUid: 'bia', targetUid: 'ana' }),
    ).toBe('Bia Lima adicionou você');
  });

  it('should describe a removal of me', () => {
    expect(
      textOf({ event: 'memberRemoved', senderUid: 'bia', targetUid: 'ana' }),
    ).toBe('Bia Lima removeu você');
  });

  it('should say "Você removeu" when I removed someone', () => {
    expect(
      textOf({ event: 'memberRemoved', senderUid: 'ana', targetUid: 'caio' }),
    ).toBe('Você removeu Caio Reis');
  });

  it('should name who left', () => {
    expect(
      textOf({ event: 'memberLeft', senderUid: 'caio', targetUid: 'caio' }),
    ).toBe('Caio Reis saiu');
  });

  it('should say "Você saiu" when I left', () => {
    expect(
      textOf({ event: 'memberLeft', senderUid: 'ana', targetUid: 'ana' }),
    ).toBe('Você saiu');
  });

  it('should quote the new name written in the rename message', () => {
    expect(
      textOf({ event: 'groupRenamed', senderUid: 'bia', name: 'Projeto' }),
    ).toBe('Bia Lima renomeou o grupo para "Projeto"');
  });

  it('should drop the new name when the rename message has none', () => {
    expect(textOf({ event: 'groupRenamed', senderUid: 'bia' })).toBe(
      'Bia Lima renomeou o grupo',
    );
  });

  it('should describe a promotion to admin', () => {
    expect(
      textOf({ event: 'adminPromoted', senderUid: 'bia', targetUid: 'ana' }),
    ).toBe('Bia Lima tornou você administrador');
  });

  it('should show the unsupported text for an unknown event', () => {
    expect(textOf({ event: 'pollCreated', senderUid: 'bia' })).toBe(
      'Mensagem não suportada nesta versão.',
    );
  });

  it('should show the unsupported text when an addition has no target', () => {
    expect(textOf({ event: 'memberAdded', senderUid: 'bia' })).toBe(
      'Mensagem não suportada nesta versão.',
    );
  });

  it('should use "Membro do grupo" for a person whose entry cannot be read (Q-GRP-3 = A)', () => {
    expect(
      textOf({ event: 'memberAdded', senderUid: 'zed', targetUid: 'caio' }),
    ).toBe('Membro do grupo adicionou Caio Reis');
  });

  it('should mark both names for the bold style', () => {
    const result = systemMessageText(
      { event: 'memberAdded', senderUid: 'bia', targetUid: 'caio' },
      'ana',
      nameOf,
    );

    expect(result.nameRanges).toEqual([
      { start: 0, length: 8 },
      { start: 19, length: 9 },
    ]);
  });
});

describe('textParts', () => {
  it('should split the text into plain parts and names, in order', () => {
    expect(
      textParts('Bia adicionou você', [
        { start: 0, length: 3 },
        { start: 14, length: 4 },
      ]),
    ).toEqual([
      { start: 0, text: 'Bia', isName: true },
      { start: 3, text: ' adicionou ', isName: false },
      { start: 14, text: 'você', isName: true },
    ]);
  });

  it('should keep a text without names whole', () => {
    expect(textParts('Mensagem não suportada nesta versão.', [])).toEqual([
      { start: 0, text: 'Mensagem não suportada nesta versão.', isName: false },
    ]);
  });
});

describe('systemMessageAccessibilityLabel', () => {
  it('should read the text and then the time (§25.8)', () => {
    expect(systemMessageAccessibilityLabel('Diego Rocha saiu', '10:40')).toBe(
      'Diego Rocha saiu, 10:40',
    );
  });
});
