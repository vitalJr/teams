// Marca de silenciada (STEP-MUT-01, FR-MUT-001, FR-MUT-003, design fase 6):
// sino e contador cinza na linha, data sem destaque, sino no título do chat,
// ", silenciada" nos rótulos e "Silenciar" no "Mais opções" do 1:1.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { ChatHeaderTitle } from '../src/components/chat/ChatHeaderTitle';
import { ConversationListItem } from '../src/components/chat/ConversationListItem';
import { ContactActionsSheet } from '../src/components/contacts/ContactActionsSheet';
import { lightColors } from '../src/components/theme';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let mockSheetProps: any;
jest.mock('../src/components/ui/ActionSheet', () => ({
  ActionSheet: (props: any) => {
    mockSheetProps = props;
    return null;
  },
}));

let root: Root;

beforeEach(() => {
  root = createRoot();
  mockSheetProps = undefined;
});

afterEach(() => {
  act(() => root.unmount());
});

const NOW = new Date(2027, 0, 2, 12, 0).getTime();
const TODAY_0840 = new Date(2027, 0, 2, 8, 40).getTime();

const nodes = (predicate: (node: any) => boolean) =>
  root.container.queryAll(predicate) as any[];
const mutedMarks = () => nodes(node => node.props?.testID === 'muted-mark');
const labelled = () =>
  nodes(node => typeof node.props?.accessibilityLabel === 'string');
const flatStyle = (style: unknown): Record<string, unknown> =>
  Array.isArray(style)
    ? Object.assign({}, ...style.map(flatStyle))
    : (style as Record<string, unknown>) ?? {};
function textNode(text: string) {
  return nodes(
    node =>
      (node.children as (TestInstance | string)[]).some(
        child => child === text,
      ) && node.props?.style !== undefined,
  )[0];
}

async function renderRow(unreadCount: number, isMuted: boolean) {
  await act(async () => {
    root.render(
      <ConversationListItem
        name="Bruno"
        peerUid="bruno"
        lastMessage={{ type: 'text', text: 'oi', senderUid: 'bruno' }}
        updatedAt={TODAY_0840}
        unreadCount={unreadCount}
        myUid="me"
        now={NOW}
        onPress={jest.fn()}
        isMuted={isMuted}
      />,
    );
  });
}

describe('ConversationListItem muted', () => {
  it('should show the muted mark and the neutral counter with unread messages', async () => {
    await renderRow(4, true);

    expect(mutedMarks()).toHaveLength(1);
    const counter = textNode('4');
    expect(flatStyle(counter.props.style).color).toBe(lightColors.onBadgeMuted);
  });

  it('should add ", silenciada" to the row label', async () => {
    await renderRow(4, true);

    expect(labelled()[0].props.accessibilityLabel).toBe(
      'Bruno, 4 mensagens não lidas, oi, às 08:40, silenciada',
    );
  });

  it('should not highlight the date of a muted conversation with unread messages', async () => {
    await renderRow(4, true);

    expect(flatStyle(textNode('08:40').props.style).color).toBe(
      lightColors.onSurfaceVariant,
    );
  });

  it('should show only the muted mark without unread messages', async () => {
    await renderRow(0, true);

    expect(mutedMarks()).toHaveLength(1);
    expect(textNode('0')).toBeUndefined();
  });

  it('should keep the red counter and the highlighted date when not muted', async () => {
    await renderRow(2, false);

    expect(mutedMarks()).toHaveLength(0);
    expect(flatStyle(textNode('2').props.style).color).toBe(lightColors.onBadge);
    expect(flatStyle(textNode('08:40').props.style).color).toBe(
      lightColors.primary,
    );
    expect(labelled()[0].props.accessibilityLabel).not.toContain('silenciada');
  });
});

describe('ChatHeaderTitle muted', () => {
  async function renderTitle(isMuted: boolean) {
    await act(async () => {
      root.render(
        <ChatHeaderTitle
          name="Projeto"
          uid="G1"
          subtitle="4 membros"
          accessibilityLabel="Projeto, grupo, 4 membros"
          onPress={jest.fn()}
          isMuted={isMuted}
        />,
      );
    });
  }

  it('should show the bell after the name and read ", silenciada"', async () => {
    await renderTitle(true);

    expect(mutedMarks()).toHaveLength(1);
    expect(labelled()[0].props.accessibilityLabel).toBe(
      'Projeto, grupo, 4 membros, silenciada',
    );
  });

  it('should show no bell when not muted', async () => {
    await renderTitle(false);

    expect(mutedMarks()).toHaveLength(0);
    expect(labelled()[0].props.accessibilityLabel).toBe(
      'Projeto, grupo, 4 membros',
    );
  });
});

describe('ContactActionsSheet with mute (design fase 6 §3)', () => {
  const noop = () => undefined;

  it('should place "Silenciar" after "Ver perfil" and before "Remover contato"', async () => {
    await act(async () => {
      root.render(
        <ContactActionsSheet
          contactName="Bruno"
          onViewProfile={noop}
          onToggleMute={noop}
          onRemove={noop}
          onBlock={noop}
          onClearConversation={noop}
          onClose={noop}
        />,
      );
    });

    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual([
      'Ver perfil',
      'Silenciar',
      'Remover contato',
      'Bloquear',
      'Apagar conversa',
    ]);
  });

  it('should offer "Reativar avisos" in a muted read-only conversation', async () => {
    await act(async () => {
      root.render(
        <ContactActionsSheet
          contactName="Bruno"
          onViewProfile={noop}
          onToggleMute={noop}
          isMuted
          onClearConversation={noop}
          onClose={noop}
        />,
      );
    });

    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual([
      'Ver perfil',
      'Reativar avisos',
      'Apagar conversa',
    ]);
  });

  it('should not offer "Silenciar" without the summary', async () => {
    await act(async () => {
      root.render(
        <ContactActionsSheet
          contactName="Bruno"
          onViewProfile={noop}
          onClose={noop}
        />,
      );
    });

    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual([
      'Ver perfil',
    ]);
  });
});
