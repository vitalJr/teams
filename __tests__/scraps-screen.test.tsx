// Tela Recados (STEP-SOC-02, FR-SOC-003, FR-SOC-004, design social §5):
// campo no topo (não no meu perfil), itens, "…" com "Apagar" para dono e
// autor e "Denunciar" no recado de outra pessoa (STEP-SOC-09),
// "Ver mais", tag "Novo" e os estados de acesso.
import React, { act } from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import type { ScrapsView } from '../src/hooks/useScraps';
import type { Scrap } from '../src/lib/scraps';
import { ScrapsScreen } from '../src/screens/social/ScrapsScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => new Date(2026, 11, 10, 15, 0).getTime() }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));

let mockContactIds = ['ana', 'carla'];
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({
    status: 'ready',
    data: mockContactIds.map(id => ({ id, name: id, email: `${id}@x.com`, createdAt: 1 })),
    retry: jest.fn(),
  }),
}));
let mockIsOwnerDeleted = false;
let mockWasDeletedWhileOpen = false;
jest.mock('../src/hooks/useDeletedUsers', () => ({
  useDeletedUser: () => mockIsOwnerDeleted,
  useWasDeletedWhileOpen: () => mockWasDeletedWhileOpen,
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () =>
    new Map([
      ['ana', { name: 'Ana Souza' }],
      ['carla', { name: 'Carla Dias' }],
      ['me', { name: 'Paula Reis' }],
    ]),
}));

let mockView: ScrapsView;
const mockLoadMore = jest.fn(() => Promise.resolve());
const mockRemoveLocally = jest.fn();
jest.mock('../src/hooks/useScraps', () => ({
  useScraps: () => ({ view: mockView, loadMore: mockLoadMore, removeLocally: mockRemoveLocally }),
}));
const mockSend = jest.fn();
let mockIsSending = false;
jest.mock('../src/hooks/useSendScrap', () => ({
  useSendScrap: () => ({ send: mockSend, isSending: mockIsSending }),
}));
const mockRequestDelete = jest.fn();
jest.mock('../src/hooks/useDeleteScrap', () => ({
  useDeleteScrap: () => mockRequestDelete,
}));
const mockOpenReport = jest.fn();
jest.mock('../src/hooks/useReportItem', () => ({
  useReportItem: () => (target: unknown) => ({
    label: 'Denunciar',
    icon: 'flag-outline',
    isDestructive: true,
    onPress: () => mockOpenReport(target),
  }),
}));
let mockSheetProps: any = null;
jest.mock('../src/components/ui/ActionSheet', () => ({
  ActionSheet: (props: any) => {
    mockSheetProps = props;
    return null;
  },
}));

const scrap = (id: string, authorUid: string, authorName: string, createdAt: number): Scrap => ({
  id,
  authorUid,
  authorName,
  text: `texto ${id}`,
  createdAt,
});
const TODAY = new Date(2026, 11, 10, 10, 12).getTime();
const fromCarla = scrap('s3', 'carla', 'Carla', TODAY);
const fromRafael = scrap('s2', 'rafael', 'Rafael Moura', TODAY - 1000);
const fromMe = scrap('s1', 'me', 'Paula', TODAY - 2000);

const ready = (changes: Partial<Extract<ScrapsView, { status: 'ready' }>> = {}): ScrapsView => ({
  status: 'ready',
  scraps: [fromCarla, fromRafael, fromMe],
  arrivedIds: new Set(),
  hasMore: false,
  isLoadingMore: false,
  loadMoreError: null,
  ...changes,
});

const setOptions = jest.fn();
const push = jest.fn();
let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const composerInput = () => findAll(node => node.props?.placeholder !== undefined && node.props?.multiline)[0];
const sendButton = () =>
  findAll(node => node.props?.accessibilityRole === 'button' && textsOf(node).join('').includes('Envia'))[0];
const menuButtons = () =>
  findAll(node => node.props?.accessibilityRole === 'button' && node.props?.accessibilityLabel === 'Mais opções');

const itemsWithAction = (label: string) =>
  findAll(
    node =>
      node.props?.accessible &&
      typeof node.props?.onAccessibilityAction === 'function' &&
      (node.props?.accessibilityActions ?? []).some((action: any) => action.name === label),
  );

async function renderScreen(ownerUid = 'ana', extra: Record<string, unknown> = {}) {
  await act(async () => {
    root.render(
      <ScrapsScreen
        {...({
          navigation: { setOptions, push },
          route: { key: 'Scraps', name: 'Scraps', params: { ownerUid, name: 'Ana', ...extra } },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockView = ready();
  mockContactIds = ['ana', 'carla'];
  mockIsOwnerDeleted = false;
  mockWasDeletedWhileOpen = false;
  mockIsSending = false;
  mockSheetProps = null;
  mockSend.mockResolvedValue(true);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('ScrapsScreen on a contact’s profile', () => {
  it('should be titled "Recados de {nome}" with the composer on top', async () => {
    await renderScreen();
    expect(setOptions).toHaveBeenLastCalledWith({ title: 'Recados de Ana Souza' });
    expect(composerInput().props.placeholder).toBe('Escreva um recado para Ana Souza…');
  });

  it('should keep "Enviar" disabled while the text is empty or blank', async () => {
    await renderScreen();
    expect(sendButton().props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    await act(async () => composerInput().props.onChangeText('   '));
    expect(sendButton().props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
  });

  it('should send the typed text and clear the field when written', async () => {
    await renderScreen();
    await act(async () => composerInput().props.onChangeText('Feliz aniversário!'));
    await act(async () => sendButton().props.onClick());
    expect(mockSend).toHaveBeenCalledWith('Feliz aniversário!');
    expect(composerInput().props.value).toBe('');
  });

  it('should keep the typed text when the send fails', async () => {
    mockSend.mockResolvedValue(false);
    await renderScreen();
    await act(async () => composerInput().props.onChangeText('oi'));
    await act(async () => sendButton().props.onClick());
    expect(composerInput().props.value).toBe('oi');
  });

  it('should show "Enviando…" while sending', async () => {
    mockIsSending = true;
    await renderScreen();
    expect(shownTexts()).toContain('Enviando…');
  });

  it('should show the counter only from 450 characters', async () => {
    await renderScreen();
    await act(async () => composerInput().props.onChangeText('a'.repeat(449)));
    expect(shownTexts()).not.toContain('/500');
    await act(async () => composerInput().props.onChangeText('a'.repeat(450)));
    expect(shownTexts()).toContain('450/500');
  });

  it('should make the counter semibold only at the 500 limit (R-SOC-7)', async () => {
    const counterWeight = (text: string) =>
      StyleSheet.flatten(
        findAll(node => node.type === 'Text' && textsOf(node).join('') === text)[0]?.props.style,
      )?.fontWeight;
    await renderScreen();
    await act(async () => composerInput().props.onChangeText('a'.repeat(499)));
    expect(counterWeight('499/500')).not.toBe('600');
    await act(async () => composerInput().props.onChangeText('a'.repeat(500)));
    expect(counterWeight('500/500')).toBe('600');
  });

  it('should focus the field when opened from "Escrever recado"', async () => {
    await renderScreen('ana', { focusComposer: true });
    expect(composerInput().props.autoFocus).toBe(true);
  });

  it('should show the author, date and text of each scrap', async () => {
    await renderScreen();
    const texts = shownTexts();
    expect(texts).toContain('Carla Dias');
    expect(texts).toContain('Hoje, 10:12');
    expect(texts).toContain('texto s3');
    expect(texts).toContain('Rafael Moura');
  });

  it('should open the profile of a contact author and not of a non-contact one (8A)', async () => {
    await renderScreen();
    const carlaName = findAll(node => node.props?.onPress && textsOf(node).join('') === 'Carla Dias')[0];
    await act(async () => carlaName.props.onPress());
    expect(push).toHaveBeenCalledWith('ContactProfile', { contactId: 'carla', name: 'Carla Dias' });
    const rafaelLink = findAll(node => node.props?.onPress && textsOf(node).join('') === 'Rafael Moura');
    expect(rafaelLink).toHaveLength(0);
  });

  it('should offer only "Apagar recado" on my own scrap when the profile is someone else’s', async () => {
    await renderScreen();
    expect(menuButtons()).toHaveLength(3);
    await act(async () => menuButtons()[2].props.onClick());
    expect(mockSheetProps.isVisible).toBe(true);
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Apagar recado']);
    await act(async () => mockSheetProps.items[0].onPress());
    expect(mockRequestDelete).toHaveBeenCalledWith(fromMe);
  });

  it('should offer only "Denunciar" on a scrap of a third person (FR-SOC-015)', async () => {
    await renderScreen();
    await act(async () => menuButtons()[1].props.onClick());
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Denunciar']);
    await act(async () => mockSheetProps.items[0].onPress());
    expect(mockOpenReport).toHaveBeenCalledWith({
      contentType: 'scrap',
      authorUid: 'rafael',
      authorName: 'Rafael Moura',
      ownerUid: 'ana',
      contentId: 's2',
      text: 'texto s2',
    });
  });

  it('should offer "Denunciar" in the accessibility actions only on scraps of other people', async () => {
    await renderScreen();
    const items = itemsWithAction('Denunciar');
    expect(items).toHaveLength(2);
    await act(async () => items[1].props.onAccessibilityAction({ nativeEvent: { actionName: 'Denunciar' } }));
    expect(mockOpenReport).toHaveBeenCalledWith(expect.objectContaining({ contentId: 's2' }));
  });

  it('should load more with "Ver mais recados"', async () => {
    mockView = ready({ hasMore: true });
    await renderScreen();
    const button = findAll(
      node => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === 'Ver mais recados',
    )[0];
    await act(async () => button.props.onClick());
    expect(mockLoadMore).toHaveBeenCalledTimes(1);
  });

  it('should show "Nenhum recado ainda." when empty', async () => {
    mockView = ready({ scraps: [] });
    await renderScreen();
    expect(shownTexts()).toContain('Nenhum recado ainda.');
  });

  it('should not tag new scraps on someone else’s profile', async () => {
    mockView = ready({ arrivedIds: new Set(['s3']) });
    await renderScreen();
    expect(shownTexts()).not.toContain('Novo');
  });
});

describe('ScrapsScreen on my own profile ("Meus recados")', () => {
  it('should be titled "Meus recados" without the composer (S-SOC-1)', async () => {
    await renderScreen('me');
    expect(setOptions).toHaveBeenLastCalledWith({ title: 'Meus recados' });
    expect(composerInput()).toBeUndefined();
  });

  it('should show "…" on every scrap, so I can delete any of them', async () => {
    await renderScreen('me');
    expect(menuButtons()).toHaveLength(3);
  });

  it('should offer "Apagar recado" and "Denunciar" on a scrap someone wrote to me', async () => {
    await renderScreen('me');
    await act(async () => menuButtons()[0].props.onClick());
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Apagar recado', 'Denunciar']);
  });

  it('should not offer "Denunciar" on my own scrap', async () => {
    await renderScreen('me');
    await act(async () => menuButtons()[2].props.onClick());
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Apagar recado']);
  });

  it('should tag a scrap that arrived live with "Novo" (BR-SOC-013)', async () => {
    mockView = ready({ arrivedIds: new Set(['s3']) });
    await renderScreen('me');
    expect(shownTexts()).toContain('Novo');
  });
});

describe('ScrapsScreen access states (FR-SOC-002)', () => {
  it('should show "Vocês não são mais contatos." when the owner is no longer a contact', async () => {
    mockContactIds = ['carla'];
    await renderScreen();
    expect(shownTexts()).toContain('Vocês não são mais contatos.');
    expect(composerInput()).toBeUndefined();
  });

  it('should show the same state when the rules deny the reading', async () => {
    mockView = { status: 'denied' };
    await renderScreen();
    expect(shownTexts()).toContain('Vocês não são mais contatos.');
  });

  it('should show "Esta conta foi excluída." when the owner deleted the account', async () => {
    mockIsOwnerDeleted = true;
    await renderScreen();
    expect(shownTexts()).toContain('Esta conta foi excluída.');
  });

  it('should announce "Vocês não são mais contatos." once when the contact is removed with the screen open (R-SOC-4)', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await renderScreen();
    mockContactIds = ['carla'];
    await renderScreen();
    await renderScreen();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Vocês não são mais contatos.');
  });

  it('should not announce when the screen opens already without access', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    mockContactIds = ['carla'];
    await renderScreen();
    expect(shownTexts()).toContain('Vocês não são mais contatos.');
    expect(announce).not.toHaveBeenCalled();
  });

  it('should announce when the rules start denying the reading with the screen open', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await renderScreen();
    mockView = { status: 'denied' };
    await renderScreen();
    expect(announce).toHaveBeenCalledWith('Vocês não são mais contatos.');
  });

  it('should announce "Esta conta foi excluída." when the account is deleted with the screen open', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    mockIsOwnerDeleted = true;
    mockWasDeletedWhileOpen = true;
    await renderScreen();
    expect(announce).toHaveBeenCalledWith('Esta conta foi excluída.');
    announce.mockRestore();
  });

  it('should show the error with "Tentar de novo"', async () => {
    const retry = jest.fn();
    mockView = { status: 'error', message: 'Sem conexão com a internet.', retry };
    await renderScreen();
    expect(shownTexts()).toContain('Sem conexão com a internet.');
    const button = findAll(
      node => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === 'Tentar de novo',
    )[0];
    await act(async () => button.props.onClick());
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
