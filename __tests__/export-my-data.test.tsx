// "Baixar meus dados" na tela (STEP-DEL-03, screens.md §16.3): estados do
// hook, cancelamento silencioso e o botão.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { ExportDataButton } from '../src/components/account/ExportDataButton';
import { useExportMyData } from '../src/hooks/useExportMyData';
import type { ExportCancellation } from '../src/lib/data-export';

type Pending = {
  resolve: () => void;
  reject: (error: Error) => void;
  cancellation: ExportCancellation;
};

const mockPending: Pending[] = [];
const mockExportMyData = jest.fn(
  (_uid: string, cancellation: ExportCancellation) =>
    new Promise<void>((resolve, reject) => {
      mockPending.push({ resolve, reject, cancellation });
    }),
);
const mockShowSnackbar = jest.fn();
let mockIsConnected = true;

jest.mock('../src/modules/export/export-my-data', () => ({
  exportMyData: (uid: string, cancellation: ExportCancellation) =>
    mockExportMyData(uid, cancellation),
}));
jest.mock('../src/hooks/useAuth', () => ({
  useCurrentUser: () => ({ uid: 'me' }),
}));
jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
}));
jest.mock('../src/hooks/useSnackbar', () => ({
  useSnackbar: () => mockShowSnackbar,
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

const FAILED_SNACKBAR = {
  message: 'Não foi possível gerar o arquivo. Tente novamente.',
  icon: 'alert-circle-outline',
};

let root: Root;
let latest: ReturnType<typeof useExportMyData>;

function ExportProbe() {
  latest = useExportMyData();
  return null;
}

async function render(element: React.ReactElement) {
  await act(async () => {
    root.render(element);
  });
}

async function settle(action: () => void) {
  await act(async () => {
    action();
    await Promise.resolve();
  });
}

beforeEach(() => {
  root = createRoot();
  mockPending.length = 0;
  mockIsConnected = true;
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('useExportMyData', () => {
  it('should start idle', async () => {
    await render(<ExportProbe />);
    expect(latest.status).toBe('idle');
    expect(latest.isGenerating).toBe(false);
  });

  it('should be generating until the file is shared, then go back to idle', async () => {
    await render(<ExportProbe />);
    await settle(() => latest.start());

    expect(latest.isGenerating).toBe(true);
    expect(mockExportMyData).toHaveBeenCalledWith('me', expect.anything());

    await settle(() => mockPending[0]?.resolve());

    expect(latest.status).toBe('idle');
    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });

  it('should ignore a second tap while generating', async () => {
    await render(<ExportProbe />);
    await settle(() => latest.start());
    await settle(() => latest.start());
    expect(mockExportMyData).toHaveBeenCalledTimes(1);
  });

  it('should show the error Snackbar when the generation fails', async () => {
    await render(<ExportProbe />);
    await settle(() => latest.start());
    await settle(() => mockPending[0]?.reject(new Error('network')));

    expect(latest.status).toBe('error');
    expect(mockShowSnackbar).toHaveBeenCalledWith(FAILED_SNACKBAR);
  });

  it('should allow trying again after a failure', async () => {
    await render(<ExportProbe />);
    await settle(() => latest.start());
    await settle(() => mockPending[0]?.reject(new Error('network')));
    await settle(() => latest.start());

    expect(mockExportMyData).toHaveBeenCalledTimes(2);
    expect(latest.isGenerating).toBe(true);
  });

  it('should fail right away without connection, without reading anything', async () => {
    mockIsConnected = false;
    await render(<ExportProbe />);
    await settle(() => latest.start());

    expect(mockExportMyData).not.toHaveBeenCalled();
    expect(latest.status).toBe('error');
    expect(mockShowSnackbar).toHaveBeenCalledWith(FAILED_SNACKBAR);
  });

  it('should cancel silently on cancel()', async () => {
    await render(<ExportProbe />);
    await settle(() => latest.start());
    await settle(() => latest.cancel());

    expect(mockPending[0]?.cancellation.isCancelled()).toBe(true);
    expect(latest.status).toBe('idle');

    await settle(() => mockPending[0]?.reject(new Error('cancelled')));

    expect(latest.status).toBe('idle');
    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });

  it('should cancel silently when the screen closes', async () => {
    await render(<ExportProbe />);
    await settle(() => latest.start());
    await act(async () => root.unmount());
    root = createRoot();

    expect(mockPending[0]?.cancellation.isCancelled()).toBe(true);

    await settle(() => mockPending[0]?.reject(new Error('cancelled')));

    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });
});

describe('ExportDataButton', () => {
  const findButton = () =>
    root.container.queryAll(
      (node: any) => node.props?.accessibilityRole === 'button',
    )[0] as any;

  it('should show "Baixar meus dados" with its hint', async () => {
    await render(<ExportDataButton isGenerating={false} onPress={jest.fn()} />);
    const button = findButton();
    expect(button?.props.accessibilityLabel).toBe('Baixar meus dados');
    expect(button?.props.accessibilityHint).toBe(
      'Gera um arquivo com seus dados para guardar.',
    );
  });

  it('should show "Gerando arquivo…" and be read as busy while generating', async () => {
    await render(<ExportDataButton isGenerating onPress={jest.fn()} />);
    const button = findButton();
    expect(button?.props.accessibilityLabel).toBe('Gerando arquivo…');
    expect(button?.props.accessibilityState).toMatchObject({ busy: true });
  });

  it('should call onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<ExportDataButton isGenerating={false} onPress={onPress} />);
    await act(async () => findButton()?.props.onClick());
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
