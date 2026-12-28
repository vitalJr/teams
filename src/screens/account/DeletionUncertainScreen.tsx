import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, type ColorTokens } from '../../components/theme';
import { StateView } from '../../components/ui/StateView';
import {
  useAccountDeletionState,
  useUncertainDeletionCheck,
} from '../../hooks/useAccountDeletion';
import { useCurrentUser } from '../../hooks/useAuth';
import { useThemedStyles } from '../../hooks/useTheme';

/**
 * Resultado incerto (BR-DEL-013): tela raiz, sem botões. Confere sozinha ao
 * abrir e a cada volta da conexão (P-DEL-D4 = A).
 */
export function DeletionUncertainScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { uid } = useCurrentUser();
  const { isChecking } = useAccountDeletionState();
  useUncertainDeletionCheck(uid);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StateView
        icon="cloud-offline-outline"
        tone="warning"
        title="Não foi possível confirmar a exclusão da sua conta."
        titleRole="alert"
        description="Conecte-se à internet e abra o app de novo."
        status={isChecking ? 'Verificando…' : undefined}
        sidePadding={spacing.lg}
        isScrollable={false}
      />
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { flexGrow: 1 },
  });
