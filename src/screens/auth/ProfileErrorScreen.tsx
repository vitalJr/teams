import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, type ColorTokens } from '../../components/theme';
import { ErrorState, InlineMessage } from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useProfile } from '../../hooks/useProfile';
import { useThemedStyles } from '../../hooks/useTheme';
import { signOut } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

// BR-SEC-004a: a leitura do perfil falhou, então não se sabe se ele existe.
export function ProfileErrorScreen(_props: RootScreenProps<'ProfileError'>) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { retry } = useProfile();
  const exit = useAsyncAction(signOut);

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <ErrorState
        title="Não foi possível carregar seu perfil"
        message="Verifique sua conexão e tente de novo."
        onRetry={retry}
        secondaryAction={{ title: 'Sair', onPress: exit.run }}
      />
      <View style={styles.message}>
        <InlineMessage tone="error" message={exit.error} />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    message: { paddingHorizontal: spacing.lg },
  });
