// Ícone de conversas no cabeçalho de Novidades (STEP-SOC-11, FR-SOC-018,
// design social SOC-11): número de conversas com não lidas (0 = sem número,
// "99+" acima de 99), rótulo acessível e toque.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { ConversationsButton } from '../src/components/home/ConversationsButton';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance);
const button = () =>
  (root.container.queryAll(
    (node: any) => node.props?.accessibilityRole === 'button' && typeof node.props?.onClick === 'function',
  ) as any[])[0];

async function renderButton(unreadCount: number, onPress = jest.fn()) {
  await act(async () => {
    root.render(<ConversationsButton unreadCount={unreadCount} onPress={onPress} />);
  });
}

beforeEach(() => {
  root = createRoot();
});

afterEach(() => {
  act(() => root.unmount());
});

it('should show no number and read "Conversas" with 0 unread conversations', async () => {
  await renderButton(0);

  expect(shownTexts()).toEqual([]);
  expect(button().props.accessibilityLabel).toBe('Conversas');
});

it('should read the singular with 1 unread conversation', async () => {
  await renderButton(1);

  expect(shownTexts()).toEqual(['1']);
  expect(button().props.accessibilityLabel).toBe('Conversas, 1 não lida');
});

it('should show 3 with 3 unread conversations', async () => {
  await renderButton(3);

  expect(shownTexts()).toEqual(['3']);
  expect(button().props.accessibilityLabel).toBe('Conversas, 3 não lidas');
});

it('should show 99 with 99 unread conversations', async () => {
  await renderButton(99);

  expect(shownTexts()).toEqual(['99']);
  expect(button().props.accessibilityLabel).toBe('Conversas, 99 não lidas');
});

it('should show "99+" above 99 unread conversations', async () => {
  await renderButton(120);

  expect(shownTexts()).toEqual(['99+']);
  expect(button().props.accessibilityLabel).toBe('Conversas, mais de 99 não lidas');
});

it('should give the hint that it opens the conversation list', async () => {
  await renderButton(0);

  expect(button().props.accessibilityHint).toBe('Abre a lista de conversas.');
});

it('should call onPress when tapped', async () => {
  const onPress = jest.fn();
  await renderButton(2, onPress);

  act(() => button().props.onClick());

  expect(onPress).toHaveBeenCalledTimes(1);
});
