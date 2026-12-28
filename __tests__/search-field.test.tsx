// SearchField: botão de limpar com 48 × 48 de toque, sem hitSlop (STEP-DSG-12, item 4).
import React, { act } from 'react';
import { StyleSheet } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { SearchField } from '../src/components/ui/SearchField';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;

const clearButton = (): TestInstance | undefined =>
  root.container.queryAll(
    node => node.props?.accessibilityLabel === 'Limpar busca',
  )[0];

async function renderField(value: string, onChangeText = jest.fn()) {
  await act(async () => {
    root.render(
      <SearchField value={value} onChangeText={onChangeText} label="Buscar" />,
    );
  });
  return onChangeText;
}

beforeEach(() => {
  root = createRoot();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('SearchField clear button', () => {
  it('should have a 48 × 48 touch area of its own, without hitSlop', async () => {
    await renderField('ana');

    const button = clearButton();
    const style = StyleSheet.flatten(button?.props.style);
    expect(style).toMatchObject({ width: 48, height: 48 });
    expect(button?.props.hitSlop).toBeUndefined();
  });

  it('should keep the touch area inside a 48 container that takes 40 in the layout', async () => {
    await renderField('ana');

    const container = root.container.children[0] as TestInstance;
    expect(StyleSheet.flatten(container.props.style)).toMatchObject({
      minHeight: 48,
      marginVertical: -4,
    });
  });

  it('should clear the search when tapped', async () => {
    const onChangeText = await renderField('ana');

    await act(async () => clearButton()?.props.onClick());

    expect(onChangeText).toHaveBeenCalledWith('');
  });

  it('should not show the clear button without text', async () => {
    await renderField('');

    expect(clearButton()).toBeUndefined();
  });
});
