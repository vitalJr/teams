import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { NO_ONE_TO_MENTION, type MentionCandidate } from '../../lib/mentions';
import {
  elevation,
  iconSize,
  maxFontScale,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import { Avatar } from '../ui';

const ROW_MIN_HEIGHT = 56;
/** 4 linhas e meia: mostra que a lista rola (design fase 6, tokens). */
const MAX_HEIGHT = ROW_MIN_HEIGHT * 4.5;
/** Com pouco espaço (teclado + fonte grande), no máximo 40% da área livre. */
const MAX_SHARE_OF_FREE_AREA = 0.4;

type MentionSuggestionsProps = {
  suggestions: readonly MentionCandidate[];
  onChoose: (candidate: MentionCandidate) => void;
};

/**
 * Lista de sugestões ao digitar "@" num grupo (STEP-MEN-01, FR-MEN-001):
 * foto e nome de quem posso mencionar, ou "Ninguém para mencionar". Fica
 * entre as mensagens e o composer; o teclado continua aberto.
 */
export function MentionSuggestions({
  suggestions,
  onChoose,
}: MentionSuggestionsProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, isDark } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();
  const maxHeight = Math.min(
    MAX_HEIGHT,
    (windowHeight - keyboardHeight) * MAX_SHARE_OF_FREE_AREA,
  );

  return (
    <View style={[styles.container, !isDark && styles.raised, { maxHeight }]}>
      {suggestions.length === 0 ? (
        <View style={styles.empty} accessible accessibilityRole="text">
          <Ionicons
            name="at-outline"
            size={iconSize.md}
            color={colors.onSurfaceVariant}
          />
          <Text style={styles.emptyText} maxFontSizeMultiplier={maxFontScale.default}>
            {NO_ONE_TO_MENTION}
          </Text>
        </View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="always">
          {suggestions.map((candidate, index) => (
            <Pressable
              key={candidate.uid}
              accessibilityRole="button"
              accessibilityLabel={`Mencionar ${candidate.name}`}
              onPress={() => onChoose(candidate)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Avatar
                name={candidate.name}
                uid={candidate.uid}
                photo={candidate.photo}
                size="sm"
              />
              <View style={[styles.nameBox, index > 0 && styles.divider]}>
                <Text
                  style={styles.name}
                  numberOfLines={1}
                  maxFontSizeMultiplier={maxFontScale.default}
                >
                  {candidate.name}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      backgroundColor: c.surfaceRaised,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
    },
    // Sombra para cima só no claro (elevation.level1 invertida).
    raised: {
      ...elevation.level1,
      shadowOffset: { width: 0, height: -1 },
    },
    row: {
      minHeight: ROW_MIN_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      paddingHorizontal: spacing.md,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    nameBox: {
      flex: 1,
      alignSelf: 'stretch',
      justifyContent: 'center',
    },
    divider: { borderTopWidth: 1, borderTopColor: c.outlineVariant },
    name: { ...typography.body, color: c.onSurface },
    empty: {
      minHeight: ROW_MIN_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      paddingHorizontal: spacing.md,
    },
    emptyText: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
