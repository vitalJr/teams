// Editar perfil com o perfil rico (STEP-SOC-01, FR-SOC-001, design social):
// campos com contador, "Salvar" só com alteração e a gravação com o W32.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { EditProfileScreen } from '../src/screens/account/EditProfileScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
// A lista de postagens (SOC-04) tem os seus testes; aqui só o cabeçalho dela.
jest.mock('../src/components/social/ProfilePostsList', () => ({
  ProfilePostsList: ({ header }: { header: unknown }) => header,
}));
jest.mock('@react-navigation/elements', () => ({ useHeaderHeight: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-navigation/native', () => ({ usePreventRemove: jest.fn() }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useMyProfile', () => ({
  useMyProfile: () => ({
    status: 'ready',
    data: { name: 'Paula Reis', email: 'paula@x.com' },
    retry: jest.fn(),
  }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['me', { name: 'Paula Reis' }]]),
}));
jest.mock('../src/hooks/useProfilePhotoChoice', () => ({
  useProfilePhotoChoice: () => ({
    pending: null,
    isPreparing: false,
    notice: null,
    choose: jest.fn(),
    remove: jest.fn(),
    markSaved: jest.fn(),
  }),
}));

const mockSave = jest.fn();
jest.mock('../src/hooks/useSaveProfile', () => ({
  useSaveProfile: () => ({
    save: mockSave,
    isRunning: false,
    isDone: false,
    message: null,
    clearMessage: jest.fn(),
  }),
}));

let mockSocialProfile: any;
jest.mock('../src/hooks/useSocialProfile', () => ({
  useSocialProfile: () => mockSocialProfile,
}));

const screenProps = {
  navigation: { navigate: jest.fn(), popTo: jest.fn(), dispatch: jest.fn() },
  route: { key: 'EditProfile', name: 'EditProfile' },
} as any;

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance);
const inputLabeled = (label: string) =>
  root.container.queryAll(
    (node: any) => node.props?.accessibilityLabel === label && node.props?.onChangeText,
  )[0] as any;
const saveButton = () =>
  root.container.queryAll(
    (node: any) => node.props?.accessibilityRole === 'button' && node.props?.accessibilityLabel === 'Salvar',
  )[0] as any;

async function renderScreen() {
  await act(async () => {
    root.render(<EditProfileScreen {...screenProps} />);
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockSave.mockResolvedValue({});
  mockSocialProfile = {
    status: 'ready',
    data: { access: 'allowed', profile: { mood: 'Aprendendo violão' } },
    retry: jest.fn(),
  };
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('EditProfileScreen — rich profile fields', () => {
  it('should show Humor, Sobre mim and Interesses with the saved values and counters', async () => {
    await renderScreen();
    expect(inputLabeled('Humor').props.value).toBe('Aprendendo violão');
    expect(inputLabeled('Sobre mim').props.value).toBe('');
    expect(inputLabeled('Interesses').props.value).toBe('');
    expect(shownTexts()).toEqual(expect.arrayContaining(['17/60', '0/500', '0/200']));
  });

  it('should limit each field with maxLength (BR-SOC-002)', async () => {
    await renderScreen();
    expect(inputLabeled('Humor').props.maxLength).toBe(60);
    expect(inputLabeled('Sobre mim').props.maxLength).toBe(500);
    expect(inputLabeled('Interesses').props.maxLength).toBe(200);
  });

  it('should keep "Salvar" disabled while nothing changed', async () => {
    await renderScreen();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('should enable "Salvar" when a rich profile field changes', async () => {
    await renderScreen();
    await act(async () => inputLabeled('Sobre mim').props.onChangeText('Engenheira.'));
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('should send only the rich profile when only it changed', async () => {
    await renderScreen();
    await act(async () => inputLabeled('Humor').props.onChangeText(''));
    await act(async () => saveButton().props.onClick());
    expect(mockSave).toHaveBeenCalledWith(
      {
        name: undefined,
        photo: undefined,
        richProfile: { mood: '', aboutMe: '', interests: '' },
      },
      true,
    );
  });

  it('should not send the rich profile when only spaces were added at the ends', async () => {
    await renderScreen();
    await act(async () => inputLabeled('Humor').props.onChangeText(' Aprendendo violão '));
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe('EditProfileScreen — loading the rich profile', () => {
  it('should wait for the rich profile before opening the form', async () => {
    mockSocialProfile = { status: 'loading', retry: jest.fn() };
    await renderScreen();
    expect(inputLabeled('Humor')).toBeUndefined();
  });

  it('should show the error with "Tentar de novo" when the rich profile cannot load', async () => {
    mockSocialProfile = { status: 'error', message: 'Sem conexão com a internet.', retry: jest.fn() };
    await renderScreen();
    expect(shownTexts()).toContain('Não foi possível carregar o perfil');
    expect(inputLabeled('Humor')).toBeUndefined();
  });
});
