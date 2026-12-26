import React, { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { firstName } from '../../lib/group-chat';
import { radius, spacing, typography, type ColorTokens } from '../theme';
import { Avatar, IconButton } from '../ui';

export type ChipPerson = { uid: string; name: string; photo?: string };

type SelectedChipsProps = {
  people: readonly ChipPerson[];
  onRemove: (uid: string) => void;
};

/** Faixa dos escolhidos (components.md §20): o mais novo no fim, e a faixa rola até ele. */
export function SelectedChips({ people, onRemove }: SelectedChipsProps) {
  const styles = useThemedStyles(createStyles);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const previousCount = useRef(people.length);

  // Só quando entra um chip: tirar um não deve mexer na posição.
  const scrollToNewest = () => {
    if (people.length > previousCount.current) {
      scrollRef.current?.scrollToEnd({ animated: true });
    }
    previousCount.current = people.length;
  };

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onContentSizeChange={scrollToNewest}
      style={styles.strip}
      contentContainerStyle={styles.content}
    >
      {people.map(person => (
        <View key={person.uid} style={styles.chip}>
          <Avatar
            name={person.name}
            uid={person.uid}
            photo={person.photo}
            size="xs"
          />
          <Text numberOfLines={1} style={styles.name}>
            {firstName(person.name)}
          </Text>
          <IconButton
            icon="close"
            label={`Remover ${person.name}`}
            size="sm"
            onPress={() => onRemove(person.uid)}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const CHIP_HEIGHT = 36;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    strip: { flexGrow: 0, backgroundColor: c.surface },
    content: {
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      height: CHIP_HEIGHT,
      paddingLeft: spacing.xs,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
    },
    name: { ...typography.bodySmall, color: c.onSurface, maxWidth: 120 },
  });
