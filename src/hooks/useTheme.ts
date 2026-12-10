import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type ColorTokens } from '../components/theme';

export type Theme = { colors: ColorTokens; isDark: boolean };

// Objetos fixos: o mesmo tema devolve sempre a mesma referência (memoização estável).
const LIGHT_THEME: Theme = { colors: lightColors, isDark: false };
const DARK_THEME: Theme = { colors: darkColors, isDark: true };

/** Tema atual, seguindo o tema do aparelho (FR-DSG-003). */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? DARK_THEME : LIGHT_THEME;
}

/**
 * Estilos que dependem do tema. `createStyles` deve ser declarada fora do
 * componente (fim do arquivo), para o resultado ser memorizado por tema.
 */
export function useThemedStyles<T>(
  createStyles: (colors: ColorTokens) => T,
): T {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [createStyles, colors]);
}
