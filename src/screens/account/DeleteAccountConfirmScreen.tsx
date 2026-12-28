import { usePreventRemove } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { DeletionPasswordFields } from '../../components/account/DeletionPasswordFields';
import { typography, type ColorTokens } from '../../components/theme';
import { Button, FormScreen } from '../../components/ui';
import { useDeletionPasswordForm } from '../../hooks/useDeletionPasswordForm';
import { useThemedStyles } from '../../hooks/useTheme';
import { DELETION_FAILED_MESSAGE } from '../../lib/account-deletion';
import { deleteMyAccount } from '../../modules/account/account-deletion.service';
import type { RootScreenProps } from '../../navigation/types';

const keepScreen = () => undefined;

/** Excluir conta, passo 2: senha e exclusão (FR-DEL-001, screens.md §16.2). */
export function DeleteAccountConfirmScreen({
  navigation,
  route,
}: RootScreenProps<'DeleteAccountConfirm'>) {
  const styles = useThemedStyles(createStyles);
  const form = useDeletionPasswordForm(
    deleteMyAccount,
    route.params?.failed === true ? DELETION_FAILED_MESSAGE : null,
  );

  // Voltar e o gesto de voltar ficam bloqueados, sem diálogo, durante a exclusão.
  usePreventRemove(form.isRunning, keepScreen);

  return (
    <FormScreen>
      <Text style={styles.intro}>
        Digite sua senha para excluir sua conta definitivamente.
      </Text>
      <DeletionPasswordFields
        form={form}
        submitTitle="Excluir minha conta definitivamente"
        loadingTitle="Excluindo conta…"
      />
      <Button
        title="Cancelar"
        variant="text"
        disabled={form.isRunning}
        onPress={() => navigation.popTo('Home', { screen: 'Account' })}
      />
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    intro: { ...typography.body, color: c.onSurface },
  });
