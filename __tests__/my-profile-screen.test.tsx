// Meu perfil (Novidades → avatar "Meu perfil"; até o SOC-04, Conta → "Ver meu perfil"): como os contatos me
// veem, com "Editar perfil" e o convite do perfil vazio.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { MyProfileScreen } from '../src/screens/account/MyProfileScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
// A lista de postagens (SOC-04) tem os seus testes; aqui só o cabeçalho dela.
jest.mock('../src/components/social/ProfilePostsList', () => ({
  ProfilePostsList: ({ header }: { header: unknown }) => header,
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/hooks/useMyProfile', () => ({
  useMyProfile: () => ({
    status: 'ready',
    data: { name: 'Nome Antigo', email: 'paula@x.com' },
    retry: jest.fn(),
  }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['me', { name: 'Paula Reis' }]]),
}));

const mockUseSocialProfile = jest.fn();
jest.mock('../src/hooks/useSocialProfile', () => ({
  useSocialProfile: (...args: unknown[]) => mockUseSocialProfile(...args),
}));

let mockCardOrder: string[] = [];
let mockScrapsCardProps: any = null;
let mockTestimonialsCardProps: any = null;
let mockPhotosCardProps: any = null;
jest.mock('../src/components/social/ScrapsCard', () => ({
  ScrapsCard: (props: any) => {
    mockScrapsCardProps = props;
    mockCardOrder.push('Scraps');
    return null;
  },
}));
jest.mock('../src/components/social/TestimonialsCard', () => ({
  TestimonialsCard: (props: any) => {
    mockTestimonialsCardProps = props;
    mockCardOrder.push('Testimonials');
    return null;
  },
}));
jest.mock('../src/components/social/PhotosCard', () => ({
  PhotosCard: (props: any) => {
    mockPhotosCardProps = props;
    mockCardOrder.push('Photos');
    return null;
  },
}));
let mockVisitorsCardRendered = false;
jest.mock('../src/components/social/VisitorsCard', () => ({
  VisitorsCard: () => {
    mockVisitorsCardRendered = true;
    mockCardOrder.push('Visitors');
    return null;
  },
}));

const navigate = jest.fn();
const screenProps = {
  navigation: { navigate },
  route: { key: 'MyProfile', name: 'MyProfile' },
} as any;

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const buttonLabeled = (label: string) =>
  root.container.queryAll(
    (node: any) => node.props?.accessibilityRole === 'button' && node.props?.accessibilityLabel === label,
  )[0] as any;

async function renderScreen() {
  await act(async () => {
    root.render(<MyProfileScreen {...screenProps} />);
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockUseSocialProfile.mockReturnValue({
    status: 'ready',
    data: { access: 'allowed', profile: null },
    retry: jest.fn(),
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('MyProfileScreen', () => {
  it('should read my own rich profile and show my public name', async () => {
    await renderScreen();
    expect(mockUseSocialProfile).toHaveBeenCalledWith('me');
    expect(shownTexts()).toContain('Paula Reis');
  });

  it('should show my Recados card without "Escrever recado" (S-SOC-1)', async () => {
    await renderScreen();
    expect(mockScrapsCardProps).toEqual({
      ownerUid: 'me',
      ownerName: 'Paula Reis',
      isOwn: true,
    });
  });

  it('should show my Depoimentos card as the owner (STEP-SOC-03)', async () => {
    await renderScreen();
    expect(mockTestimonialsCardProps).toEqual({
      ownerUid: 'me',
      ownerName: 'Paula Reis',
      isOwn: true,
    });
  });

  it('should show my Fotos card (STEP-SOC-07)', async () => {
    await renderScreen();
    expect(mockPhotosCardProps).toEqual({ ownerUid: 'me', ownerName: 'Paula Reis' });
  });

  it('should show my Visitantes recentes card (STEP-SOC-08)', async () => {
    mockVisitorsCardRendered = false;
    await renderScreen();
    expect(mockVisitorsCardRendered).toBe(true);
  });

  it('should show the cards in the design order: Visitantes, Recados, Depoimentos, Fotos (R-SOC-1)', async () => {
    mockCardOrder = [];
    await renderScreen();
    expect(mockCardOrder).toEqual(['Visitors', 'Scraps', 'Testimonials', 'Photos']);
  });

  it('should invite me to fill an empty profile', async () => {
    await renderScreen();
    expect(shownTexts()).toContain('Conte um pouco sobre você');
  });

  it('should open Editar perfil from the main button and from "Preencher perfil"', async () => {
    await renderScreen();
    await act(async () => buttonLabeled('Editar perfil').props.onClick());
    await act(async () => buttonLabeled('Preencher perfil').props.onClick());
    expect(navigate).toHaveBeenCalledTimes(2);
    expect(navigate).toHaveBeenCalledWith('EditProfile');
  });

  it('should show my filled profile as my contacts see it', async () => {
    mockUseSocialProfile.mockReturnValue({
      status: 'ready',
      data: { access: 'allowed', profile: { mood: 'Feliz', interests: 'Violão' } },
      retry: jest.fn(),
    });
    await renderScreen();
    expect(shownTexts()).toContain('“Feliz”');
    expect(shownTexts()).toContain('Violão');
    expect(shownTexts()).not.toContain('Conte um pouco sobre você');
  });
});
