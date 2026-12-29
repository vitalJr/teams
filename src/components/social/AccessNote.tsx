import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ProfileNote } from '../contacts/ProfileNote';
import { spacing } from '../theme';

/**
 * Aviso de perda de acesso numa tela social filha (FR-SOC-002): "Vocês não
 * são mais contatos." ou "Esta conta foi excluída.", anunciado ao aparecer.
 */
export function AccessNote({
  icon,
  message,
}: {
  icon: 'person-outline' | 'person-remove-outline';
  message: string;
}) {
  return (
    <View style={styles.note} accessibilityLiveRegion="polite">
      <ProfileNote icon={icon} message={message} />
    </View>
  );
}

const styles = StyleSheet.create({
  note: { padding: spacing.md },
});
