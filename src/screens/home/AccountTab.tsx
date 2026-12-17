import React, { useEffect } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import type { ColorTokens } from '../../components/theme';
import { AccountProfile } from '../../components/account/AccountProfile';
import { SettingsGroup, SettingsRow } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useBlockedUsers } from '../../hooks/useBlockedUsers';
import { useMyProfile } from '../../hooks/useMyProfile';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useThemedStyles } from '../../hooks/useTheme';
import { confirmDestructive } from '../../lib/confirm';
import { toUserMessage } from '../../lib/errors';
import { signOut } from '../../modules/auth/auth.service';
import type { HomeTabScreenProps } from '../../navigation/types';

// Minha conta (FR-ACS-005): cabeçalho com nome e e-mail, conta, privacidade e
// sessão. Os outros itens (editar perfil, excluir conta) aparecem quando cada
// funcionalidade for entregue (screens.md §7).
export function AccountTab({
  navigation,
  route,
}: HomeTabScreenProps<'Account'>) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const profile = useMyProfile();
  const blockedUsers = useBlockedUsers();
  const showSnackbar = useSnackbar();
  const isPasswordChanged = route.params?.passwordChanged === true;

  // Aqui, e não na tela Trocar senha, para o aviso ficar acima da tab bar.
  useEffect(() => {
    if (isPasswordChanged) {
      showSnackbar({
        message: 'Senha alterada.',
        icon: 'checkmark-circle-outline',
      });
      navigation.setParams({ passwordChanged: undefined });
    }
  }, [isPasswordChanged, showSnackbar, navigation]);

  return (
    <ScrollView style={styles.screen}>
      <AccountProfile uid={uid} profile={profile} />
      <SettingsGroup label="Conta">
        <SettingsRow
          icon="key-outline"
          title="Trocar senha"
          isNavigation
          onPress={() => navigation.navigate('ChangePassword')}
        />
      </SettingsGroup>
      <SettingsGroup label="Privacidade">
        <SettingsRow
          icon="ban-outline"
          title="Usuários bloqueados"
          value={blockedCountLabel(blockedUsers)}
          isNavigation
          onPress={() => navigation.navigate('BlockedUsers')}
        />
      </SettingsGroup>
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

/** Número de bloqueados na linha; vazio enquanto carrega, com erro ou com 0 (§21.6). */
function blockedCountLabel(
  blockedUsers: ReturnType<typeof useBlockedUsers>,
): string | undefined {
  return blockedUsers.status === 'ready' && blockedUsers.data.length > 0
    ? String(blockedUsers.data.length)
    : undefined;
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
