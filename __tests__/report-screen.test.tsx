// Tela Denunciar (STEP-SOC-09, FR-SOC-015, design social SOC-09): pergunta,
// 4 motivos sem pré-seleção, aviso do bloqueio, "Denunciar e bloquear"
// desabilitado até escolher, recusas no InlineMessage e Snackbar no sucesso.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import type { ReportTarget } from '../src/lib/reports';
import { ReportScreen } from '../src/screens/social/ReportScreen';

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
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'carol' }) }));
let mockIsConnected = true;
jest.mock('../src/hooks/useConnection', () => ({
  useIsOffline: () => !mockIsConnected,
  useIsConnected: () => mockIsConnected,
}));
let mockBlockedIds: string[] = [];
jest.mock('../src/hooks/useBlockedUsers', () => ({
  useBlockedUsers: () => ({
    status: 'ready',
    data: mockBlockedIds.map(id => ({ id, name: id, email: '', createdAt: 1 })),
  }),
  isInBlockedList: (list: any, id: string) => list.data.some((item: any) => item.id === id),
}));
let mockContacts: { id: string; name: string; email: string; createdAt: number }[] = [];
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({ status: 'ready', data: mockContacts }),
}));
const mockShowSnackbar = jest.fn();
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
const mockSendReport = jest.fn();
jest.mock('../src/modules/social/report-flow', () => ({
  sendReportWithChecks: (input: unknown) => mockSendReport(input),
}));

const target: ReportTarget = {
  contentType: 'scrap',
  authorUid: 'rafael',
  authorName: 'Rafael Moura',
  ownerUid: 'ana',
  contentId: 's1',
  text: 'oi',
};

const setOptions = jest.fn();
const goBack = jest.fn();
let previousRoute = 'Scraps';
let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const radios = () => findAll(node => node.props?.accessibilityRole === 'radio' && node.props?.onClick);
const radio = (label: string) => radios().find(node => node.props.accessibilityLabel === label);
const submitButton = () =>
  findAll(
    node =>
      node.props?.accessibilityRole === 'button' &&
      node.props?.onClick &&
      textsOf(node).join('').startsWith('Denunciar'),
  )[0];
const press = (node: any) => act(async () => node.props.onClick());

async function renderScreen(params: ReportTarget = target) {
  await act(async () => {
    root.render(
      <ReportScreen
        {...({
          navigation: {
            setOptions,
            goBack,
            getState: () => ({ index: 1, routes: [{ name: previousRoute }, { name: 'Report' }] }),
          },
          route: { key: 'R', name: 'Report', params },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockIsConnected = true;
  mockBlockedIds = [];
  mockContacts = [];
  previousRoute = 'Scraps';
  mockSendReport.mockResolvedValue({ status: 'sent', didBlock: true });
});

afterEach(() => {
  act(() => root.unmount());
});

it('should title the modal with the content type', async () => {
  await renderScreen({ ...target, contentType: 'comment' });
  expect(setOptions.mock.calls.at(-1)?.[0].title).toBe('Denunciar comentário');
});

it('should ask why, with the four reasons and none selected', async () => {
  await renderScreen();
  expect(shownTexts()).toContain('Por que você está denunciando este recado de Rafael Moura?');
  expect(radios().map(node => node.props.accessibilityLabel)).toEqual([
    'Assédio ou ofensa',
    'Conteúdo impróprio',
    'Spam',
    'Outro',
  ]);
  expect(radios().every(node => node.props.accessibilityState.checked === false)).toBe(true);
});

it('should keep "Denunciar e bloquear" disabled until a reason is chosen', async () => {
  await renderScreen();
  expect(submitButton().props.accessibilityState.disabled).toBe(true);
  await press(radio('Spam'));
  expect(radio('Spam').props.accessibilityState.checked).toBe(true);
  expect(submitButton().props.accessibilityState.disabled).toBe(false);
});

it('should warn that the author will be blocked', async () => {
  await renderScreen();
  expect(shownTexts()).toContain('Rafael Moura será bloqueado:');
  expect(textsOf(submitButton()).join('')).toBe('Denunciar e bloquear');
});

it('should drop the warning and show "Denunciar" when the author is already blocked', async () => {
  mockBlockedIds = ['rafael'];
  await renderScreen();
  expect(shownTexts()).not.toContain('será bloqueado');
  expect(textsOf(submitButton()).join('')).toBe('Denunciar');
});

it('should send the reason with the block copy, close and show the Snackbar', async () => {
  await renderScreen();
  await press(radio('Assédio ou ofensa'));
  await press(submitButton());
  expect(mockSendReport).toHaveBeenCalledWith({
    isConnected: true,
    reporterUid: 'carol',
    target,
    reason: 'harassment',
    blockCopy: { id: 'rafael', name: 'Rafael Moura', email: '' },
    isAuthorBlocked: false,
  });
  expect(mockShowSnackbar).toHaveBeenCalledWith({
    message: 'Denúncia enviada. Rafael Moura foi bloqueado.',
    isAboveTabBar: false,
  });
  expect(goBack).toHaveBeenCalledTimes(1);
});

it('should copy the contact name and e-mail to the blocked list when the author is a contact', async () => {
  mockContacts = [{ id: 'rafael', name: 'Rafa', email: 'rafa@x.com', createdAt: 1 }];
  await renderScreen();
  await press(radio('Spam'));
  await press(submitButton());
  expect(mockSendReport).toHaveBeenCalledWith(
    expect.objectContaining({ blockCopy: { id: 'rafael', name: 'Rafa', email: 'rafa@x.com' } }),
  );
});

it('should show only "Denúncia enviada." when nothing was blocked', async () => {
  mockSendReport.mockResolvedValue({ status: 'sent', didBlock: false });
  await renderScreen();
  await press(radio('Outro'));
  await press(submitButton());
  expect(mockShowSnackbar).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Denúncia enviada.' }),
  );
});

it('should say I already reported it and that the author was blocked again (Q-SOC-11 = A)', async () => {
  mockSendReport.mockResolvedValue({ status: 'alreadyReported', didBlock: true });
  await renderScreen();
  await press(radio('Spam'));
  await press(submitButton());
  expect(mockShowSnackbar).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Você já denunciou este conteúdo. Rafael Moura foi bloqueado.' }),
  );
  expect(goBack).toHaveBeenCalledTimes(1);
});

it('should say only that I already reported it when nothing was written', async () => {
  mockSendReport.mockResolvedValue({ status: 'alreadyReported', didBlock: false });
  await renderScreen();
  await press(radio('Spam'));
  await press(submitButton());
  expect(mockShowSnackbar).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Você já denunciou este conteúdo.' }),
  );
});

it('should show the Snackbar above the tab bar when it came from Novidades', async () => {
  previousRoute = 'Home';
  await renderScreen();
  await press(radio('Spam'));
  await press(submitButton());
  expect(mockShowSnackbar).toHaveBeenCalledWith(expect.objectContaining({ isAboveTabBar: true }));
});

it('should block closing by back button or gesture while sending (R-SOC-6)', async () => {
  mockSendReport.mockReturnValue(new Promise(() => undefined));
  await renderScreen();
  expect(mockPreventRemove?.isPrevented).toBe(false);
  expect(setOptions.mock.calls.at(-1)?.[0].gestureEnabled).toBe(true);

  await press(radio('Spam'));
  await press(submitButton());

  expect(mockPreventRemove?.isPrevented).toBe(true);
  expect(setOptions.mock.calls.at(-1)?.[0].gestureEnabled).toBe(false);
  expect(goBack).not.toHaveBeenCalled();
});

it('should keep the screen open with the message when there is no connection', async () => {
  mockIsConnected = false;
  mockSendReport.mockResolvedValue({ status: 'failed', message: 'Sem conexão com a internet.' });
  await renderScreen();
  await press(radio('Spam'));
  await press(submitButton());
  expect(shownTexts()).toContain('Sem conexão com a internet.');
  expect(goBack).not.toHaveBeenCalled();
  expect(mockShowSnackbar).not.toHaveBeenCalled();
});

it('should keep the chosen reason after a failure so it can be sent again', async () => {
  mockSendReport.mockResolvedValue({
    status: 'failed',
    message: 'Não foi possível enviar a denúncia. Tente de novo.',
  });
  await renderScreen();
  await press(radio('Spam'));
  await press(submitButton());
  expect(shownTexts()).toContain('Não foi possível enviar a denúncia. Tente de novo.');
  expect(radio('Spam').props.accessibilityState.checked).toBe(true);
});
