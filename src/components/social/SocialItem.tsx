import React, { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useThemedStyles } from '../../hooks/useTheme';
import { motion, sizes, spacing, typography, type ColorTokens } from '../theme';
import { Avatar, IconButton } from '../ui';
import { StatusTag } from './StatusTag';

export const NEW_ITEM_TAG = 'Novo';
export const ITEM_OPTIONS_LABEL = 'Mais opções';
export const OPEN_AUTHOR_PROFILE_LABEL = 'Ver perfil';
export const REPORT_ACTION_LABEL = 'Denunciar';

type SocialItemProps = {
  authorUid: string;
  authorName: string;
  /** Só de contatos (perfil público); sem foto, avatar de iniciais (8A). */
  authorPhoto?: string;
  dateText: string;
  text: string;
  accessibilityLabel: string;
  /** Entrou ao vivo com a tela aberta: tag "Novo" e entrada suave (BR-SOC-013). */
  isNew?: boolean;
  /** Autor contato: nome em `primary` e o toque abre o perfil dele. */
  onPressAuthor?: () => void;
  /** Há ação (ex.: "Apagar recado"): "…" e toque longo abrem o menu. */
  onOpenMenu?: () => void;
  /** Conteúdo de outra pessoa: "Denunciar" direto no leitor de tela (SOC-09). */
  onReport?: () => void;
  /**
   * `testimonial`: o texto em citação, com borda `primary`; `comment`: avatar
   * 32 (design social §6).
   */
  variant?: 'scrap' | 'testimonial' | 'comment';
  /** Etiquetas abaixo do nome (ex.: "Editado", "Aguardando aprovação"). */
  tags?: ReactNode;
  /** Botões abaixo do texto (ex.: "Aprovar" e "Apagar" de um pendente). */
  actions?: ReactNode;
};

/** Item de recado, depoimento ou comentário (`SocialItem`, design social §6): avatar, nome, data e texto. */
export function SocialItem({
  authorUid,
  authorName,
  authorPhoto,
  dateText,
  text,
  accessibilityLabel,
  isNew = false,
  onPressAuthor,
  onOpenMenu,
  onReport,
  variant = 'scrap',
  tags,
  actions,
}: SocialItemProps) {
  const styles = useThemedStyles(createStyles);
  const opacity = useEntryOpacity(isNew);
  const accessibilityActions = [
    ...(onPressAuthor ? [{ label: OPEN_AUTHOR_PROFILE_LABEL, run: onPressAuthor }] : []),
    ...(onOpenMenu ? [{ label: ITEM_OPTIONS_LABEL, run: onOpenMenu }] : []),
    ...(onReport ? [{ label: REPORT_ACTION_LABEL, run: onReport }] : []),
  ];

  return (
    <Animated.View style={[styles.item, { opacity }]}>
      <Pressable
        accessible
        accessibilityLabel={
          isNew ? `${NEW_ITEM_TAG}. ${accessibilityLabel}` : accessibilityLabel
        }
        accessibilityActions={accessibilityActions.map(action => ({
          name: action.label,
          label: action.label,
        }))}
        onAccessibilityAction={event =>
          accessibilityActions
            .find(action => action.label === event.nativeEvent.actionName)
            ?.run()
        }
        disabled={onOpenMenu === undefined}
        onLongPress={onOpenMenu}
        style={styles.row}
      >
        <Pressable
          disabled={onPressAuthor === undefined}
          onPress={onPressAuthor}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Avatar
            name={authorName}
            uid={authorUid}
            photo={authorPhoto}
            size={variant === 'comment' ? 'sm' : 'md'}
          />
        </Pressable>
        <View style={styles.body}>
          <View style={styles.headerLine}>
            <Text
              onPress={onPressAuthor}
              style={[
                styles.author,
                onPressAuthor !== undefined && styles.authorLink,
              ]}
            >
              {authorName}
            </Text>
            <Text style={styles.date}>{dateText}</Text>
            {isNew && <StatusTag label={NEW_ITEM_TAG} tone="info" />}
          </View>
          {tags !== undefined && <View style={styles.tags}>{tags}</View>}
          <Text
            style={[styles.text, variant === 'testimonial' && styles.quote]}
          >
            {text}
          </Text>
        </View>
        {onOpenMenu !== undefined && (
          <View
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            <IconButton
              icon="ellipsis-horizontal"
              label={ITEM_OPTIONS_LABEL}
              onPress={onOpenMenu}
            />
          </View>
        )}
      </Pressable>
      {actions !== undefined && <View style={styles.actions}>{actions}</View>}
    </Animated.View>
  );
}

/** Opacidade 0 → 1 do item que entrou ao vivo; com "Reduzir movimento", sem animação. */
function useEntryOpacity(isNew: boolean): Animated.Value {
  const isReduced = useReduceMotion();
  const opacity = useRef(new Animated.Value(isNew ? 0 : 1)).current;

  useEffect(() => {
    if (isReduced) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      duration: motion.duration.normal,
      useNativeDriver: true,
    }).start();
  }, [isReduced, opacity]);

  return opacity;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    item: { backgroundColor: c.surface },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.ms,
      paddingVertical: spacing.ms,
    },
    body: { flex: 1, gap: spacing.xxs },
    headerLine: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: spacing.sm,
    },
    author: { ...typography.labelSmall, color: c.onSurface },
    authorLink: { color: c.primary },
    date: { ...typography.caption, color: c.onSurfaceVariant },
    text: { ...typography.body, color: c.onSurface },
    quote: {
      borderLeftWidth: QUOTE_BORDER_WIDTH,
      borderLeftColor: c.primary,
      paddingLeft: spacing.ms,
      marginTop: spacing.xs,
    },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    // Os botões alinham com o texto, depois do avatar.
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: spacing.sm,
      marginLeft: sizes.avatar.md + spacing.ms,
      paddingBottom: spacing.ms,
    },
  });

/** Linha da citação do depoimento (tokens `quoteBorderWidth`). */
const QUOTE_BORDER_WIDTH = 3;
