import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { motion } from '../theme';
import type { IconName } from './icons';
import { Snackbar, type SnackbarAction } from './Snackbar';

export type SnackbarOptions = {
  message: string;
  action?: SnackbarAction;
  /** Ícone opcional antes do texto; sem ele, só o texto (padrão). */
  icon?: IconName;
  /** Distância da base da tela (altura da tab bar, quando houver). */
  bottomOffset?: number;
};

type ShownSnackbar = SnackbarOptions & { key: number };

export const SnackbarContext = createContext<
  ((options: SnackbarOptions) => void) | undefined
>(undefined);

/** Mostra um Snackbar por vez sobre o app. Use `useSnackbar()` para exibir. */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ShownSnackbar | null>(null);
  const nextKey = useRef(0);

  const show = useCallback((options: SnackbarOptions) => {
    // Um novo aviso substitui o atual (a chave nova reinicia o tempo).
    nextKey.current += 1;
    setCurrent({ ...options, key: nextKey.current });
    AccessibilityInfo.announceForAccessibility(options.message);
  }, []);

  const dismiss = useCallback(() => setCurrent(null), []);

  useEffect(() => {
    if (current === null) {
      return undefined;
    }
    // Com uma ação, o tempo dobra para dar tempo de tocar nela.
    const duration =
      current.action === undefined ? motion.snackbarMs : motion.snackbarMs * 2;
    const timer = setTimeout(dismiss, duration);
    return () => clearTimeout(timer);
  }, [current, dismiss]);

  return (
    <SnackbarContext.Provider value={show}>
      <View style={styles.root}>
        {children}
        {current !== null && (
          <Snackbar
            key={current.key}
            message={current.message}
            action={current.action}
            icon={current.icon}
            bottomOffset={current.bottomOffset ?? 0}
            onDismiss={dismiss}
          />
        )}
      </View>
    </SnackbarContext.Provider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
