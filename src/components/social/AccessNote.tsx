import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { ProfileNote } from '../contacts/ProfileNote';
import { spacing } from '../theme';

/**
 * Aviso de perda de acesso numa tela social filha (FR-SOC-002): "Vocês não
 * são mais contatos." ou "Esta conta foi excluída.". `isAnnounced`: a perda
 * aconteceu com a tela aberta; anuncia uma vez nos dois sistemas (a região
 * viva do Android não lê um `View` recém-montado). Abrir a tela já nesse
 * estado não anuncia (design social §4, §10).
 */
export function AccessNote({
  icon,
  message,
  isAnnounced = false,
}: {
  icon: 'person-outline' | 'person-remove-outline';
  message: string;
  isAnnounced?: boolean;
}) {
  useEffect(() => {
    if (isAnnounced) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [isAnnounced, message]);

  return (
    <View style={styles.note}>
      <ProfileNote icon={icon} message={message} />
    </View>
  );
}

const styles = StyleSheet.create({
  note: { padding: spacing.md },
});
