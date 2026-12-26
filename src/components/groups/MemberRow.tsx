import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { ADMIN_LABEL, memberRowLabel } from '../../lib/group-info';
import { OPEN_PROFILE_HINT } from '../contacts/ContactActionsSheet';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { Avatar, type ListItemAccessibilityAction } from '../ui';

type MemberRowProps = {
  uid: string;
  name: string;
  photo?: string;
  /** Nome do avatar (iniciais); "Você" usa o meu nome. */
  avatarName?: string;
  isAdmin: boolean;
  /** Contato (abre o perfil) ou, para administradores, a folha do membro (§29.2). */
  onPress?: () => void;
  /** Dica do toque; padrão "Abre o perfil.". */
  accessibilityHint?: string;
  /** Os itens da folha, para o leitor de tela (screens.md §29.2). */
  accessibilityActions?: readonly ListItemAccessibilityAction[];
  hasDivider?: boolean;
};

/** Membro em Dados do grupo (components.md §20): avatar, nome, "Administrador" e chevron se tocável. */
export function MemberRow({
  uid,
  name,
  photo,
  avatarName = name,
  isAdmin,
  onPress,
  accessibilityHint = OPEN_PROFILE_HINT,
  accessibilityActions = [],
  hasDivider = true,
}: MemberRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const isPressable = onPress !== undefined;

  return (
    <Pressable
      accessible
      accessibilityRole={isPressable ? 'button' : undefined}
      accessibilityLabel={memberRowLabel({ name, isAdmin })}
      accessibilityHint={isPressable ? accessibilityHint : undefined}
      accessibilityActions={accessibilityActions.map(action => ({
        name: action.label,
        label: action.label,
      }))}
      onAccessibilityAction={event =>
        accessibilityActions
          .find(action => action.label === event.nativeEvent.actionName)
          ?.onActivate()
      }
      disabled={!isPressable}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={avatarName} uid={uid} photo={photo} size="sm" />
      <View style={[styles.content, hasDivider && styles.divider]}>
        <Text numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        {isAdmin && <Text style={styles.admin}>{ADMIN_LABEL}</Text>}
        {isPressable && (
          <Ionicons
            name="chevron-forward"
            size={iconSize.md}
            color={colors.outline}
          />
        )}
      </View>
    </Pressable>
  );
}

const ROW_MIN_HEIGHT = 60;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingLeft: spacing.md,
      minHeight: ROW_MIN_HEIGHT,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    content: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      alignSelf: 'stretch',
      paddingRight: spacing.md,
    },
    divider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.outlineVariant,
    },
    name: { ...typography.body, color: c.onSurface, flex: 1 },
    admin: { ...typography.caption, fontWeight: '600', color: c.primary },
  });
