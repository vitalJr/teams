import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { colors, spacing } from '../theme';

type EmptyStateProps = { message: string; image?: ImageSourcePropType };

export function EmptyState({ message, image }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {image !== undefined && <Image source={image} style={styles.image} />}
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  image: { width: 140, height: 140, marginBottom: spacing.md },
  text: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
});
