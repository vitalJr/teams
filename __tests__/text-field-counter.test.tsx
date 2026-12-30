// TextField com contador "n/limite" e várias linhas (design social §4 e §6,
// perfil rico do STEP-SOC-01).
import React, { act } from 'react';
import { StyleSheet } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { TextField } from '../src/components/ui/TextField';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}

const shownTexts = () => textsOf(root.container as unknown as TestInstance);
const counterStyle = (text: string) =>
  StyleSheet.flatten(
    (root.container.queryAll(
      (node: any) => node.type === 'Text' && textsOf(node).join('') === text,
    ) as any[])[0]?.props.style,
  );
const input = () =>
  root.container.queryAll((node: any) => node.props?.accessibilityLabel === 'Humor')[0] as any;

async function renderField(props: Partial<React.ComponentProps<typeof TextField>>) {
  await act(async () => {
    root.render(<TextField label="Humor" value="" {...props} />);
  });
}

beforeEach(() => {
  root = createRoot();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('TextField counter', () => {
  it('should show "n/limite" when showsCounter is on', async () => {
    await renderField({ value: 'Feliz', maxLength: 60, showsCounter: true });
    expect(shownTexts()).toContain('5/60');
  });

  it('should show "0/limite" for an empty field', async () => {
    await renderField({ value: '', maxLength: 500, showsCounter: true });
    expect(shownTexts()).toContain('0/500');
  });

  it('should show "60/60" at the limit', async () => {
    await renderField({ value: 'a'.repeat(60), maxLength: 60, showsCounter: true });
    expect(shownTexts()).toContain('60/60');
  });

  it('should count an emoji as two UTF-16 units, like maxLength (L-DLV-4)', async () => {
    await renderField({ value: '😀', maxLength: 60, showsCounter: true });
    expect(shownTexts()).toContain('2/60');
  });

  it('should not show a counter without showsCounter', async () => {
    await renderField({ value: 'Feliz', maxLength: 60 });
    expect(shownTexts().some(text => text.includes('/60'))).toBe(false);
  });

  it('should hide the counter below counterFrom and show it from there (R-SOC-7)', async () => {
    await renderField({ value: 'a'.repeat(899), maxLength: 1000, showsCounter: true, counterFrom: 0.9 });
    expect(shownTexts().some(text => text.includes('/1000'))).toBe(false);
    await renderField({ value: 'a'.repeat(900), maxLength: 1000, showsCounter: true, counterFrom: 0.9 });
    expect(shownTexts()).toContain('900/1000');
  });

  it('should make the counter semibold only at the limit', async () => {
    await renderField({ value: 'a'.repeat(59), maxLength: 60, showsCounter: true });
    expect(counterStyle('59/60')?.fontWeight).not.toBe('600');
    await renderField({ value: 'a'.repeat(60), maxLength: 60, showsCounter: true });
    expect(counterStyle('60/60')?.fontWeight).toBe('600');
  });

  it('should pass maxLength to the input, so it accepts no more characters', async () => {
    await renderField({ value: '', maxLength: 60, showsCounter: true });
    expect(input().props.maxLength).toBe(60);
  });
});

describe('TextField visible lines', () => {
  it('should give a multiline field the height of the visible lines', async () => {
    await renderField({ multiline: true, visibleLines: 4 });
    const style = [input().props.style].flat(Infinity).filter(Boolean);
    expect(style).toEqual(
      expect.arrayContaining([expect.objectContaining({ minHeight: 88, textAlignVertical: 'top' })]),
    );
  });
});
