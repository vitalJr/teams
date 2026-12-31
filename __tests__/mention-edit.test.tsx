// Editar uma mensagem de grupo com menções (STEP-MEN-01, FR-MEN-004,
// BR-MEN-008): as menções voltam ligadas no campo e a edição grava o mapa
// recalculado pelo texto final (ou `null`).
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useComposerDraft } from '../src/hooks/useComposerDraft';
import { useMentionSuggestions } from '../src/hooks/useMentionSuggestions';
import { useMessageEdit } from '../src/hooks/useMessageEdit';
import type { MentionCandidate } from '../src/lib/mentions';

const mockWriteMessageEdit = jest.fn(async (_input: unknown) => undefined);

jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => jest.fn() }));
jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => true,
  useServerNow: () => () => 1000,
}));
jest.mock('../src/modules/chat/edit-message', () => ({
  writeMessageEdit: (input: unknown) => mockWriteMessageEdit(input),
  saveEditIfConnected: async ({ save }: { save: () => Promise<void> }) => {
    await save();
    return 'saved';
  },
}));

const BRUNO: MentionCandidate = { uid: 'bruno', name: 'Bruno' };
const CANDIDATES: MentionCandidate[] = [{ uid: 'ana', name: 'Ana' }, BRUNO];
const MESSAGE = {
  id: 'm1',
  text: '@Ana e @Bruno, revisem',
  createdAt: 900,
  mentions: { ana: 'Ana', bruno: 'Bruno' },
};

let root: Root;
let probed: {
  draft: ReturnType<typeof useComposerDraft>;
  mention: ReturnType<typeof useMentionSuggestions>;
  edit: ReturnType<typeof useMessageEdit>;
};

function Probe() {
  const draft = useComposerDraft();
  const mention = useMentionSuggestions({
    draft,
    candidates: CANDIDATES,
    isEnabled: true,
    maxLength: 1000,
  });
  const edit = useMessageEdit({
    chatId: 'G1',
    recipients: ['ana', 'bruno'],
    summaryLastMessageId: 'other',
    isReadOnly: false,
    draft,
    messages: [],
    mentionsFor: mention.mentionsNow,
  });
  probed = { draft, mention, edit };
  return null;
}

beforeEach(async () => {
  mockWriteMessageEdit.mockClear();
  root = createRoot();
  await act(async () => root.render(<Probe />));
});

afterEach(() => {
  act(() => root.unmount());
});

const type = (text: string) =>
  act(async () => {
    probed.draft.onChangeText(text);
    probed.mention.onSelectionChange({ start: text.length, end: text.length });
  });
const save = () => act(async () => probed.edit.composerEditing?.onSave());
const savedMentions = () =>
  (mockWriteMessageEdit.mock.calls[0]?.[0] as { mentions?: unknown }).mentions;

it('should load the message mentions as linked in the field', async () => {
  await act(async () => probed.edit.start(MESSAGE));

  expect(probed.draft.text).toBe(MESSAGE.text);
  expect(probed.draft.mentions.map(mention => mention.uid)).toEqual(['ana', 'bruno']);
});

it('should save only the mentions left after deleting "@Bruno"', async () => {
  await act(async () => probed.edit.start(MESSAGE));
  await type('@Ana e , revisem');
  await save();

  expect(savedMentions()).toEqual({ ana: 'Ana' });
});

it('should add a mention chosen from the list during the edit', async () => {
  await act(async () => probed.edit.start({ ...MESSAGE, text: 'oi', mentions: undefined }));
  await type('oi @br');
  await act(async () => probed.mention.choose(BRUNO));
  await save();

  expect(savedMentions()).toEqual({ bruno: 'Bruno' });
});

it('should save null when the edit breaks every mention', async () => {
  await act(async () => probed.edit.start(MESSAGE));
  await type('@An e @Brun, revisem');
  await save();

  expect(savedMentions()).toBeNull();
});

describe('mesmo texto, menções diferentes (BR-MEN-008)', () => {
  it('should save the new map when "@Ana" typed by hand is re-chosen from the list', async () => {
    await act(async () => probed.edit.start({ ...MESSAGE, text: '@Ana oi', mentions: undefined }));
    await type('@ oi');
    await act(async () => probed.mention.onSelectionChange({ start: 1, end: 1 }));
    await act(async () => probed.mention.choose(CANDIDATES[0]!));
    await type('@Ana oi');

    expect(probed.edit.composerEditing?.hasOtherChanges).toBe(true);
    await save();

    expect(mockWriteMessageEdit).toHaveBeenCalledTimes(1);
    expect(mockWriteMessageEdit.mock.calls[0]?.[0]).toMatchObject({
      text: '@Ana oi',
      mentions: { ana: 'Ana' },
    });
  });

  it('should save when a mention is broken and the text ends up the same', async () => {
    await act(async () => probed.edit.start({ ...MESSAGE, text: '@Ana oi', mentions: { ana: 'Ana' } }));
    await type('@An oi');
    await type('@Ana oi');

    expect(probed.edit.composerEditing?.hasOtherChanges).toBe(true);
    await save();

    expect(savedMentions()).toBeNull();
  });

  it('should treat the same text and the same mentions as no change', async () => {
    await act(async () => probed.edit.start(MESSAGE));

    expect(probed.edit.composerEditing?.hasOtherChanges).toBe(false);
    await save();

    expect(mockWriteMessageEdit).not.toHaveBeenCalled();
    expect(probed.draft.mentions.map(mention => mention.uid)).toEqual(['ana', 'bruno']);
  });
});

describe('o rascunho volta com as menções', () => {
  it('should give the draft back with its mentions when the edit is cancelled', async () => {
    await type('@a');
    await act(async () => probed.mention.choose(CANDIDATES[0]!));
    await act(async () => probed.edit.start(MESSAGE));
    await act(async () => probed.edit.composerEditing?.onCancel());

    expect(probed.draft.text).toBe('@Ana ');
    expect(probed.draft.mentions).toEqual([{ uid: 'ana', name: 'Ana', start: 0 }]);
  });
});
