import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { sizes, spacing, typography, type ColorTokens } from '../theme';

type ListItemProps = {
  title: string;
  subtitle?: string;
  /** Normalmente um `Avatar md`. */
  leading?: ReactNode;
  /** Canto superior direito (hora, data). */
  meta?: string;
  /** Canto inferior direito (ex.: `Badge`). */
  trailing?: ReactNode;
  /** Linha de botões abaixo do texto, fora do elemento tocável. */
  actions?: ReactNode;
  isUnread?: boolean;
  onPress?: () => void;
  /** Rótulo lido pelo leitor de tela. Padrão: título, subtítulo e meta. */
  accessibilityLabel?: string;
};

export function ListItem({
  title,
  subtitle,
  leading,
  meta,
  trailing,
  actions,
  isUnread = false,
  onPress,
  accessibilityLabel,
}: ListItemProps) {
  const styles = useThemedStyles(createStyles);
  const label =
    accessibilityLabel ??
    [title, subtitle, meta].filter(part => Boolean(part)).join(', ');

  return (
    <View style={styles.item}>
      <Pressable
        accessible
        accessibilityLabel={label}
        accessibilityRole={onPress ? 'button' : undefined}
        disabled={onPress === undefined}
        onPress={onPress}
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
              <Text style={[styles.meta, isUnread && styles.metaUnread]}>
                {meta}
              </Text>
            )}
          </View>
          {(subtitle !== undefined || trailing !== undefined) && (
            <View style={styles.line}>
              <Text
                numberOfLines={1}
                style={[styles.subtitle, isUnread && styles.subtitleUnread]}
              >
                {subtitle}
              </Text>
              {trailing}
            </View>
          )}
        </View>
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
    subtitle: { ...typography.bodySmall, color: c.onSurfaceVariant, flex: 1 },
    subtitleUnread: { color: c.onSurface, fontWeight: '600' },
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
