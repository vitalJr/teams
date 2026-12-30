// Perfil do contato com o perfil social (STEP-SOC-01, FR-SOC-002, D-SOC-10):
// contato vê "Sobre" e tem "Remover contato" e "Bloquear" no "…"; quem não é
// mais contato vê só nome, foto e o aviso, sem perfil rico.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { ContactProfileContent } from '../src/components/contacts/ContactProfileContent';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
// A lista de postagens (SOC-04) tem os seus testes; aqui só o cabeçalho dela.
jest.mock('../src/components/social/ProfilePostsList', () => ({
  ProfilePostsList: ({ header }: { header: unknown }) => header,
}));

const mockSetOptions = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ setOptions: mockSetOptions }),
}));

const mockUseRecordVisit = jest.fn();
jest.mock('../src/hooks/useRecordVisit', () => ({
  useRecordVisit: (...args: unknown[]) => mockUseRecordVisit(...args),
}));

const mockUseSocialProfile = jest.fn();
jest.mock('../src/hooks/useSocialProfile', () => ({
  useSocialProfile: (...args: unknown[]) => mockUseSocialProfile(...args),
}));

let mockSheetProps: any = null;
jest.mock('../src/components/contacts/ContactActionsSheet', () => ({
  ContactActionsSheet: (props: any) => {
    mockSheetProps = props;
    return null;
  },
}));

let mockScrapsCardProps: any = null;
let mockTestimonialsCardProps: any = null;
let mockPhotosCardProps: any = null;
jest.mock('../src/components/social/ScrapsCard', () => ({
  ScrapsCard: (props: any) => {
    mockScrapsCardProps = props;
    return null;
  },
}));
jest.mock('../src/components/social/TestimonialsCard', () => ({
  TestimonialsCard: (props: any) => {
    mockTestimonialsCardProps = props;
    return null;
  },
}));
jest.mock('../src/components/social/PhotosCard', () => ({
  PhotosCard: (props: any) => {
    mockPhotosCardProps = props;
    return null;
  },
}));

let root: Root;
const sendMessage = jest.fn();
const remove = jest.fn();
const block = jest.fn();

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');

async function renderContent({ isContact = true, canBlock = true } = {}) {
  await act(async () => {
    root.render(
      <ContactProfileContent
        uid="ana"
        details={{ name: 'Ana Souza', email: 'ana@x.com' }}
        isContact={isContact}
        announcesChanges={false}
        canBlock={canBlock}
        onSendMessage={sendMessage}
        onRemove={remove}
        onBlock={block}
      />,
    );
  });
}

/** O "…" do cabeçalho, como a navegação o desenharia. */
function headerMenuButton(): any {
  const options = mockSetOptions.mock.calls
    .map(([value]) => value)
    .filter(value => value.headerRight !== undefined)
    .pop();
  return options?.headerRight();
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockSheetProps = null;
  mockUseSocialProfile.mockReturnValue({
    status: 'ready',
    data: { access: 'allowed', profile: { mood: 'Contando os dias', aboutMe: 'Designer.' } },
    retry: jest.fn(),
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('ContactProfileContent for a contact', () => {
  it('should read the contact’s rich profile and show it', async () => {
    await renderContent();
    expect(mockUseSocialProfile).toHaveBeenCalledWith('ana');
    expect(shownTexts()).toContain('“Contando os dias”');
    expect(shownTexts()).toContain('Designer.');
  });

  it('should send a message from the main button', async () => {
    await renderContent();
    const button = root.container.queryAll(
      (node: any) => node.props?.accessibilityLabel === 'Enviar mensagem para Ana Souza',
    )[0] as any;
    await act(async () => button.props.onClick());
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('should open remove and block from the "…" of the header', async () => {
    await renderContent();
    expect(mockSheetProps.contactName).toBeNull();

    await act(async () => headerMenuButton().props.onPress());

    expect(mockSheetProps.contactName).toBe('Ana Souza');
    expect(mockSheetProps.onRemove).toBe(remove);
    expect(mockSheetProps.onBlock).toBe(block);
  });

  it('should show the Recados card of the contact with "Escrever recado" (STEP-SOC-02)', async () => {
    await renderContent();
    expect(mockScrapsCardProps).toEqual({
      ownerUid: 'ana',
      ownerName: 'Ana Souza',
      isOwn: false,
    });
  });

  it('should show the Depoimentos card of the contact (STEP-SOC-03)', async () => {
    await renderContent();
    expect(mockTestimonialsCardProps).toEqual({
      ownerUid: 'ana',
      ownerName: 'Ana Souza',
      isOwn: false,
    });
  });

  it('should show the Fotos card of the contact (STEP-SOC-07)', async () => {
    await renderContent();
    expect(mockPhotosCardProps).toEqual({ ownerUid: 'ana', ownerName: 'Ana Souza' });
  });

  it('should record the visit to the contact’s profile (STEP-SOC-08, W44)', async () => {
    await renderContent();
    expect(mockUseRecordVisit).toHaveBeenCalledWith('ana');
  });

  it('should leave the Recados and Depoimentos cards out when the access is denied', async () => {
    mockScrapsCardProps = null;
    mockTestimonialsCardProps = null;
    mockUseSocialProfile.mockReturnValue({
      status: 'ready',
      data: { access: 'denied' },
      retry: jest.fn(),
    });
    await renderContent();
    expect(mockScrapsCardProps).toBeNull();
    expect(mockTestimonialsCardProps).toBeNull();
  });

  it('should leave "Bloquear" out when I already blocked the person', async () => {
    await renderContent({ canBlock: false });
    expect(mockSheetProps.onBlock).toBeUndefined();
  });
});

describe('ContactProfileContent for who is no longer a contact', () => {
  it('should show the notice without any rich profile', async () => {
    await renderContent({ isContact: false });
    expect(shownTexts()).toContain('Vocês não são mais contatos.');
    expect(shownTexts()).not.toContain('Contando os dias');
    expect(mockUseSocialProfile).not.toHaveBeenCalled();
  });

  it('should not record a visit to a former contact', async () => {
    mockUseRecordVisit.mockClear();
    await renderContent({ isContact: false });
    expect(mockUseRecordVisit).not.toHaveBeenCalled();
  });

  it('should remove the "…" from the header when the contact is lost', async () => {
    await renderContent();
    await renderContent({ isContact: false });
    expect(mockSetOptions).toHaveBeenLastCalledWith({ headerRight: undefined });
  });
});
