import React from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import type { ColorTokens } from '../../components/theme';
import { SettingsGroup, SettingsRow } from '../../components/ui';
import { useThemedStyles } from '../../hooks/useTheme';
import { confirmDestructive } from '../../lib/confirm';
import { toUserMessage } from '../../lib/errors';
import { signOut } from '../../modules/auth/auth.service';

// Fase 1: só a sessão. Os outros itens (perfil, senha, bloqueados, excluir conta)
// aparecem quando cada funcionalidade for entregue (screens.md §7).
export function AccountTab() {
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView style={styles.screen}>
      <SettingsGroup label="Sessão">
        <SettingsRow
          icon="log-out-outline"
          title="Sair"
          isDestructive
          onPress={confirmSignOut}
        />
      </SettingsGroup>
    </ScrollView>
  );
}

/** FR-ACS-004 / BR-DSG-004: sair pede confirmação. */
function confirmSignOut() {
  confirmDestructive({
    title: 'Sair da conta?',
    message: 'Você precisará entrar de novo com seu e-mail e senha.',
    confirmLabel: 'Sair',
    onConfirm: handleSignOut,
  });
}

// Após sair, o RootNavigator volta para o login sozinho.
function handleSignOut() {
  signOut().catch(error =>
    Alert.alert('Não foi possível sair', toUserMessage(error)),
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
