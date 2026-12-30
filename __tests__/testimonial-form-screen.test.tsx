// Escrever / Editar depoimento (STEP-SOC-03, FR-SOC-005, design social §5):
// cabeçalho do modal, textos de novo e de edição, contador, recusa no
// formulário e "Apagar depoimento" só na edição.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import type {
  ApprovedTestimonial,
  MyTestimonial,
  PendingTestimonial,
} from '../src/lib/testimonials';
import { lightColors } from '../src/components/theme';
import { TestimonialFormScreen } from '../src/screens/social/TestimonialFormScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
let mockPreventRemove: { isPrevented: boolean; onRemove: (event: any) => void } | null = null;
jest.mock('@react-navigation/native', () => ({
  usePreventRemove: (isPrevented: boolean, onRemove: (event: any) => void) => {
    mockPreventRemove = { isPrevented, onRemove };
  },
}));
jest.mock('@react-navigation/elements', () => ({ useHeaderHeight: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['ana', { name: 'Ana', photo: 'data:image/jpeg;base64,A' }]]),
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));

let mockMine:
  | { status: 'ready'; data: MyTestimonial; retry: () => void }
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void };
jest.mock('../src/hooks/useTestimonials', () => ({
  useMyTestimonialFor: () => mockMine,
}));
const mockSave = jest.fn();
let mockIsSaving = false;
let mockErrorMessage: string | null = null;
const mockRequestDelete = jest.fn();
let mockOnDeleted: (() => void) | undefined;
jest.mock('../src/hooks/useTestimonialActions', () => ({
  useSaveTestimonial: () => ({
    save: mockSave,
    isSaving: mockIsSaving,
    errorMessage: mockErrorMessage,
  }),
  useDeleteTestimonial: (_owner: string, onDeleted?: () => void) => {
    mockOnDeleted = onDeleted;
    return mockRequestDelete;
  },
}));

const myPending: PendingTestimonial = {
  authorUid: 'me',
  authorName: 'Paula',
  text: 'Texto atual',
  createdAt: 1,
  updatedAt: 2,
  wasApproved: false,
};
const myApproved: ApprovedTestimonial = {
  authorUid: 'me',
  authorName: 'Paula',
  text: 'Texto aprovado',
  createdAt: 1,
  updatedAt: 2,
  approvedAt: 3,
};

const setOptions = jest.fn();
const goBack = jest.fn();
let root: Root;
const headerRoots: Root[] = [];

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const textInput = () => findAll(node => node.props?.multiline && node.props?.onChangeText)[0];
const buttonWithText = (text: string) =>
  findAll(node => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === text)[0];

/** O cabeçalho mais recente: título e os botões, desenhados num root à parte. */
async function renderHeader() {
  const options = setOptions.mock.calls.at(-1)?.[0];
  const headerRoot = createRoot();
  headerRoots.push(headerRoot);
  await act(async () => {
    headerRoot.render(
      <>
        {options.headerLeft()}
        {options.headerRight()}
      </>,
    );
  });
  return { options, headerRoot };
}
const headerButton = (headerRoot: Root, text: string) =>
  (headerRoot.container.queryAll(
    (node: any) => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === text,
  ) as any[])[0];

async function renderScreen() {
  await act(async () => {
    root.render(
      <TestimonialFormScreen
        {...({
          navigation: { setOptions, goBack },
          route: { key: 'F', name: 'TestimonialForm', params: { ownerUid: 'ana', name: 'Ana' } },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockMine = { status: 'ready', data: { state: 'none' }, retry: jest.fn() };
  mockIsSaving = false;
  mockErrorMessage = null;
  mockOnDeleted = undefined;
  mockSave.mockResolvedValue(true);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
    headerRoots.splice(0).forEach(headerRoot => headerRoot.unmount());
  });
});

describe('TestimonialFormScreen — new testimonial', () => {
  it('should be titled "Escrever depoimento" with "Para {nome}" and the hint', async () => {
    await renderScreen();
    const { options } = await renderHeader();
    expect(options.title).toBe('Escrever depoimento');
    expect(shownTexts()).toContain('Para Ana');
    expect(shownTexts()).toContain('Aparece no perfil de Ana depois que for aprovado.');
    expect(shownTexts()).not.toContain('Apagar depoimento');
  });

  it('should show the recipient avatar next to "Para {nome}" (R-SOC-8)', async () => {
    await renderScreen();
    const photo = findAll(node => node.props?.source?.uri === 'data:image/jpeg;base64,A')[0];
    expect(photo).toBeDefined();
  });

  it('should keep "Enviar" disabled while the text is empty or blank', async () => {
    await renderScreen();
    let { headerRoot } = await renderHeader();
    expect(headerButton(headerRoot, 'Enviar').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
    await act(async () => textInput().props.onChangeText('   '));
    ({ headerRoot } = await renderHeader());
    expect(headerButton(headerRoot, 'Enviar').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it('should send the text and close on success', async () => {
    await renderScreen();
    await act(async () => textInput().props.onChangeText('Ótima pessoa'));
    const { headerRoot } = await renderHeader();
    await act(async () => headerButton(headerRoot, 'Enviar').props.onClick());

    expect(mockSave).toHaveBeenCalledWith('Ótima pessoa', false);
    expect(goBack).toHaveBeenCalled();
  });

  it('should stay open with the text when sending fails', async () => {
    mockSave.mockResolvedValue(false);
    await renderScreen();
    await act(async () => textInput().props.onChangeText('Ótima pessoa'));
    const { headerRoot } = await renderHeader();
    await act(async () => headerButton(headerRoot, 'Enviar').props.onClick());

    expect(goBack).not.toHaveBeenCalled();
    expect(textInput().props.value).toBe('Ótima pessoa');
  });

  it('should show the refusal above the field', async () => {
    mockErrorMessage = 'Não foi possível enviar o depoimento.';
    await renderScreen();
    expect(shownTexts()).toContain('Não foi possível enviar o depoimento.');
  });

  it('should limit the field to 1000 characters and show the counter from 90%', async () => {
    await renderScreen();
    expect(textInput().props.maxLength).toBe(1000);
    expect(shownTexts()).not.toContain('/1000');
    await act(async () => textInput().props.onChangeText('a'.repeat(900)));
    expect(shownTexts()).toContain('900/1000');
  });

  it('should block closing and disable "Cancelar" while saving (R-SOC-6)', async () => {
    mockIsSaving = true;
    await renderScreen();
    const { options, headerRoot } = await renderHeader();

    expect(mockPreventRemove?.isPrevented).toBe(true);
    expect(options.gestureEnabled).toBe(false);
    expect(headerButton(headerRoot, 'Cancelar').props.accessibilityState.disabled).toBe(true);
  });

  it('should allow closing when not saving', async () => {
    await renderScreen();
    const { options } = await renderHeader();

    expect(mockPreventRemove?.isPrevented).toBe(false);
    expect(options.gestureEnabled).toBe(true);
  });

  it('should close from "Cancelar"', async () => {
    await renderScreen();
    const { headerRoot } = await renderHeader();
    await act(async () => headerButton(headerRoot, 'Cancelar').props.onClick());
    expect(goBack).toHaveBeenCalled();
  });
});

describe('TestimonialFormScreen — editing', () => {
  it('should open with my pending text, "Salvar" and the edit warning', async () => {
    mockMine = { status: 'ready', data: { state: 'pending', testimonial: myPending }, retry: jest.fn() };
    await renderScreen();
    const { options, headerRoot } = await renderHeader();

    expect(options.title).toBe('Editar depoimento');
    expect(headerButton(headerRoot, 'Salvar')).toBeDefined();
    expect(textInput().props.value).toBe('Texto atual');
    expect(shownTexts()).toContain(
      'Ao salvar, o depoimento sai do perfil de Ana até Ana aprovar de novo.',
    );
  });

  it('should show the edit warning in the warning tone with the info icon (R-SOC-8)', async () => {
    mockMine = { status: 'ready', data: { state: 'pending', testimonial: myPending }, retry: jest.fn() };
    await renderScreen();

    const icon = findAll(node => node.type === 'Ionicons' && node.props.name === 'information-circle-outline')[0];
    expect(icon.props.color).toBe(lightColors.onWarningContainer);
  });

  it('should save an approved testimonial as an edit', async () => {
    mockMine = { status: 'ready', data: { state: 'approved', testimonial: myApproved }, retry: jest.fn() };
    await renderScreen();
    const { headerRoot } = await renderHeader();
    await act(async () => headerButton(headerRoot, 'Salvar').props.onClick());

    expect(mockSave).toHaveBeenCalledWith('Texto aprovado', true);
  });

  it('should ask to delete my testimonial and close after deleting', async () => {
    mockMine = { status: 'ready', data: { state: 'pending', testimonial: myPending }, retry: jest.fn() };
    await renderScreen();
    await act(async () => buttonWithText('Apagar depoimento').props.onClick());

    expect(mockRequestDelete).toHaveBeenCalledWith({ authorUid: 'me', authorName: 'Ana' });
    mockOnDeleted?.();
    expect(goBack).toHaveBeenCalled();
  });
});

describe('TestimonialFormScreen — loading and error', () => {
  it('should not show the field while my testimonial is loading', async () => {
    mockMine = { status: 'loading' };
    await renderScreen();
    expect(textInput()).toBeUndefined();
  });

  it('should show the read error', async () => {
    mockMine = { status: 'error', message: 'Sem conexão.', retry: jest.fn() };
    await renderScreen();
    expect(shownTexts()).toContain('Sem conexão.');
  });
});
