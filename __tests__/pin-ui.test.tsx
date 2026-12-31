// Marca de fixada (STEP-PIN-01, FR-PIN-001, design fase 6 §4–§6): alfinete na
// linha depois do sino, ", fixada" antes de ", silenciada" no rótulo e
// "Fixar" no "Mais opções" do 1:1.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { ConversationListItem } from '../src/components/chat/ConversationListItem';
import { ContactActionsSheet } from '../src/components/contacts/ContactActionsSheet';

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
const markIds = () =>
  nodes(node => /-mark$/.test(node.props?.testID ?? '')).map(
    node => node.props.testID,
  );
const rowLabel = () =>
  nodes(node => typeof node.props?.accessibilityLabel === 'string')[0].props
    .accessibilityLabel;

async function renderRow({
  isPinned,
  isMuted = false,
}: {
  isPinned: boolean;
  isMuted?: boolean;
}) {
  await act(async () => {
    root.render(
      <ConversationListItem
        name="Ana"
        peerUid="ana"
        lastMessage={{ type: 'text', text: 'oi', senderUid: 'ana' }}
        updatedAt={TODAY_0840}
        unreadCount={0}
        myUid="me"
        now={NOW}
        onPress={jest.fn()}
        isPinned={isPinned}
        isMuted={isMuted}
      />,
    );
  });
}

describe('ConversationListItem pinned', () => {
  it('should show the pin mark and read ", fixada"', async () => {
    await renderRow({ isPinned: true });

    expect(markIds()).toEqual(['pinned-mark']);
    expect(rowLabel()).toBe('Ana, oi, às 08:40, fixada');
  });

  it('should show the bell before the pin and read ", fixada, silenciada"', async () => {
    await renderRow({ isPinned: true, isMuted: true });

    expect(markIds()).toEqual(['muted-mark', 'pinned-mark']);
    expect(rowLabel()).toBe('Ana, oi, às 08:40, fixada, silenciada');
  });

  it('should show no mark on a conversation that is not pinned', async () => {
    await renderRow({ isPinned: false });

    expect(markIds()).toEqual([]);
    expect(rowLabel()).toBe('Ana, oi, às 08:40');
  });
});

describe('ContactActionsSheet with pin (design fase 6 §3)', () => {
  const noop = () => undefined;

  it('should place "Fixar" after "Ver perfil" and before "Silenciar"', async () => {
    await act(async () => {
      root.render(
        <ContactActionsSheet
          contactName="Ana"
          onViewProfile={noop}
          onTogglePin={noop}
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
      'Fixar',
      'Silenciar',
      'Remover contato',
      'Bloquear',
      'Apagar conversa',
    ]);
  });

  it('should offer "Desafixar" in a pinned chat', async () => {
    await act(async () => {
      root.render(
        <ContactActionsSheet
          contactName="Ana"
          onViewProfile={noop}
          onTogglePin={noop}
          isPinned
          onClose={noop}
        />,
      );
    });

    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual([
      'Ver perfil',
      'Desafixar',
    ]);
  });
});
