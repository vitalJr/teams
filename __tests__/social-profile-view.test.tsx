// Perfil social (STEP-SOC-01, FR-SOC-001, FR-SOC-002, design social §5):
// topo com Humor, cartão "Sobre", estados vazio, carregando, erro e acesso
// perdido.
import React, { act } from 'react';
import { Text } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { SocialProfileView } from '../src/components/social/SocialProfileView';
import type { SocialProfileData } from '../src/hooks/useSocialProfile';
import type { SubscriptionResult } from '../src/hooks/useSubscription';
import type { RichProfile } from '../src/lib/rich-profile';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
// A lista de postagens (SOC-04) tem os seus testes; aqui só o cabeçalho dela.
jest.mock('../src/components/social/ProfilePostsList', () => ({
  ProfilePostsList: ({ header }: { header: unknown }) => header,
}));

let root: Root;
const retry = jest.fn();
const fill = jest.fn();

const ready = (profile: RichProfile | null): SubscriptionResult<SocialProfileData> => ({
  status: 'ready',
  data: { access: 'allowed', profile },
  retry,
});

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}

const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');

const buttonLabeled = (label: string) =>
  root.container.queryAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' &&
      node.props?.accessibilityLabel === label,
  )[0] as any;

async function renderView(
  socialProfile: SubscriptionResult<SocialProfileData>,
  isOwn = false,
) {
  await act(async () => {
    root.render(
      <SocialProfileView
        socialProfile={socialProfile}
        name="Ana Souza"
        uid="ana"
        isOwn={isOwn}
        onFill={isOwn ? fill : undefined}
        action={<Text>Ação principal</Text>}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('SocialProfileView — filled profile', () => {
  const fullProfile: RichProfile = {
    mood: 'Contando os dias',
    aboutMe: 'Designer em São Paulo.',
    interests: 'Fotografia',
  };

  it('should show the name, the mood between quotes and the main action', async () => {
    await renderView(ready(fullProfile));
    expect(shownTexts()).toContain('Ana Souza');
    expect(shownTexts()).toContain('“Contando os dias”');
    expect(shownTexts()).toContain('Ação principal');
  });

  it('should show "Sobre" with "Sobre mim" and "Interesses"', async () => {
    await renderView(ready(fullProfile));
    expect(shownTexts()).toContain('Sobre');
    expect(shownTexts()).toContain('SOBRE MIM|Designer em São Paulo.');
    expect(shownTexts()).toContain('INTERESSES|Fotografia');
  });

  it('should hide an empty field inside "Sobre"', async () => {
    await renderView(ready({ aboutMe: 'Só sobre mim' }));
    expect(shownTexts()).toContain('Só sobre mim');
    expect(shownTexts()).not.toContain('INTERESSES');
  });

  it('should hide the mood line when the mood is empty', async () => {
    await renderView(ready({ aboutMe: 'Oi' }));
    expect(shownTexts()).not.toContain('“');
  });

  it('should hide "Sobre" when only the mood is filled', async () => {
    await renderView(ready({ mood: 'Feliz' }));
    expect(shownTexts()).toContain('“Feliz”');
    expect(shownTexts()).not.toContain('Sobre');
    expect(shownTexts()).not.toContain('ainda não preencheu');
  });
});

describe('SocialProfileView — empty profile', () => {
  it('should tell that a contact has not filled the profile yet', async () => {
    await renderView(ready(null));
    expect(shownTexts()).toContain('Ana Souza ainda não preencheu o perfil.');
  });

  it('should invite me to fill my own empty profile', async () => {
    await renderView(ready(null), true);
    expect(shownTexts()).toContain('Conte um pouco sobre você');
    expect(shownTexts()).not.toContain('ainda não preencheu');
  });

  it('should call onFill when "Preencher perfil" is tapped', async () => {
    await renderView(ready(null), true);
    await act(async () => buttonLabeled('Preencher perfil').props.onClick());
    expect(fill).toHaveBeenCalledTimes(1);
  });
});

describe('SocialProfileView — states', () => {
  it('should show the loading skeleton', async () => {
    await renderView({ status: 'loading', retry });
    const busy = root.container.queryAll(
      (node: any) => node.props?.accessibilityLabel === 'Carregando',
    );
    expect(busy.length).toBeGreaterThan(0);
    expect(shownTexts()).not.toContain('Ana Souza');
  });

  it('should show the error with "Tentar de novo" that retries', async () => {
    await renderView({ status: 'error', message: 'Sem conexão com a internet.', retry });
    expect(shownTexts()).toContain('Não foi possível carregar o perfil');
    await act(async () => buttonLabeled('Tentar de novo').props.onClick());
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('should hide every social section when access is lost (denied)', async () => {
    await renderView({ status: 'ready', data: { access: 'denied' }, retry });
    expect(shownTexts()).toContain('Ana Souza');
    expect(shownTexts()).not.toContain('Sobre');
    expect(shownTexts()).not.toContain('ainda não preencheu');
  });
});
