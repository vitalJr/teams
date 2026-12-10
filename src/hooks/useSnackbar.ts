import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useCallback, useContext } from 'react';
import {
  SnackbarContext,
  type SnackbarOptions,
} from '../components/ui/SnackbarProvider';

/**
 * Função para mostrar um Snackbar. Dentro das abas, ele fica acima da tab bar.
 * Exige o `SnackbarProvider` (montado em App.tsx).
 */
export function useSnackbar() {
  const show = useContext(SnackbarContext);
  // `undefined` fora das abas (ex.: Adicionar contato).
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;

  return useCallback(
    (options: Omit<SnackbarOptions, 'bottomOffset'>) => {
      if (show === undefined) {
        throw new Error('useSnackbar usado fora do SnackbarProvider.');
      }
      show({ ...options, bottomOffset: tabBarHeight });
    },
    [show, tabBarHeight],
  );
}
