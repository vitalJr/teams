// useBecameTrueWhileOpen (STEP-SOC-10, R-SOC-3 e R-SOC-4): só conta a mudança
// com a tela aberta, não o estado com que ela abre.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useBecameTrueWhileOpen } from '../src/hooks/useBecameTrueWhileOpen';

let lastResult: boolean | null = null;
function Probe({ value }: { value: boolean | undefined }) {
  lastResult = useBecameTrueWhileOpen(value);
  return null;
}

let root: Root;
const renderWith = (value: boolean | undefined) =>
  act(async () => {
    root.render(<Probe value={value} />);
  });

beforeEach(() => {
  root = createRoot();
  lastResult = null;
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('useBecameTrueWhileOpen', () => {
  it('should be false when the first known value is already true', async () => {
    await renderWith(true);
    expect(lastResult).toBe(false);
  });

  it('should be true when the value goes from false to true', async () => {
    await renderWith(false);
    await renderWith(true);
    expect(lastResult).toBe(true);
  });

  it('should ignore unknown values before the first known one', async () => {
    await renderWith(undefined);
    await renderWith(true);
    expect(lastResult).toBe(false);
  });

  it('should be true again after going back to false and then to true', async () => {
    await renderWith(false);
    await renderWith(true);
    await renderWith(false);
    expect(lastResult).toBe(false);
    await renderWith(true);
    expect(lastResult).toBe(true);
  });
});
