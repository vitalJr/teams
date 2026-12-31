// Menções na tela (STEP-MEN-01, FR-MEN-001, 002 e 004; design fase 6): lista
// de sugestões no campo do grupo, a menção que se desfaz ao editar o trecho,
// o mapa enviado, o "@Nome" no campo e o destaque e o rótulo do balão.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { MentionSuggestions } from '../src/components/chat/MentionSuggestions';
import { MessageBubble } from '../src/components/chat/MessageBubble';
import { MessageComposer } from '../src/components/chat/MessageComposer';
import { lightColors } from '../src/components/theme';
import { useComposerDraft } from '../src/hooks/useComposerDraft';
import { useMentionSuggestions } from '../src/hooks/useMentionSuggestions';
import type { MentionCandidate } from '../src/lib/mentions';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/hooks/useKeyboardHeight', () => ({ useKeyboardHeight: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/hooks/useCounterAnnouncements', () => ({
  useCounterAnnouncements: () => undefined,
}));

const ANA: MentionCandidate = { uid: 'ana', name: 'Ana' };
const BRUNO: MentionCandidate = { uid: 'bruno', name: 'Bruno Lima' };

let root: Root;

beforeEach(() => {
  root = createRoot();
});

afterEach(() => {
  act(() => root.unmount());
});

const nodes = (predicate: (node: any) => boolean) =>
  root.container.queryAll(predicate) as any[];
const flatStyle = (style: unknown): Record<string, unknown> =>
  Array.isArray(style)
    ? Object.assign({}, ...style.map(flatStyle))
    : (style as Record<string, unknown>) ?? {};
const textNode = (text: string) =>
  nodes(node =>
    (node.children as (TestInstance | string)[]).some(child => child === text),
  )[0];

describe('useMentionSuggestions com o rascunho do campo', () => {
  let probed: {
    draft: ReturnType<typeof useComposerDraft>;
    mention: ReturnType<typeof useMentionSuggestions>;
  };

  function Probe({
    candidates,
    isEnabled,
  }: {
    candidates: readonly MentionCandidate[];
    isEnabled: boolean;
  }) {
    const draft = useComposerDraft();
    const mention = useMentionSuggestions({ draft, candidates, isEnabled, maxLength: 1000 });
    probed = { draft, mention };
    return null;
  }

  const renderProbe = (candidates = [BRUNO, ANA], isEnabled = true) =>
    act(async () => root.render(<Probe candidates={candidates} isEnabled={isEnabled} />));
  const type = (text: string) =>
    act(async () => {
      probed.draft.onChangeText(text);
      probed.mention.onSelectionChange({ start: text.length, end: text.length });
    });

  it('should open with every member I can mention, in alphabetical order, on "@"', async () => {
    await renderProbe();
    await type('@');

    expect(probed.mention.isOpen).toBe(true);
    expect(probed.mention.suggestions).toEqual([ANA, BRUNO]);
  });

  it('should filter to Bruno on "@br"', async () => {
    await renderProbe();
    await type('oi @br');

    expect(probed.mention.suggestions).toEqual([BRUNO]);
  });

  it('should not open on "email@exemplo"', async () => {
    await renderProbe();
    await type('email@exemplo');

    expect(probed.mention.isOpen).toBe(false);
  });

  it('should never open when disabled (1:1 or read-only)', async () => {
    await renderProbe([ANA], false);
    await type('@');

    expect(probed.mention.isOpen).toBe(false);
  });

  it('should open empty when there is no one to mention', async () => {
    await renderProbe([]);
    await type('@');

    expect(probed.mention.isOpen).toBe(true);
    expect(probed.mention.suggestions).toEqual([]);
  });

  it('should write "@Bruno Lima " and close when Bruno is chosen', async () => {
    await renderProbe();
    await type('oi @br');
    await act(async () => probed.mention.choose(BRUNO));

    expect(probed.draft.text).toBe('oi @Bruno Lima ');
    expect(probed.mention.selection).toEqual({ start: 15, end: 15 });
    expect(probed.mention.isOpen).toBe(false);
    expect(probed.mention.mentionsNow()).toEqual({ bruno: 'Bruno Lima' });
  });

  it('should undo the mention when a letter of "@Bruno Lima" is deleted', async () => {
    await renderProbe();
    await type('@br');
    await act(async () => probed.mention.choose(BRUNO));
    await type('@Bruno Lim ');

    expect(probed.draft.mentions).toEqual([]);
    expect(probed.mention.mentionsNow()).toBeNull();
  });

  it('should close on dismiss and reopen only on another "@"', async () => {
    await renderProbe();
    await type('@a');
    await act(async () => probed.mention.dismiss());

    expect(probed.mention.isOpen).toBe(false);

    await type('@an');
    expect(probed.mention.isOpen).toBe(false);

    await type('@an @');
    expect(probed.mention.isOpen).toBe(true);
  });

  it('should leave out the mention of a member who is no longer a candidate', async () => {
    await renderProbe();
    await type('@a');
    await act(async () => probed.mention.choose(ANA));
    await renderProbe([BRUNO]);

    expect(probed.mention.mentionsNow()).toBeNull();
  });

  it('should keep the intact mentions when the image caption comes back (cancel)', async () => {
    await renderProbe();
    await type('oi @a');
    await act(async () => probed.mention.choose(ANA));
    let caption = '';
    await act(async () => {
      caption = probed.draft.take();
    });
    await act(async () => probed.draft.restore(`ok ${caption}`));

    expect(probed.draft.text).toBe('ok oi @Ana ');
    expect(probed.draft.mentions).toEqual([{ uid: 'ana', name: 'Ana', start: 6 }]);
  });

  it('should drop a mention broken in the caption before it comes back', async () => {
    await renderProbe();
    await type('@a');
    await act(async () => probed.mention.choose(ANA));
    await act(async () => {
      probed.draft.take();
    });
    await act(async () => probed.draft.restore('@An'));

    expect(probed.draft.mentions).toEqual([]);
  });

  it('should restore a returned text with the given mentions', async () => {
    await renderProbe();
    await act(async () =>
      probed.draft.restore('@Ana oi', [{ uid: 'ana', name: 'Ana', start: 0 }]),
    );

    expect(probed.mention.mentionsNow()).toEqual({ ana: 'Ana' });
  });

  it('should clear the mentions when the draft is sent', async () => {
    await renderProbe();
    await type('@a');
    await act(async () => probed.mention.choose(ANA));
    await act(async () => probed.draft.submit(() => true));

    expect(probed.draft.text).toBe('');
    expect(probed.draft.mentions).toEqual([]);
  });
});

describe('MentionSuggestions', () => {
  it('should show each name with an accessible label and choose on press', async () => {
    const onChoose = jest.fn();
    await act(async () =>
      root.render(<MentionSuggestions suggestions={[ANA, BRUNO]} onChoose={onChoose} />),
    );

    const row = nodes(
      node =>
        node.props?.accessibilityLabel === 'Mencionar Bruno Lima' &&
        typeof node.props?.onClick === 'function',
    )[0];
    await act(async () => row.props.onClick());

    expect(textNode('Ana')).toBeDefined();
    expect(onChoose).toHaveBeenCalledWith(BRUNO);
  });

  it('should show "Ninguém para mencionar" without rows', async () => {
    await act(async () => root.render(<MentionSuggestions suggestions={[]} onChoose={jest.fn()} />));

    expect(textNode('Ninguém para mencionar')).toBeDefined();
    expect(nodes(node => node.props?.accessibilityRole === 'button')).toHaveLength(0);
  });
});

describe('MessageComposer com menção', () => {
  it('should show the chosen "@Nome" in primary and weight 600', async () => {
    await act(async () =>
      root.render(
        <MessageComposer
          text="oi @Ana "
          onChangeText={jest.fn()}
          onSend={jest.fn()}
          maxLength={1000}
          mentions={[{ uid: 'ana', name: 'Ana', start: 3 }]}
        />,
      ),
    );

    expect(flatStyle(textNode('@Ana').props.style)).toMatchObject({
      color: lightColors.primary,
      fontWeight: '600',
    });
  });

  it('should keep the plain value when the mention was undone', async () => {
    await act(async () =>
      root.render(
        <MessageComposer
          text="oi @An"
          onChangeText={jest.fn()}
          onSend={jest.fn()}
          maxLength={1000}
          mentions={[{ uid: 'ana', name: 'Ana', start: 3 }]}
        />,
      ),
    );

    const input = nodes(node => node.props?.accessibilityLabel === 'Mensagem' && node.props?.multiline)[0];
    expect(input.props.value).toBe('oi @An');
  });
});

describe('MessageBubble com menções (FR-MEN-002)', () => {
  const renderBubble = (props: Partial<React.ComponentProps<typeof MessageBubble>>) =>
    act(async () =>
      root.render(
        <MessageBubble
          text="@Bruno pode revisar?"
          time="08:40"
          isMine={false}
          authorName="Ana"
          position="single"
          {...props}
        />,
      ),
    );
  const bubbleLabel = () =>
    nodes(node => typeof node.props?.accessibilityLabel === 'string')[0].props
      .accessibilityLabel as string;

  it('should highlight a mention to someone else in primary, weight 600', async () => {
    await renderBubble({
      mentionParts: [
        { start: 0, text: '@Bruno', kind: 'mention' },
        { start: 6, text: ' pode revisar?', kind: 'plain' },
      ],
    });

    expect(flatStyle(textNode('@Bruno').props.style)).toMatchObject({
      color: lightColors.primary,
      fontWeight: '600',
    });
    expect(bubbleLabel()).not.toContain('menção a você');
  });

  it('should mark "a você" with the container background and the accessible suffix', async () => {
    await renderBubble({
      mentionParts: [
        { start: 0, text: '@Bruno', kind: 'mentionSelf' },
        { start: 6, text: ' pode revisar?', kind: 'plain' },
      ],
    });

    expect(flatStyle(textNode('@Bruno').props.style)).toMatchObject({
      backgroundColor: lightColors.primaryContainer,
      color: lightColors.onPrimaryContainer,
    });
    expect(bubbleLabel().endsWith(', menção a você')).toBe(true);
  });

  it('should keep only the weight in my own bubble', async () => {
    await renderBubble({
      isMine: true,
      mentionParts: [{ start: 0, text: '@Bruno', kind: 'mention' }],
    });

    expect(flatStyle(textNode('@Bruno').props.style)).toMatchObject({
      color: lightColors.onBubbleMine,
      fontWeight: '600',
    });
  });

  it('should show the plain text when there are no mentions (old messages)', async () => {
    await renderBubble({});

    expect(textNode('@Bruno pode revisar?')).toBeDefined();
  });
});
