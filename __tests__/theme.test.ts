import { darkColors, lightColors } from '../src/components/theme';
import { navigationThemeFor } from '../src/navigation/navigationTheme';

describe('theme tokens', () => {
  it('should define the same color roles in the light and dark themes', () => {
    expect(Object.keys(darkColors).sort()).toEqual(
      Object.keys(lightColors).sort(),
    );
  });
});

describe('navigationThemeFor', () => {
  it('should map the light tokens to the navigation colors', () => {
    const theme = navigationThemeFor({ colors: lightColors, isDark: false });

    expect(theme.dark).toBe(false);
    expect(theme.colors).toMatchObject({
      primary: lightColors.primary,
      background: lightColors.background,
      card: lightColors.surface,
      text: lightColors.onSurface,
      border: lightColors.outlineVariant,
    });
  });

  it('should use the dark tokens when the device is in dark mode', () => {
    const theme = navigationThemeFor({ colors: darkColors, isDark: true });

    expect(theme.dark).toBe(true);
    expect(theme.colors.background).toBe(darkColors.background);
    expect(theme.colors.card).toBe(darkColors.surface);
  });
});

describe('readReceipt token (D57)', () => {
  it('should exist in both themes for the read ✓✓', () => {
    expect(lightColors.readReceipt).toBe('#9BE7FF');
    expect(darkColors.readReceipt).toBe('#9BE7FF');
  });
});
