// Cartão "Depoimentos" do perfil (STEP-SOC-03, design social §5): o aprovado
// mais recente em citação, "Escrever" ou "Editar meu depoimento" no perfil de
// um contato, "Ver todos" e, no meu, "{n} pendentes" ao lado do título.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { TestimonialItem } from '../src/components/social/TestimonialItem';
import { TestimonialsCard } from '../src/components/social/TestimonialsCard';
import type {
  ApprovedTestimonialsView,
  PendingTestimonialsView,
} from '../src/hooks/useTestimonials';
import type {
  ApprovedTestimonial,
  MyTestimonial,
  PendingTestimonial,
} from '../src/lib/testimonials';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => new Date(2026, 11, 10, 15, 0).getTime() }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({
    status: 'ready',
    data: [{ id: 'carla', name: 'Carla', email: 'c@x.com', createdAt: 1 }],
    retry: jest.fn(),
  }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['carla', { name: 'Carla Dias' }]]),
}));
let mockApprovedView: ApprovedTestimonialsView;
let mockPendingView: PendingTestimonialsView;
let mockMine: { status: 'ready'; data: MyTestimonial; retry: () => void };
jest.mock('../src/hooks/useTestimonials', () => ({
  useApprovedTestimonials: () => mockApprovedView,
  useMyPendingTestimonials: () => mockPendingView,
  useMyTestimonialFor: () => mockMine,
}));
const mockNavigate = jest.fn();
const mockDispatch = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, dispatch: mockDispatch }),
  StackActions: { push: (name: string, params: unknown) => ({ type: 'PUSH', name, params }) },
}));

const TODAY = new Date(2026, 11, 10, 10, 12).getTime();
const approved = (authorUid: string, text: string): ApprovedTestimonial => ({
  authorUid,
  authorName: authorUid,
  text,
  createdAt: TODAY,
  updatedAt: TODAY,
  approvedAt: TODAY,
});
const pending = (authorUid: string): PendingTestimonial => ({
  authorUid,
  authorName: authorUid,
  text: 'pendente',
  createdAt: TODAY,
  updatedAt: TODAY,
  wasApproved: false,
});

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const buttonWithText = (text: string) =>
  findAll(node => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === text)[0];

async function renderCard(isOwn = false) {
  await act(async () => {
    root.render(
      <TestimonialsCard ownerUid={isOwn ? 'me' : 'ana'} ownerName="Ana" isOwn={isOwn} />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockApprovedView = {
    status: 'ready',
    approved: [approved('carla', 'o mais recente'), approved('rafael', 'mais antigo')],
  };
  mockPendingView = { status: 'ready', pending: [], arrivedIds: new Set() };
  mockMine = { status: 'ready', data: { state: 'none' }, retry: jest.fn() };
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('TestimonialsCard', () => {
  it('should show the title and only the latest approved testimonial', async () => {
    await renderCard();
    const texts = shownTexts();
    expect(texts).toContain('Depoimentos');
    expect(texts).toContain('o mais recente');
    expect(texts).not.toContain('mais antigo');
  });

  it('should open the form from "Escrever depoimento" on a contact’s profile', async () => {
    await renderCard();
    await act(async () => buttonWithText('Escrever depoimento').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('TestimonialForm', { ownerUid: 'ana', name: 'Ana' });
  });

  it('should offer "Editar meu depoimento" when I already wrote one', async () => {
    mockMine = {
      status: 'ready',
      data: { state: 'pending', testimonial: pending('me') },
      retry: jest.fn(),
    };
    await renderCard();
    expect(shownTexts()).toContain('Editar meu depoimento');
  });

  it('should open the list in Aprovados from "Ver todos" on a contact’s profile', async () => {
    await renderCard();
    await act(async () => buttonWithText('Ver todos').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('Testimonials', {
      ownerUid: 'ana',
      name: 'Ana',
      segment: 'approved',
    });
  });

  it('should show "{n} pendentes" on my profile and open Pendentes from "Ver todos"', async () => {
    mockPendingView = {
      status: 'ready',
      pending: [pending('bruno'), pending('davi')],
      arrivedIds: new Set(),
    };
    await renderCard(true);
    expect(shownTexts()).toContain('2 pendentes');
    expect(shownTexts()).not.toContain('Escrever depoimento');
    await act(async () => buttonWithText('Ver todos').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('Testimonials', {
      ownerUid: 'me',
      name: 'Ana',
      segment: 'pending',
    });
  });

  it('should show no pending tag on my profile without pending testimonials', async () => {
    await renderCard(true);
    expect(shownTexts()).not.toContain('pendente');
  });

  it('should show the empty text', async () => {
    mockApprovedView = { status: 'ready', approved: [] };
    await renderCard();
    expect(shownTexts()).toContain('Nenhum depoimento ainda');
  });

  it('should show the error with "Tentar de novo"', async () => {
    const retry = jest.fn();
    mockApprovedView = { status: 'error', message: 'Falhou.', retry };
    await renderCard();
    expect(shownTexts()).toContain('Falhou.');
    await act(async () => buttonWithText('Tentar de novo').props.onClick());
    expect(retry).toHaveBeenCalled();
  });

  it('should render nothing while loading or when access is denied', async () => {
    mockApprovedView = { status: 'loading' };
    await renderCard();
    expect(shownTexts()).toBe('');
    mockApprovedView = { status: 'denied' };
    await renderCard();
    expect(shownTexts()).toBe('');
  });

  it('should open the profile of a contact author', async () => {
    await renderCard();
    const carla = findAll(
      node => node.props?.onPress && textsOf(node).join('') === 'Carla Dias',
    )[0];
    await act(async () => carla.props.onPress());
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'PUSH',
      name: 'ContactProfile',
      params: { contactId: 'carla', name: 'Carla Dias' },
    });
  });
});

describe('TestimonialItem', () => {
  async function renderItem(props: Partial<React.ComponentProps<typeof TestimonialItem>>) {
    await act(async () => {
      root.render(
        <TestimonialItem
          authorUid="bruno"
          authorName="Bruno"
          dateText="ontem"
          text="oi"
          {...props}
        />,
      );
    });
  }
  const itemLabel = (): string =>
    findAll(
      node =>
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Depoimento de'),
    )[0]?.props.accessibilityLabel;

  it('should show "Aguardando aprovação" and read the pending status', async () => {
    await renderItem({ isAwaitingApproval: true });
    expect(shownTexts()).toContain('Aguardando aprovação');
    expect(itemLabel()).toContain('aguardando aprovação');
  });

  it('should show "Editado" and read it first', async () => {
    await renderItem({ isEdited: true });
    expect(shownTexts()).toContain('Editado');
    expect(itemLabel()).toContain('Editado. Depoimento de Bruno');
  });

  it('should show no tag for an approved testimonial', async () => {
    await renderItem({});
    expect(shownTexts()).not.toContain('Editado');
    expect(shownTexts()).not.toContain('Aguardando aprovação');
  });
});
