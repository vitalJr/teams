import {
  createLoadedMessages,
  LOADED_MESSAGES_LIMIT,
  type LoadedMessage,
} from '../src/lib/loaded-messages';
import { filterBySearch, normalizeForSearch } from '../src/lib/search';

const textMessage = (index: number, text = `mensagem ${index}`) => ({
  id: `m${index}`,
  type: 'text',
  text,
  createdAt: index,
});

/** Mensagens `from` a `to`, em ordem cronológica, como o chat as mostra. */
const range = (from: number, to: number): LoadedMessage[] =>
  Array.from({ length: to - from + 1 }, (_, offset) =>
    textMessage(from + offset),
  );

const VALID_IMAGE = {
  thumbnail: 'data:image/jpeg;base64,AAAA',
  width: 1,
  height: 1,
};

const needleOf = (term: string) => normalizeForSearch(term);

type Row = { id: string; name: string };
const ana: Row = { id: 'ana_me', name: 'Ana' };
const bruno: Row = { id: 'bruno_me', name: 'Bruno' };

describe('createLoadedMessages', () => {
  it('should search the new text of an edited message, not the original (STEP-MSG-02)', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'orçamento antigo')]);
    loaded.remember('me', 'ana_me', [textMessage(1, 'proposta nova')]);
    const snapshot = loaded.getSnapshot();

    expect(snapshot.hasMatch('me', 'ana_me', needleOf('proposta'))).toBe(true);
    expect(snapshot.hasMatch('me', 'ana_me', needleOf('orçamento'))).toBe(
      false,
    );
  });

  it('should find a conversation by an older loaded message, ignoring case and accents', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      textMessage(1, 'Rua das Flôres, 120'),
      ...range(2, 60),
    ]);

    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('FLORES')),
    ).toBe(true);
  });

  it('should keep older pages seen before when the chat is opened again', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      textMessage(1, 'flores'),
      ...range(2, 60),
    ]);

    // Ao reabrir, o chat mostra só a página mais recente.
    loaded.remember('me', 'ana_me', range(11, 60));

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'flores')).toBe(true);
  });

  it('should not find a conversation that was not opened', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'flores')]);

    expect(loaded.getSnapshot().hasMatch('me', 'bruno_me', 'flores')).toBe(
      false,
    );
  });

  it('should only search messages with 3 characters or more', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'flores')]);

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'fl')).toBe(false);
    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'flo')).toBe(true);
  });

  it('should ignore messages of a type that has no searchable text', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      { id: 'm1', type: 'system', text: 'flores', createdAt: 1 },
    ]);

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'flores')).toBe(false);
  });

  it('should find a conversation by the caption of an image (BR-ATT-011)', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      {
        id: 'm1',
        type: 'image',
        text: 'Praia de domingo',
        image: VALID_IMAGE,
        createdAt: 1,
      },
    ]);

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'praia')).toBe(true);
  });

  it('should not find the caption of an invalid image, shown as unsupported', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      { id: 'm1', type: 'image', text: 'Praia de domingo', createdAt: 1 },
    ]);

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'praia')).toBe(false);
  });

  it('should not find an image without a caption (BR-ATT-011)', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      { id: 'm1', type: 'image', text: '', image: VALID_IMAGE, createdAt: 1 },
    ]);

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'foto')).toBe(false);
  });

  it('should keep only the 500 most recent messages of a conversation', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      textMessage(0, 'flores'),
      ...range(1, LOADED_MESSAGES_LIMIT),
    ]);
    const snapshot = loaded.getSnapshot();

    expect(snapshot.hasMatch('me', 'ana_me', 'flores')).toBe(false);
    expect(snapshot.hasMatch('me', 'ana_me', 'mensagem 1')).toBe(true);
  });

  it('should reflect a message removed from what the chat shows now', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      ...range(1, 9),
      textMessage(10, 'flores'),
    ]);

    loaded.remember('me', 'ana_me', range(1, 9));

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'flores')).toBe(false);
  });

  it('should forget a deleted conversation', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'flores')]);
    loaded.remember('me', 'bruno_me', [textMessage(1, 'flores')]);

    loaded.forget('me', 'ana_me');

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'flores')).toBe(false);
    expect(loaded.getSnapshot().hasMatch('me', 'bruno_me', 'flores')).toBe(
      true,
    );
  });

  it('should forget everything when cleared', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'flores')]);

    loaded.clear();

    expect(loaded.getSnapshot().hasMatch('me', 'ana_me', 'flores')).toBe(false);
  });

  it('should never match the messages of another account', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'flores')]);

    expect(loaded.getSnapshot().hasMatch('caio', 'ana_me', 'flores')).toBe(
      false,
    );
  });

  it('should notify and change the snapshot only when the content changes', () => {
    const loaded = createLoadedMessages();
    const listener = jest.fn();
    loaded.subscribe(listener);

    loaded.remember('me', 'ana_me', range(1, 5));
    const snapshot = loaded.getSnapshot();
    loaded.remember('me', 'ana_me', range(1, 5));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(loaded.getSnapshot()).toBe(snapshot);
  });
});

describe('messages deleted for me (FR-MSG-004)', () => {
  it('should drop a hidden message that was stored before', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      textMessage(1, 'orçamento'),
      textMessage(2, 'flores'),
    ]);

    // O chat passa a mostrar só a 2: a 1 foi apagada para mim.
    loaded.remember(
      'me',
      'ana_me',
      [textMessage(2, 'flores')],
      new Set(['m1']),
    );

    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('orçamento')),
    ).toBe(false);
    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('flores')),
    ).toBe(true);
  });

  it('should drop a hidden message older than what the chat shows now', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', range(1, 3));

    loaded.remember('me', 'ana_me', range(3, 3), new Set(['m1']));

    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('mensagem 1')),
    ).toBe(false);
    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('mensagem 2')),
    ).toBe(true);
  });
});

describe('conversation search with loaded messages', () => {
  const search = (
    loaded: ReturnType<typeof createLoadedMessages>,
    rows: Row[],
    term: string,
  ) =>
    filterBySearch(
      rows,
      term,
      row => [row.name],
      (row, needle) => loaded.getSnapshot().hasMatch('me', row.id, needle),
    );

  it('should list a conversation once when the name and a message match', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'anagrama')]);

    expect(search(loaded, [ana, bruno], 'ana')).toEqual([ana]);
  });

  it('should keep the list order', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'flores')]);
    loaded.remember('me', 'bruno_me', [textMessage(1, 'flores')]);

    expect(search(loaded, [bruno, ana], 'flores')).toEqual([bruno, ana]);
  });

  it('should not find an archived conversation, which is not in the main list', () => {
    const loaded = createLoadedMessages();
    // Bruno foi aberto e depois arquivado: só Ana está na lista principal.
    loaded.remember('me', 'bruno_me', [textMessage(1, 'flores')]);

    expect(search(loaded, [ana], 'flores')).toEqual([]);
  });

  it('should take less than 300 ms per keystroke with 20 conversations of 500 messages', () => {
    const loaded = createLoadedMessages();
    const rows = Array.from({ length: 20 }, (_, index) => ({
      id: `c${index}_me`,
      name: `Contato ${index}`,
    }));
    rows.forEach(row =>
      loaded.remember(
        'me',
        row.id,
        Array.from({ length: LOADED_MESSAGES_LIMIT }, (_, index) =>
          textMessage(index, `Mensagem número ${index} sobre a reunião`),
        ),
      ),
    );
    const keystrokes = ['x', 'xy', 'xyz', 'xyzw', 'xyzwq'];

    const startedAt = performance.now();
    keystrokes.forEach(term => search(loaded, rows, term));
    const perKeystrokeMs = (performance.now() - startedAt) / keystrokes.length;

    expect(perKeystrokeMs).toBeLessThan(300);
  });
});

describe('messages deleted for everyone (STEP-MSG-03)', () => {
  it('should stop finding a message once it is deleted for everyone', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [textMessage(1, 'orçamento secreto')]);
    loaded.remember('me', 'ana_me', [{ ...textMessage(1, ''), deletedAt: 5 }]);

    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('orçamento')),
    ).toBe(false);
  });

  it('should ignore the text of a deleted message even if it comes', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      { ...textMessage(1, 'orçamento secreto'), deletedAt: 5 },
    ]);

    expect(
      loaded.getSnapshot().hasMatch('me', 'ana_me', needleOf('orçamento')),
    ).toBe(false);
  });
});

describe('forgetMessage (STEP-MSG-03, BR-SRC-010)', () => {
  it('should stop finding a message deleted for everyone while the chat is closed', () => {
    const loaded = createLoadedMessages();
    loaded.remember('me', 'ana_me', [
      textMessage(1, 'orçamento secreto'),
      textMessage(2, 'orçamento aprovado'),
    ]);

    loaded.forgetMessage('me', 'ana_me', 'm1');

    const snapshot = loaded.getSnapshot();
    expect(snapshot.hasMatch('me', 'ana_me', needleOf('secreto'))).toBe(false);
    expect(snapshot.hasMatch('me', 'ana_me', needleOf('aprovado'))).toBe(true);
  });

  it('should not notify when the message was not stored', () => {
    const loaded = createLoadedMessages();
    const listener = jest.fn();
    loaded.subscribe(listener);

    loaded.forgetMessage('me', 'ana_me', 'm9');

    expect(listener).not.toHaveBeenCalled();
  });
});
