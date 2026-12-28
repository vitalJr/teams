// StateView: linha de status "Verificando…" (Resultado incerto, §16.2) e
// rolagem (STEP-DSG-12, item 5).
import React, { act } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { createRoot, type Root } from 'test-renderer';
import { StateView } from '../src/components/ui/StateView';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;
let announce: jest.SpyInstance;
const originalOS = Platform.OS;

const setPlatform = (os: typeof Platform.OS) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
};

async function renderStatus(status?: string) {
  await act(async () => {
    root.render(
      <StateView icon="cloud-offline-outline" title="Título" status={status} />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined);
});

afterEach(async () => {
  await act(async () => root.unmount());
  announce.mockRestore();
  setPlatform(originalOS);
});

describe('StateView status', () => {
  it('should announce the status on iOS when it appears', async () => {
    setPlatform('ios');

    await renderStatus('Verificando…');

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Verificando…');
  });

  it('should leave the status to the live region on Android', async () => {
    setPlatform('android');

    await renderStatus('Verificando…');

    expect(announce).not.toHaveBeenCalled();
    const liveRegions = root.container.queryAll(
      node => node.props?.accessibilityLiveRegion === 'polite',
    );
    expect(liveRegions.length).toBeGreaterThan(0);
  });

  it('should not announce anything without a status', async () => {
    setPlatform('ios');

    await renderStatus();

    expect(announce).not.toHaveBeenCalled();
  });

  it('should announce once more when the status appears again', async () => {
    setPlatform('ios');
    await renderStatus('Verificando…');
    await renderStatus();

    await renderStatus('Verificando…');

    expect(announce).toHaveBeenCalledTimes(2);
  });
});

describe('StateView scrolling', () => {
  const scrollViews = () =>
    root.container.queryAll(
      node => node.props?.keyboardShouldPersistTaps === 'handled',
    );

  it('should scroll by default, so large text and the keyboard do not cut it', async () => {
    await renderStatus();

    expect(scrollViews()).toHaveLength(1);
  });

  it('should not add a scroll when it is already inside something that scrolls', async () => {
    await act(async () => {
      root.render(
        <StateView icon="search-outline" title="Vazio" isScrollable={false} />,
      );
    });

    expect(scrollViews()).toHaveLength(0);
  });
});
