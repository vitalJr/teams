import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { useThemedStyles } from '../../hooks/useTheme';

type EmptyStateProps = { message: string; image?: ImageSourcePropType };

export function EmptyState({ message, image }: EmptyStateProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      {image !== undefined && <Image source={image} style={styles.image} />}
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
    },
    image: { width: 140, height: 140, marginBottom: spacing.md },
    text: {
      color: c.primary,
      fontSize: 17,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
