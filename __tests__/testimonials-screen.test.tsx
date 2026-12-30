// Tela Depoimentos (STEP-SOC-03, FR-SOC-005, FR-SOC-006, design social §5):
// Meus depoimentos (Aprovados | Pendentes) e Depoimentos de {nome}, com os
// estados de acesso. "Denunciar" no depoimento de outra pessoa (STEP-SOC-09).
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import type {
  ApprovedTestimonialsView,
  PendingTestimonialsView,
} from '../src/hooks/useTestimonials';
import type {
  ApprovedTestimonial,
  MyTestimonial,
  PendingTestimonial,
} from '../src/lib/testimonials';
import { TestimonialsScreen } from '../src/screens/social/TestimonialsScreen';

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
jest.mock('../src/hooks/useDeletedUsers', () => ({
  useDeletedUser: () => mockIsOwnerDeleted,
  useWasDeletedWhileOpen: () => false,
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () =>
    new Map([
      ['ana', { name: 'Ana Souza' }],
      ['carla', { name: 'Carla Dias' }],
    ]),
}));

let mockPendingView: PendingTestimonialsView;
let mockApprovedView: ApprovedTestimonialsView;
let mockMine: { status: 'ready'; data: MyTestimonial; retry: () => void } | { status: 'loading' };
const mockAnnounce = jest.fn();
jest.mock('../src/hooks/useTestimonials', () => ({
  useMyPendingTestimonials: () => mockPendingView,
  useApprovedTestimonials: () => mockApprovedView,
  useMyTestimonialFor: () => mockMine,
  useTestimonialArrivalAnnouncement: (...args: unknown[]) => mockAnnounce(...args),
}));
const mockApprove = jest.fn(() => Promise.resolve());
let mockApprovingId: string | null = null;
const mockRequestDelete = jest.fn();
jest.mock('../src/hooks/useTestimonialActions', () => ({
  useApproveTestimonial: () => ({ approve: mockApprove, approvingId: mockApprovingId }),
  useDeleteTestimonial: () => mockRequestDelete,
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

const TODAY = new Date(2026, 11, 10, 10, 12).getTime();
const pending = (authorUid: string, authorName: string, extra: Partial<PendingTestimonial> = {}): PendingTestimonial => ({
  authorUid,
  authorName,
  text: `pendente de ${authorName}`,
  createdAt: TODAY,
  updatedAt: TODAY,
  wasApproved: false,
  ...extra,
});
const approved = (authorUid: string, authorName: string): ApprovedTestimonial => ({
  authorUid,
  authorName,
  text: `aprovado de ${authorName}`,
  createdAt: TODAY,
  updatedAt: TODAY,
  approvedAt: TODAY,
});

const setOptions = jest.fn();
const push = jest.fn();
const navigate = jest.fn();
let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const buttonLabeled = (label: string) =>
  findAll(node => node.props?.accessibilityRole === 'button' && node.props?.accessibilityLabel === label)[0];
const buttonWithText = (text: string) =>
  findAll(node => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === text)[0];
const menuButtons = () =>
  findAll(node => node.props?.accessibilityRole === 'button' && node.props?.accessibilityLabel === 'Mais opções');
const itemsWithAction = (label: string) =>
  findAll(
    node =>
      node.props?.accessible &&
      typeof node.props?.onAccessibilityAction === 'function' &&
      (node.props?.accessibilityActions ?? []).some((action: any) => action.name === label),
  );
const selectedSegment = () =>
  textsOf(
    findAll(node => node.props?.accessibilityRole === 'tab' && node.props?.accessibilityState?.selected)[0],
  ).join('');
const segmentTab = (label: string) =>
  findAll(node => node.props?.accessibilityRole === 'tab' && textsOf(node).join('') === label)[0];
const press = (node: any) => act(async () => (node.props.onClick ?? node.props.onPress)());

async function renderScreen(ownerUid = 'ana', extra: Record<string, unknown> = {}) {
  await act(async () => {
    root.render(
      <TestimonialsScreen
        {...({
          navigation: { setOptions, push, navigate },
          route: { key: 'T', name: 'Testimonials', params: { ownerUid, name: 'Ana', ...extra } },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockContactIds = ['ana', 'carla'];
  mockIsOwnerDeleted = false;
  mockApprovingId = null;
  mockSheetProps = null;
  mockPendingView = {
    status: 'ready',
    pending: [pending('carla', 'Carla', { wasApproved: true }), pending('rafael', 'Rafael')],
    arrivedIds: new Set(),
  };
  mockApprovedView = { status: 'ready', approved: [approved('carla', 'Carla')] };
  mockMine = { status: 'ready', data: { state: 'none' }, retry: jest.fn() };
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('TestimonialsScreen — Meus depoimentos', () => {
  it('should be titled "Meus depoimentos" and open in Aprovados with "Pendentes (n)"', async () => {
    await renderScreen('me');
    expect(setOptions).toHaveBeenLastCalledWith({ title: 'Meus depoimentos' });
    expect(selectedSegment()).toBe('Aprovados');
    expect(shownTexts()).toContain('Pendentes (2)');
    expect(shownTexts()).toContain('aprovado de Carla');
  });

  it('should open in Pendentes when asked (notice or card)', async () => {
    await renderScreen('me', { segment: 'pending' });
    expect(selectedSegment()).toBe('Pendentes (2)');
    expect(shownTexts()).toContain('pendente de Rafael');
  });

  it('should approve a pending testimonial from "Aprovar"', async () => {
    await renderScreen('me', { segment: 'pending' });
    await press(buttonLabeled('Aprovar depoimento de Rafael'));
    expect(mockApprove).toHaveBeenCalledWith(pending('rafael', 'Rafael'));
  });

  it('should ask to delete a pending testimonial from "Apagar" with the author name', async () => {
    await renderScreen('me', { segment: 'pending' });
    await press(buttonLabeled('Apagar depoimento de Rafael'));
    expect(mockRequestDelete).toHaveBeenCalledWith({ authorUid: 'rafael', authorName: 'Rafael' });
  });

  it('should tag a pending testimonial edited after approval as "Editado"', async () => {
    await renderScreen('me', { segment: 'pending' });
    expect(shownTexts()).toContain('Editado');
  });

  it('should tag a testimonial that arrived live as "Novo" and announce it', async () => {
    mockPendingView = {
      status: 'ready',
      pending: [pending('rafael', 'Rafael')],
      arrivedIds: new Set(['rafael']),
    };
    await renderScreen('me', { segment: 'pending' });
    expect(shownTexts()).toContain('Novo');
    expect(mockAnnounce).toHaveBeenCalledWith(
      mockPendingView.status === 'ready' ? mockPendingView.pending : [],
      new Set(['rafael']),
      expect.any(Function),
    );
  });

  it('should offer "Apagar depoimento" and "Denunciar" in the menu of an approved testimonial', async () => {
    await renderScreen('me');
    await press(menuButtons()[0]);
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Apagar depoimento', 'Denunciar']);
    await act(async () => mockSheetProps.items[0].onPress());
    expect(mockRequestDelete).toHaveBeenCalledWith(
      expect.objectContaining({ authorUid: 'carla', authorName: 'Carla Dias' }),
    );
  });

  it('should report an approved testimonial with its text, keyed by the author (W48)', async () => {
    await renderScreen('me');
    await press(menuButtons()[0]);
    await act(async () => mockSheetProps.items[1].onPress());
    expect(mockOpenReport).toHaveBeenCalledWith({
      contentType: 'testimonial',
      authorUid: 'carla',
      authorName: 'Carla Dias',
      ownerUid: 'me',
      contentId: 'carla',
      text: 'aprovado de Carla',
    });
  });

  it('should offer only "Denunciar" in the menu of a pending testimonial (Aprovar and Apagar stay inline)', async () => {
    await renderScreen('me', { segment: 'pending' });
    expect(menuButtons()).toHaveLength(2);
    await press(menuButtons()[1]);
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Denunciar']);
    await act(async () => mockSheetProps.items[0].onPress());
    expect(mockOpenReport).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: 'testimonial', authorUid: 'rafael', text: 'pendente de Rafael' }),
    );
  });

  it('should offer "Denunciar" in the accessibility actions of pending and approved testimonials', async () => {
    await renderScreen('me');
    expect(itemsWithAction('Denunciar')).toHaveLength(1);
    await press(segmentTab('Pendentes (2)'));
    const pendingItems = itemsWithAction('Denunciar');
    expect(pendingItems).toHaveLength(2);
    await act(async () =>
      pendingItems[1].props.onAccessibilityAction({ nativeEvent: { actionName: 'Denunciar' } }),
    );
    expect(mockOpenReport).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: 'testimonial', authorUid: 'rafael' }),
    );
  });

  it('should show the empty texts of each segment', async () => {
    mockPendingView = { status: 'ready', pending: [], arrivedIds: new Set() };
    mockApprovedView = { status: 'ready', approved: [] };
    await renderScreen('me');
    expect(shownTexts()).toContain('Nenhum depoimento ainda');
    await press(segmentTab('Pendentes (0)'));
    expect(shownTexts()).toContain('Nenhum depoimento pendente.');
    expect(shownTexts()).toContain('Pendentes (0)');
  });

  it('should show the error message when the list fails', async () => {
    mockApprovedView = { status: 'error', message: 'Falhou.', retry: jest.fn() };
    await renderScreen('me');
    expect(shownTexts()).toContain('Falhou.');
  });
});

describe('TestimonialsScreen — Depoimentos de {nome}', () => {
  it('should be titled with the public name and offer "Escrever depoimento" when I have none', async () => {
    await renderScreen('ana');
    expect(setOptions).toHaveBeenLastCalledWith({ title: 'Depoimentos de Ana Souza' });
    await press(buttonWithText('Escrever depoimento'));
    expect(navigate).toHaveBeenCalledWith('TestimonialForm', { ownerUid: 'ana', name: 'Ana Souza' });
  });

  it('should show my pending testimonial on top with "Aguardando aprovação" and the notice', async () => {
    mockMine = {
      status: 'ready',
      data: { state: 'pending', testimonial: pending('me', 'Paula') },
      retry: jest.fn(),
    };
    await renderScreen('ana');
    const texts = shownTexts();
    expect(texts).toContain('Aguardando aprovação');
    expect(texts).toContain(
      'Seu depoimento aparece para os contatos de Ana Souza depois que Ana Souza aprovar.',
    );
    expect(texts.indexOf('pendente de Paula')).toBeLessThan(texts.indexOf('aprovado de Carla'));
    expect(texts).toContain('Você');
    expect(texts).toContain('Editar meu depoimento');
  });

  it('should offer "Editar depoimento" and "Apagar depoimento" on my own item', async () => {
    mockMine = {
      status: 'ready',
      data: { state: 'pending', testimonial: pending('me', 'Paula') },
      retry: jest.fn(),
    };
    await renderScreen('ana');
    expect(menuButtons()).toHaveLength(2);
    await press(menuButtons()[0]);
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual([
      'Editar depoimento',
      'Apagar depoimento',
    ]);
    await act(async () => mockSheetProps.items[1].onPress());
    expect(mockRequestDelete).toHaveBeenCalledWith({ authorUid: 'me', authorName: 'Você' });
  });

  it('should offer only "Denunciar" on the approved testimonial of another person', async () => {
    await renderScreen('ana');
    expect(menuButtons()).toHaveLength(1);
    await press(menuButtons()[0]);
    expect(mockSheetProps.items.map((item: any) => item.label)).toEqual(['Denunciar']);
    await act(async () => mockSheetProps.items[0].onPress());
    expect(mockOpenReport).toHaveBeenCalledWith({
      contentType: 'testimonial',
      authorUid: 'carla',
      authorName: 'Carla Dias',
      ownerUid: 'ana',
      contentId: 'carla',
      text: 'aprovado de Carla',
    });
  });

  it('should offer "Editar meu depoimento" when mine is already approved', async () => {
    mockMine = {
      status: 'ready',
      data: { state: 'approved', testimonial: approved('me', 'Paula') },
      retry: jest.fn(),
    };
    await renderScreen('ana');
    expect(shownTexts()).toContain('Editar meu depoimento');
    expect(shownTexts()).not.toContain('Aguardando aprovação');
  });

  it('should show the empty text with "Escrever depoimento"', async () => {
    mockApprovedView = { status: 'ready', approved: [] };
    await renderScreen('ana');
    expect(shownTexts()).toContain('Nenhum depoimento ainda');
    expect(shownTexts()).toContain('Escrever depoimento');
  });

  it('should show the former contact state when we are no longer contacts', async () => {
    mockContactIds = ['carla'];
    await renderScreen('ana');
    expect(shownTexts()).toContain('Vocês não são mais contatos.');
    expect(shownTexts()).not.toContain('aprovado de Carla');
    expect(shownTexts()).not.toContain('Escrever depoimento');
  });

  it('should show the deleted account state', async () => {
    mockIsOwnerDeleted = true;
    await renderScreen('ana');
    expect(shownTexts()).toContain('Esta conta foi excluída.');
  });

  it('should show the access lost state when the rules deny the list', async () => {
    mockApprovedView = { status: 'denied' };
    await renderScreen('ana');
    expect(shownTexts()).toContain('Vocês não são mais contatos.');
    expect(shownTexts()).not.toContain('Escrever depoimento');
  });
});
