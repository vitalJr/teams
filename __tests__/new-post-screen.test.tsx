// Nova postagem (STEP-SOC-04, FR-SOC-007, design social SOC-04): cabeçalho do
// modal, autor e público, Galeria/Câmera, prévia com "Remover foto",
// mensagens, "Publicando…" e "Descartar postagem?".
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { NewPostScreen } from '../src/screens/social/NewPostScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@react-navigation/elements', () => ({ useHeaderHeight: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/hooks/useMyProfile', () => ({
  useMyProfile: () => ({ status: 'ready', data: { name: 'Paula' } }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({ usePublicProfiles: () => new Map() }));
let mockPreventRemove: { isPrevented: boolean; onRemove: (event: any) => void } | null = null;
jest.mock('@react-navigation/native', () => ({
  usePreventRemove: (isPrevented: boolean, onRemove: (event: any) => void) => {
    mockPreventRemove = { isPrevented, onRemove };
  },
}));
const mockConfirm = jest.fn();
jest.mock('../src/lib/confirm', () => ({
  confirmDestructive: (options: unknown) => mockConfirm(options),
}));

type Form = {
  text: string;
  setText: jest.Mock;
  photo: { uri: string; width: number; height: number } | null;
  choosePhoto: jest.Mock;
  removePhoto: jest.Mock;
  publish: jest.Mock;
  isPublishing: boolean;
  canPublish: boolean;
  hasContent: boolean;
  message: { tone: 'warning' | 'error'; text: string } | null;
};
let mockForm: Form;
let mockFormOptions: { opensLibrary: boolean } | undefined;
jest.mock('../src/hooks/useNewPostForm', () => ({
  useNewPostForm: (options: { opensLibrary: boolean }) => {
    mockFormOptions = options;
    return mockForm;
  },
}));

const setOptions = jest.fn();
const goBack = jest.fn();
const dispatch = jest.fn();
let root: Root;
const headerRoots: Root[] = [];

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (container: Root, predicate: (node: any) => boolean) =>
  container.container.queryAll(predicate) as any[];
const pressable = (container: Root, matches: (node: any) => boolean) =>
  findAll(
    container,
    node =>
      node.props?.accessibilityRole === 'button' && typeof node.props?.onClick === 'function' && matches(node),
  )[0];
const buttonWithText = (container: Root, text: string) =>
  pressable(container, node => textsOf(node).join('') === text);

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

async function renderScreen(params?: { source?: 'library' }) {
  await act(async () => {
    root.render(
      <NewPostScreen
        {...({
          navigation: { setOptions, goBack, dispatch },
          route: { key: 'N', name: 'NewPost', params },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockPreventRemove = null;
  mockForm = {
    text: '',
    setText: jest.fn(),
    photo: null,
    choosePhoto: jest.fn(),
    removePhoto: jest.fn(),
    publish: jest.fn().mockResolvedValue(true),
    isPublishing: false,
    canPublish: false,
    hasContent: false,
    message: null,
  };
});

afterEach(() => {
  act(() => root.unmount());
  headerRoots.splice(0).forEach(headerRoot => act(() => headerRoot.unmount()));
});

it('should show the title, the author and who sees the post', async () => {
  await renderScreen();

  expect(setOptions.mock.calls.at(-1)?.[0].title).toBe('Nova postagem');
  expect(shownTexts()).toContain('Paula');
  expect(shownTexts()).toContain('Seus contatos veem esta postagem.');
});

it('should disable "Publicar" without text and photo', async () => {
  await renderScreen();
  const { headerRoot } = await renderHeader();

  const publish = findAll(headerRoot, node => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === 'Publicar')[0];
  expect(publish.props.accessibilityState.disabled).toBe(true);
});

it('should publish and close on success', async () => {
  mockForm.canPublish = true;
  mockForm.hasContent = true;
  await renderScreen();
  const { headerRoot } = await renderHeader();

  await act(async () => buttonWithText(headerRoot, 'Publicar').props.onClick());

  expect(mockForm.publish).toHaveBeenCalled();
  expect(goBack).toHaveBeenCalled();
});

it('should stay open when publishing fails', async () => {
  mockForm.canPublish = true;
  mockForm.publish.mockResolvedValue(false);
  await renderScreen();
  const { headerRoot } = await renderHeader();

  await act(async () => buttonWithText(headerRoot, 'Publicar').props.onClick());

  expect(goBack).not.toHaveBeenCalled();
});

it('should show "Publicando…" and block leaving while publishing', async () => {
  mockForm.isPublishing = true;
  mockForm.hasContent = true;
  await renderScreen();

  expect(setOptions.mock.calls.at(-1)?.[0].gestureEnabled).toBe(false);
  expect(mockPreventRemove?.isPrevented).toBe(true);
  mockPreventRemove?.onRemove({ data: { action: { type: 'GO_BACK' } } });
  expect(mockConfirm).not.toHaveBeenCalled();
  const { headerRoot } = await renderHeader();
  expect(textsOf(headerRoot.container as unknown as TestInstance).join('|')).toContain('Publicando…');
});

it('should open the gallery and the camera from the buttons', async () => {
  await renderScreen();

  await act(async () => buttonWithText(root, 'Galeria').props.onClick());
  await act(async () => buttonWithText(root, 'Câmera').props.onClick());

  expect(mockForm.choosePhoto).toHaveBeenNthCalledWith(1, 'library');
  expect(mockForm.choosePhoto).toHaveBeenNthCalledWith(2, 'camera');
});

it('should show the photo with "Remover foto" and hide the photo buttons', async () => {
  mockForm.photo = { uri: 'file:///photo.jpg', width: 100, height: 80 };
  await renderScreen();

  expect(buttonWithText(root, 'Galeria')).toBeUndefined();
  await act(async () => pressable(root, node => node.props.accessibilityLabel === 'Remover foto').props.onClick());
  expect(mockForm.removePhoto).toHaveBeenCalled();
});

it('should show the form message above the photo buttons', async () => {
  mockForm.message = {
    tone: 'warning',
    text: 'Você chegou ao limite de 50 fotos. Apague uma postagem com foto para publicar outra.',
  };
  await renderScreen();

  const texts = shownTexts();
  expect(texts).toContain('Você chegou ao limite de 50 fotos.');
  expect(texts.indexOf('limite de 50 fotos')).toBeLessThan(texts.indexOf('Galeria'));
});

it('should ask "Descartar postagem?" when leaving with content, and leave on confirm', async () => {
  mockForm.hasContent = true;
  await renderScreen();
  const action = { type: 'GO_BACK' };

  expect(mockPreventRemove?.isPrevented).toBe(true);
  mockPreventRemove?.onRemove({ data: { action } });
  const options = mockConfirm.mock.calls[0]?.[0];
  expect(options).toMatchObject({
    title: 'Descartar postagem?',
    confirmLabel: 'Descartar',
    cancelLabel: 'Continuar editando',
  });
  options.onConfirm();
  expect(dispatch).toHaveBeenCalledWith(action);
});

it('should leave without asking when empty', async () => {
  await renderScreen();

  expect(mockPreventRemove?.isPrevented).toBe(false);
});

it('should ask the form to open the gallery when coming from the prompt image icon', async () => {
  await renderScreen({ source: 'library' });

  expect(mockFormOptions).toEqual({ opensLibrary: true });
});
