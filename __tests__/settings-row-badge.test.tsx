// Número em "Ver meu perfil" na aba Conta (STEP-SOC-03, S-SOC-9): o `Badge`
// da `SettingsRow` aparece com o número e some no 0.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { SettingsRow } from '../src/components/ui/SettingsRow';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance);
const row = () =>
  (root.container.queryAll((node: any) => node.props?.accessibilityRole === 'button') as any[])[0];

async function renderRow(props: Partial<React.ComponentProps<typeof SettingsRow>>) {
  await act(async () => {
    root.render(
      <SettingsRow icon="person-circle-outline" title="Ver meu perfil" onPress={jest.fn()} {...props} />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('SettingsRow badge', () => {
  it('should show the count next to the title', async () => {
    await renderRow({
      badgeCount: 3,
      accessibilityLabel: 'Ver meu perfil, 3 depoimentos pendentes',
    });
    expect(shownTexts()).toEqual(['Ver meu perfil', '3']);
    expect(row().props.accessibilityLabel).toBe('Ver meu perfil, 3 depoimentos pendentes');
  });

  it('should show "99+" above 99', async () => {
    await renderRow({ badgeCount: 120 });
    expect(shownTexts()).toContain('99+');
  });

  it('should hide the badge at 0', async () => {
    await renderRow({ badgeCount: 0 });
    expect(shownTexts()).toEqual(['Ver meu perfil']);
    expect(row().props.accessibilityLabel).toBe('Ver meu perfil');
  });
});
