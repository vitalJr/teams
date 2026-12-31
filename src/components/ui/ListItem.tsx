import Ionicons from '@expo/vector-icons/Ionicons';
import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

/** Ação extra lida pelo leitor de tela (as mesmas do toque longo). */
export type ListItemAccessibilityAction = {
  label: string;
  onActivate: () => void;
};

type ListItemProps = {
  title: string;
  subtitle?: string;
  /** Ícone antes do subtítulo, na cor dele (ex.: prévia de imagem); nunca é cortado. */
  subtitleIcon?: IconName;
  /** Subtítulo em `primary` e peso normal, mesmo não lido (ex.: "digitando…"). */
  isSubtitleHighlighted?: boolean;
  /** Subtítulo em itálico (ex.: "Mensagem apagada"). */
  isSubtitleItalic?: boolean;
  /** Normalmente um `Avatar md`. */
  leading?: ReactNode;
  /** Canto superior direito (hora, data). */
  meta?: string;
  /** Canto inferior direito (ex.: `Badge`). */
  trailing?: ReactNode;
  /** Chevron à direita: o toque abre outra tela (ex.: o perfil). */
  hasChevron?: boolean;
  /** Linha de botões abaixo do texto, fora do elemento tocável. */
  actions?: ReactNode;
  isUnread?: boolean;
  /** Data em `primary` e negrito (padrão: `isUnread`); falso na conversa silenciada (design fase 6). */
  isMetaHighlighted?: boolean;
  onPress?: () => void;
  /** Toque longo: normalmente abre um `ActionSheet`. */
  onLongPress?: () => void;
  /** Ações do toque longo para quem usa leitor de tela. */
  accessibilityActions?: readonly ListItemAccessibilityAction[];
  /** Rótulo lido pelo leitor de tela. Padrão: título, subtítulo e meta. */
  accessibilityLabel?: string;
  /** Dica do leitor de tela para o toque (ex.: "Abre o perfil."). */
  accessibilityHint?: string;
};

export function ListItem({
  title,
  subtitle,
  subtitleIcon,
  isSubtitleHighlighted = false,
  isSubtitleItalic = false,
  leading,
  meta,
  trailing,
  hasChevron = false,
  actions,
  isUnread = false,
  isMetaHighlighted = isUnread,
  onPress,
  onLongPress,
  accessibilityActions = [],
  accessibilityLabel,
  accessibilityHint,
}: ListItemProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const label =
    accessibilityLabel ??
    [title, subtitle, meta].filter(part => Boolean(part)).join(', ');

  return (
    <View style={styles.item}>
      <Pressable
        accessible
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityActions={accessibilityActions.map(action => ({
          name: action.label,
          label: action.label,
        }))}
        onAccessibilityAction={event =>
          accessibilityActions
            .find(action => action.label === event.nativeEvent.actionName)
            ?.onActivate()
        }
        disabled={onPress === undefined && onLongPress === undefined}
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {leading}
        <View style={styles.text}>
          <View style={styles.line}>
            <Text
              numberOfLines={1}
              style={[styles.title, isUnread && styles.titleUnread]}
            >
              {title}
            </Text>
            {meta !== undefined && (
              <Text
                style={[styles.meta, isMetaHighlighted && styles.metaUnread]}
              >
                {meta}
              </Text>
            )}
          </View>
          {(subtitle !== undefined || trailing !== undefined) && (
            <View style={styles.line}>
              <View style={styles.subtitleLine}>
                {subtitleIcon !== undefined && (
                  <Ionicons
                    accessible={false}
                    name={subtitleIcon}
                    size={iconSize.sm}
                    color={
                      isUnread ? colors.onSurface : colors.onSurfaceVariant
                    }
                  />
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.subtitle,
                    isUnread && styles.subtitleUnread,
                    isSubtitleHighlighted && styles.subtitleHighlighted,
                    isSubtitleItalic && styles.subtitleItalic,
                  ]}
                >
                  {subtitle}
                </Text>
              </View>
              {trailing}
            </View>
          )}
        </View>
        {hasChevron && (
          <Ionicons
            accessible={false}
            name="chevron-forward"
            size={iconSize.md}
            color={colors.outline}
          />
        )}
      </Pressable>
      {actions !== undefined && <View style={styles.actions}>{actions}</View>}
      <View style={styles.divider} />
    </View>
  );
}

// O texto (e o divisor) começa depois do avatar: 16 de margem + 48 + 12.
const TEXT_INSET = spacing.md + sizes.avatar.md + spacing.ms;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    item: { backgroundColor: c.surface },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      minHeight: sizes.listItemMinHeight,
      paddingVertical: spacing.ms,
      paddingHorizontal: spacing.md,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    text: { flex: 1, gap: spacing.xxs },
    line: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: spacing.sm,
    },
    title: { ...typography.title, color: c.onSurface, flex: 1 },
    titleUnread: { fontWeight: '700' },
    subtitleLine: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    subtitle: { ...typography.bodySmall, color: c.onSurfaceVariant, flex: 1 },
    subtitleUnread: { color: c.onSurface, fontWeight: '600' },
    subtitleHighlighted: { color: c.primary, fontWeight: '400' },
    subtitleItalic: { fontStyle: 'italic' },
    meta: { ...typography.caption, color: c.onSurfaceVariant },
    metaUnread: { color: c.primary, fontWeight: '600' },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      paddingLeft: TEXT_INSET,
      paddingRight: spacing.md,
      paddingBottom: spacing.ms,
      marginTop: -spacing.xs,
    },
    divider: {
      height: 1,
      marginLeft: TEXT_INSET,
      backgroundColor: c.outlineVariant,
    },
  });
