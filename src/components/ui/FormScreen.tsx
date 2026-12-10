import React, { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { useThemedStyles } from '../../hooks/useTheme';

type FormScreenProps = {
  children: ReactNode;
  /** Centraliza o conteúdo na vertical (ex.: tela de login). */
  isCentered?: boolean;
};

/** Fundo da tela de formulário: sobe com o teclado e rola quando precisa. */
export function FormScreen({ children, isCentered = false }: FormScreenProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, isCentered && styles.centered]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.primary },
    content: { flexGrow: 1, padding: spacing.lg, gap: spacing.md },
    centered: { justifyContent: 'center' },
  });
