import { useHeaderHeight } from '@react-navigation/elements';
import React, { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemedStyles } from '../../hooks/useTheme';
import { sizes, spacing, type ColorTokens } from '../theme';

type FormScreenProps = {
  children: ReactNode;
  /**
   * Centraliza o conteúdo na vertical (ex.: tela de login). Sem isso, o conteúdo
   * ocupa a altura toda, e um `View` com `flex: 1` empurra o rodapé para baixo.
   */
  isCentered?: boolean;
};

/**
 * Fundo da tela de formulário: sobe com o teclado e rola quando precisa.
 * Deve ser usado dentro de uma tela da native stack (com ou sem header).
 */
export function FormScreen({ children, isCentered = false }: FormScreenProps) {
  const styles = useThemedStyles(createStyles);
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  // Sem header nativo (ex.: Login), o próprio formulário respeita o notch.
  const safeArea = {
    paddingTop: (headerHeight === 0 ? insets.top : 0) + spacing.lg,
    paddingBottom: insets.bottom + spacing.lg,
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, isCentered && styles.centered]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.content, !isCentered && styles.fill, safeArea]}>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    scroll: { flexGrow: 1 },
    centered: { justifyContent: 'center' },
    fill: { flexGrow: 1 },
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      padding: spacing.lg,
      gap: spacing.md,
    },
  });
