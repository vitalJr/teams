import Ionicons from '@expo/vector-icons/Ionicons';
import React, {
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

/** Instância do campo, para `ref` (ex.: `ref.current?.focus()`). */
export type TextFieldRef = ComponentRef<typeof TextInput>;

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  /** Rótulo visível acima do campo (também lido pelo leitor de tela). */
  label: string;
  helperText?: string;
  /** Quando presente, o campo fica em estado de erro. */
  errorText?: string | null;
  leadingIcon?: IconName;
  /** Elemento à direita, dentro do campo (ex.: mostrar senha). */
  trailing?: ReactNode;
  /**
   * Contador "n/limite" abaixo do campo, à direita (design social §4). Usa
   * `value` e `maxLength`.
   */
  showsCounter?: boolean;
  /** Fração do limite a partir da qual o contador aparece (padrão: sempre). */
  counterFrom?: number;
  /** Linhas visíveis de um campo `multiline` (padrão: 1). */
  visibleLines?: number;
  ref?: Ref<TextFieldRef>;
};

type FocusHandler = NonNullable<TextInputProps['onFocus']>;
type BlurHandler = NonNullable<TextInputProps['onBlur']>;

/** Campo de texto com rótulo, ajuda e erro (components.md §3). */
export function TextField({
  label,
  helperText,
  errorText,
  leadingIcon,
  trailing,
  showsCounter = false,
  counterFrom = 0,
  visibleLines = 1,
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...inputProps
}: TextFieldProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(errorText);
  const counter = counterOf(
    showsCounter,
    counterFrom,
    inputProps.value,
    inputProps.maxLength,
  );
  const linesStyle =
    visibleLines > 1
      ? {
          minHeight: visibleLines * typography.body.lineHeight,
          textAlignVertical: 'top' as const,
        }
      : undefined;

  const handleFocus: FocusHandler = event => {
    setIsFocused(true);
    onFocus?.(event);
  };
  const handleBlur: BlurHandler = event => {
    setIsFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={!editable && styles.disabled}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.field,
          visibleLines > 1 && styles.fieldMultiline,
          isFocused && styles.fieldFocused,
          hasError && styles.fieldError,
        ]}
      >
        {leadingIcon !== undefined && (
          <Ionicons
            name={leadingIcon}
            size={iconSize.md}
            color={colors.onSurfaceVariant}
          />
        )}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={errorText || helperText}
          placeholderTextColor={colors.onSurfaceVariant}
          selectionColor={colors.primary}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...inputProps}
          style={[styles.input, linesStyle]}
        />
        {trailing}
      </View>
      {hasError ? (
        <View style={styles.supportRow} accessibilityLiveRegion="polite">
          <Ionicons
            name="alert-circle-outline"
            size={iconSize.sm}
            color={colors.error}
          />
          <Text style={[styles.support, styles.errorText]}>{errorText}</Text>
        </View>
      ) : (
        helperText !== undefined && (
          <Text style={[styles.support, styles.supportRow]}>{helperText}</Text>
        )
      )}
      {counter !== null && (
        <Text
          style={[
            styles.support,
            styles.counter,
            counter.isAtLimit && styles.counterAtLimit,
          ]}
        >
          {counter.text}
        </Text>
      )}
    </View>
  );
}

/** "n/limite"; no limite fica `onSurface` semibold, sem ser erro (design social §4). */
function counterOf(
  showsCounter: boolean,
  counterFrom: number,
  value: string | undefined,
  maxLength: number | undefined,
): { text: string; isAtLimit: boolean } | null {
  if (!showsCounter || maxLength === undefined) {
    return null;
  }
  const length = (value ?? '').length;
  if (length < maxLength * counterFrom) {
    return null;
  }
  return { text: `${length}/${maxLength}`, isAtLimit: length >= maxLength };
}

// A borda passa de 1 para 2 px no foco/erro; o padding compensa para o texto não pular.
const BORDER = 1;
const BORDER_ACTIVE = 2;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    disabled: { opacity: stateOpacity.disabled },
    label: {
      ...typography.labelSmall,
      color: c.onSurface,
      marginBottom: spacing.xs + 2,
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: sizes.inputHeight,
      borderRadius: radius.md,
      backgroundColor: c.surface,
      borderWidth: BORDER,
      borderColor: c.outline,
      paddingHorizontal: spacing.md - BORDER,
    },
    fieldFocused: {
      borderWidth: BORDER_ACTIVE,
      borderColor: c.primary,
      paddingHorizontal: spacing.md - BORDER_ACTIVE,
    },
    fieldError: {
      borderWidth: BORDER_ACTIVE,
      borderColor: c.error,
      paddingHorizontal: spacing.md - BORDER_ACTIVE,
    },
    input: {
      flex: 1,
      fontSize: typography.body.fontSize,
      color: c.onSurface,
      paddingVertical: spacing.ms,
    },
    supportRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginTop: spacing.xs,
    },
    support: { ...typography.bodySmall, color: c.onSurfaceVariant },
    errorText: { color: c.error, flexShrink: 1 },
    fieldMultiline: { alignItems: 'flex-start' },
    counter: { textAlign: 'right', marginTop: spacing.xs },
    counterAtLimit: { color: c.onSurface, fontWeight: '600' },
  });
