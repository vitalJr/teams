// RadioRow (design social §6, SOC-09): marcado, desmarcado e desabilitado.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { RadioRow } from '../src/components/ui/RadioRow';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;
const row = () =>
  (root.container.queryAll((node: any) => node.props?.accessibilityRole === 'radio' && node.props?.onClick) as any[])[0];
const icon = () => (root.container.queryAll((node: any) => node.type === 'Ionicons') as any[])[0];

async function renderRow(props: Partial<React.ComponentProps<typeof RadioRow>> = {}) {
  await act(async () => {
    root.render(<RadioRow label="Spam" isSelected={false} onSelect={jest.fn()} {...props} />);
  });
}

beforeEach(() => {
  root = createRoot();
});

afterEach(() => {
  act(() => root.unmount());
});

it('should be a radio with its label, unchecked', async () => {
  await renderRow();
  expect(row().props.accessibilityLabel).toBe('Spam');
  expect(row().props.accessibilityState).toEqual({ checked: false, disabled: false });
  expect(icon().props.name).toBe('radio-button-off');
});

it('should show the filled circle when selected', async () => {
  await renderRow({ isSelected: true });
  expect(row().props.accessibilityState.checked).toBe(true);
  expect(icon().props.name).toBe('radio-button-on');
});

it('should select when the whole row is pressed', async () => {
  const onSelect = jest.fn();
  await renderRow({ onSelect });
  await act(async () => row().props.onClick());
  expect(onSelect).toHaveBeenCalledTimes(1);
});

it('should report the disabled state', async () => {
  await renderRow({ disabled: true });
  expect(row().props.accessibilityState.disabled).toBe(true);
});
