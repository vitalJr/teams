import React, {
  createContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import { createNoticeSlot } from '../../lib/notice-slot';
import { motion } from '../theme';
import { InAppNotice, type InAppNoticeContent } from './InAppNotice';

export type InAppNoticeApi = {
  /** Mostra o aviso; um novo substitui o atual e reinicia o tempo. */
  show: (content: InAppNoticeContent) => void;
  /** Tira o aviso visível, como se o tempo tivesse acabado (ex.: "Sem conexão", D36). */
  hide: () => void;
};

export const InAppNoticeContext = createContext<InAppNoticeApi | undefined>(
  undefined,
);

/**
 * Camada única dos avisos dentro do app, acima de todas as telas (components.md,
 * InAppNotice). Use `useInAppNotice()` para mostrar um aviso.
 */
export function InAppNoticeProvider({ children }: { children: ReactNode }) {
  const [slot] = useState(createNoticeSlot<InAppNoticeContent>);
  const shown = useSyncExternalStore(slot.subscribe, slot.getSnapshot);
  // Com leitor de tela, o tempo dobra (D35).
  const isScreenReaderOn = useScreenReaderEnabled();
  const durationMs = useRef<number>(motion.inAppNoticeMs);
  useEffect(() => {
    durationMs.current = motion.inAppNoticeMs * (isScreenReaderOn ? 2 : 1);
  }, [isScreenReaderOn]);

  const api = useMemo<InAppNoticeApi>(
    () => ({
      show: content => {
        slot.show(content, durationMs.current);
        AccessibilityInfo.announceForAccessibility(content.announcement);
      },
      hide: () => slot.leave('timeout'),
    }),
    [slot],
  );

  return (
    <InAppNoticeContext.Provider value={api}>
      <View style={styles.root}>
        {children}
        {shown !== null && (
          <InAppNotice
            notice={shown}
            onHoldStart={slot.pause}
            onHoldEnd={slot.resume}
            onLeave={slot.leave}
            onExited={slot.remove}
          />
        )}
      </View>
    </InAppNoticeContext.Provider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
