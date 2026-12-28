import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DeletionHero } from '../../components/account/DeletionHero';
import { DeletionPasswordFields } from '../../components/account/DeletionPasswordFields';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import { FormScreen } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useDeletionPasswordForm } from '../../hooks/useDeletionPasswordForm';
import { useThemedStyles } from '../../hooks/useTheme';
import { completeAccountDeletion } from '../../modules/account/account-deletion.service';

/**
 * Exclusão incompleta (BR-DEL-005): os dados já foram apagados e falta o
 * login. Tela raiz, só com "Concluir exclusão".
 */
export function DeletionIncompleteScreen() {
  const styles = useThemedStyles(createStyles);
  const { email } = useCurrentUser();
  const form = useDeletionPasswordForm(completeAccountDeletion);

  return (
    <FormScreen>
      <DeletionHero title="A exclusão da sua conta não foi concluída." />
      <View>
        <Text style={styles.text}>Digite sua senha para concluir.</Text>
        {email !== null && <Text style={styles.text}>Conta: {email}</Text>}
      </View>
      <DeletionPasswordFields
        form={form}
        submitTitle="Concluir exclusão"
        loadingTitle="Concluindo exclusão…"
      />
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    text: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
      marginBottom: spacing.xxs,
    },
  });
