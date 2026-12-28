// Tela informativa da exclusão com "Baixar meus dados" (STEP-DEL-03,
// screens.md §16.3): o botão e "Continuar" desabilitado durante a geração.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { DeleteAccountScreen } from '../src/screens/account/DeleteAccountScreen';

const mockStart = jest.fn();
let mockIsGenerating = false;

jest.mock('../src/hooks/useExportMyData', () => ({
  useExportMyData: () => ({
    status: mockIsGenerating ? 'generating' : 'idle',
    isGenerating: mockIsGenerating,
    start: mockStart,
    cancel: jest.fn(),
  }),
}));
jest.mock('@react-navigation/elements', () => ({ useHeaderHeight: () => 0 }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

const screenProps = {
  navigation: { navigate: jest.fn(), goBack: jest.fn() },
  route: { key: 'DeleteAccount', name: 'DeleteAccount' },
} as any;

let root: Root;

const buttons = () =>
  root.container.queryAll(
    (node: any) => node.props?.accessibilityRole === 'button',
  ) as any[];
const buttonLabeled = (label: string) =>
  buttons().find(button => button.props.accessibilityLabel === label);

async function renderScreen() {
  await act(async () => {
    root.render(<DeleteAccountScreen {...screenProps} />);
  });
}

beforeEach(() => {
  root = createRoot();
  mockIsGenerating = false;
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('DeleteAccountScreen with "Baixar meus dados"', () => {
  it('should place the export button between the blocks and "Continuar"', async () => {
    await renderScreen();
    expect(buttons().map(button => button.props.accessibilityLabel)).toEqual([
      'Baixar meus dados',
      'Continuar',
      'Cancelar',
    ]);
  });

  it('should start the export when the button is tapped', async () => {
    await renderScreen();
    await act(async () => buttonLabeled('Baixar meus dados')?.props.onClick());
    expect(mockStart).toHaveBeenCalledTimes(1);
  });

  it('should keep "Continuar" enabled when not generating', async () => {
    await renderScreen();
    expect(buttonLabeled('Continuar')?.props.accessibilityState).toMatchObject({
      disabled: false,
    });
  });

  it('should disable "Continuar" and show "Gerando arquivo…" while generating', async () => {
    mockIsGenerating = true;
    await renderScreen();
    expect(buttonLabeled('Continuar')?.props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(buttonLabeled('Gerando arquivo…')).toBeDefined();
  });
});
