// Marca e aviso de menção (STEP-MEN-02, FR-MEN-003, BR-MEN-007, design fase 6):
// "@" na linha (também silenciada e fixada) sem mudar o contador, sufixo
// ", menção a você" no rótulo, título do aviso em duas partes e selo "@".
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { ConversationListItem } from '../src/components/chat/ConversationListItem';
import { InAppNotice } from '../src/components/ui/InAppNotice';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

let root: Root;

beforeEach(() => {
  root = createRoot();
});

afterEach(() => {
  act(() => root.unmount());
});

const NOW = new Date(2027, 0, 2, 12, 0).getTime();
const TODAY_0840 = new Date(2027, 0, 2, 8, 40).getTime();

const nodes = (predicate: (node: any) => boolean) =>
  root.container.queryAll(predicate) as any[];
const byTestId = (testId: string) =>
  nodes(node => node.props?.testID === testId);
const rowLabel = () =>
  nodes(node => typeof node.props?.accessibilityLabel === 'string')[0]?.props
    .accessibilityLabel as string;
const hasText = (text: string) =>
  nodes(node => (node.children as unknown[]).includes(text)).length > 0;

async function renderRow({
  unreadCount = 2,
  hasMention = false,
  isMuted = false,
  isPinned = false,
}: {
  unreadCount?: number;
  hasMention?: boolean;
  isMuted?: boolean;
  isPinned?: boolean;
}) {
  await act(async () => {
    root.render(
      <ConversationListItem
        name="Equipe"
        peerUid="G1"
        lastMessage={{ type: 'text', text: '@Eu olha', senderUid: 'bia' }}
        updatedAt={TODAY_0840}
        unreadCount={unreadCount}
        myUid="me"
        now={NOW}
        onPress={jest.fn()}
        isMuted={isMuted}
        isPinned={isPinned}
        hasMention={hasMention}
      />,
    );
  });
}

describe('ConversationListItem mention mark', () => {
  it('should show the "@" mark next to the unread counter', async () => {
    await renderRow({ hasMention: true });

    expect(byTestId('mention-mark')).toHaveLength(1);
    expect(hasText('2')).toBe(true);
  });

  it('should not show the mark without a mention', async () => {
    await renderRow({});

    expect(byTestId('mention-mark')).toHaveLength(0);
  });

  it('should show the mark in a muted group, with the muted counter unchanged', async () => {
    await renderRow({ hasMention: true, isMuted: true, unreadCount: 4 });

    expect(byTestId('mention-mark')).toHaveLength(1);
    expect(byTestId('muted-mark')).toHaveLength(1);
    expect(hasText('4')).toBe(true);
  });

  it('should keep showing the mark on a read row (no counter)', async () => {
    await renderRow({ hasMention: true, unreadCount: 0 });

    expect(byTestId('mention-mark')).toHaveLength(1);
    expect(hasText('0')).toBe(false);
  });

  it('should add ", menção a você" before ", fixada" and ", silenciada"', async () => {
    await renderRow({ hasMention: true, isPinned: true, isMuted: true });

    expect(rowLabel()).toMatch(/, menção a você, fixada, silenciada$/);
  });

  it('should not add the mention suffix without a mark', async () => {
    await renderRow({});

    expect(rowLabel()).not.toContain('menção a você');
  });
});

describe('InAppNotice mention', () => {
  async function renderNotice(titleFixed?: string) {
    await act(async () => {
      root.render(
        <InAppNotice
          notice={{
            key: 1,
            leaving: null,
            content: {
              leading: { kind: 'avatar', name: 'Equipe', uid: 'G1', seal: 'mention' },
              title: 'Equipe',
              titleFixed,
              text: '@Eu olha',
              announcement: 'Bia mencionou você no grupo Equipe: @Eu olha',
              hint: 'Abre a conversa.',
              onPress: jest.fn(),
            },
          }}
          onHoldStart={jest.fn()}
          onHoldEnd={jest.fn()}
          onLeave={jest.fn()}
          onExited={jest.fn()}
        />,
      );
    });
  }

  it('should show the group name and the fixed end of the title', async () => {
    await renderNotice(' · Bia mencionou você');

    expect(hasText('Equipe')).toBe(true);
    expect(hasText(' · Bia mencionou você')).toBe(true);
  });

  it('should show the "@" seal on the avatar', async () => {
    await renderNotice(' · Bia mencionou você');

    expect(byTestId('mention-seal')).toHaveLength(1);
  });

  it('should label the card with the mention announcement', async () => {
    await renderNotice(' · Bia mencionou você');

    expect(
      nodes(
        node =>
          node.props?.accessibilityLabel ===
          'Bia mencionou você no grupo Equipe: @Eu olha',
      ).length,
    ).toBeGreaterThan(0);
  });
});
