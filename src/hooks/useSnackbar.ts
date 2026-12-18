import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useCallback, useContext, useEffect } from 'react';
import {
  SnackbarContext,
  type SnackbarOptions,
} from '../components/ui/SnackbarProvider';

/**
 * `isAboveTabBar`: a tela vai voltar para as abas junto com o aviso (ex.:
 * recusar pelo perfil volta para Pedidos, screens.md §12.11.4), então ele
 * já aparece acima da tab bar.
 */
export type ShowSnackbarOptions = Omit<SnackbarOptions, 'bottomOffset'> & {
  isAboveTabBar?: boolean;
};

// Altura da tab bar vista por último, para os avisos que voltam para as abas.
let lastTabBarHeight = 0;

/**
 * Função para mostrar um Snackbar. Dentro das abas, ele fica acima da tab bar.
 * Exige o `SnackbarProvider` (montado em App.tsx).
 */
export function useSnackbar() {
  const show = useContext(SnackbarContext);
  // `undefined` fora das abas (ex.: Adicionar contato).
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;

  useEffect(() => {
    if (tabBarHeight > 0) {
      lastTabBarHeight = tabBarHeight;
    }
  }, [tabBarHeight]);

  return useCallback(
    ({ isAboveTabBar = false, ...options }: ShowSnackbarOptions) => {
      if (show === undefined) {
        throw new Error('useSnackbar usado fora do SnackbarProvider.');
      }
      show({
        ...options,
        bottomOffset:
          tabBarHeight > 0 || !isAboveTabBar ? tabBarHeight : lastTabBarHeight,
      });
    },
    [show, tabBarHeight],
  );
}
