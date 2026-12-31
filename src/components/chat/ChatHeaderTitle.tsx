import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { withMutedSuffix } from '../../lib/mute';
import {
  iconSize,
  maxFontScale,
  motion,
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import { typingSpokenText } from '../../lib/typing';
import { OPEN_PROFILE_HINT } from '../contacts/ContactActionsSheet';
import { Avatar } from '../ui';

type ChatHeaderTitleProps = {
  name: string;
  uid: string;
  /** Só numa conversa aberta (BR-PRF-005: somente leitura fica nas iniciais). */
  photo?: string;
  /** Abre o Perfil do contato (screens.md §12.1). Sem ele, o título não é tocável. */
  onPress?: () => void;
  /** "online" / "visto por último …" (screens.md §23.1). Sem ele, só o nome. */
  subtitle?: string;
  /** Rótulo lido no lugar de "{nome}, {subtítulo}" (grupo: "{nome}, grupo, {n} membros"). */
  accessibilityLabel?: string;
  /** Dica do toque (padrão: abre o perfil; grupo: "Abre os dados do grupo."). */
  accessibilityHint?: string;
  /** "digitando…" (screens.md §28): no lugar do subtítulo, em `primary`, sem transição. */
  typingText?: string;
  /**
   * Conta excluída (§16.1): avatar genérico, sem subtítulo, sem "digitando…"
   * e sem toque; o rótulo é só o nome.
   */
  isDeleted?: boolean;
  /** Silenciada (FR-MUT-001): sino depois do nome e ", silenciada" no rótulo. */
  isMuted?: boolean;
};

/** Título do chat: avatar + nome em 1 linha e, se houver, o subtítulo (o texto completo vai no rótulo acessível). */
export function ChatHeaderTitle(props: ChatHeaderTitleProps) {
  const { isDeleted = false } = props;
  return isDeleted ? (
    <HeaderTitleContent
      name={props.name}
      uid={props.uid}
      isDeleted
      isMuted={props.isMuted}
    />
  ) : (
    <HeaderTitleContent {...props} />
  );
}

function HeaderTitleContent({
  name,
  uid,
  photo,
  onPress,
  subtitle,
  accessibilityLabel,
  accessibilityHint = OPEN_PROFILE_HINT,
  typingText,
  isDeleted = false,
  isMuted = false,
}: ChatHeaderTitleProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const isTyping = typingText !== undefined;
  const hasSubtitle = subtitle !== undefined || isTyping;
  // O cabeçalho nativo tem altura fixa: duas linhas só cabem até 1,15× (D37).
  const fontScaleLimit = hasSubtitle ? maxFontScale.header : undefined;
  const spokenSubtitle = isTyping ? typingSpokenText(typingText) : subtitle;
  const label = withMutedSuffix(
    accessibilityLabel ??
      (spokenSubtitle === undefined ? name : `${name}, ${spokenSubtitle}`),
    isMuted,
  );
  const content = (
    <>
      <Avatar
        name={name}
        uid={uid}
        size="sm"
        photo={photo}
        isDeleted={isDeleted}
      />
      <View style={styles.texts}>
        <View style={styles.nameLine}>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={fontScaleLimit}
            style={styles.name}
          >
            {name}
          </Text>
          {isMuted && (
            <Ionicons
              testID="muted-mark"
              accessible={false}
              name="notifications-off"
              size={iconSize.sm}
              color={colors.onSurfaceVariant}
            />
          )}
        </View>
        {isTyping ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={maxFontScale.header}
            style={styles.typing}
          >
            {typingText}
          </Text>
        ) : (
          subtitle !== undefined && <HeaderSubtitle text={subtitle} />
        )}
      </View>
    </>
  );

  if (onPress === undefined) {
    return (
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={label}
        style={styles.container}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        styles.pressable,
        pressed && styles.pressed,
      ]}
    >
      {content}
    </Pressable>
  );
}

/** Subtítulo que troca de texto com um fade curto (sem animação com "Reduzir movimento"). */
function HeaderSubtitle({ text }: { text: string }) {
  const styles = useThemedStyles(createStyles);
  const isReducedMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  const previousText = useRef(text);

  useEffect(() => {
    if (previousText.current === text) {
      return;
    }
    previousText.current = text;
    if (isReducedMotion) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0);
    Animated.timing(opacity, {
      toValue: 1,
      duration: motion.duration.fast,
      useNativeDriver: true,
    }).start();
  }, [text, isReducedMotion, opacity]);

  return (
    <Animated.Text
      numberOfLines={1}
      maxFontSizeMultiplier={maxFontScale.header}
      style={[styles.subtitle, { opacity }]}
    >
      {text}
    </Animated.Text>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      flexShrink: 1,
    },
    pressable: { minHeight: sizes.touchTarget },
    pressed: { opacity: stateOpacity.pressed },
    texts: { flexShrink: 1 },
    // O nome corta com "…" antes de o sino sair da linha.
    nameLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    name: { ...typography.title, color: c.onSurface, flexShrink: 1 },
    subtitle: { ...typography.caption, color: c.onSurfaceVariant },
    typing: { ...typography.caption, color: c.primary },
  });
