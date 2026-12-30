import React, { useEffect } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import type { ColorTokens } from '../../components/theme';
import { AccountProfile } from '../../components/account/AccountProfile';
import {
  SettingsGroup,
  SettingsRow,
  SettingsSwitchRow,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useBlockedUsers } from '../../hooks/useBlockedUsers';
import { useMyProfile } from '../../hooks/useMyProfile';
import { usePrivacySwitches } from '../../hooks/usePrivacySwitches';
import { useVisitSharingSwitch } from '../../hooks/useVisitSharingSwitch';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useThemedStyles } from '../../hooks/useTheme';
import { showAlert } from '../../lib/blocking-overlays';
import {
  DELETE_ACCOUNT_HINT,
  DELETE_ACCOUNT_TITLE,
} from '../../lib/account-deletion';
import { confirmDestructive } from '../../lib/confirm';
import { toUserMessage } from '../../lib/errors';
import { privacyFooterWithVisits, SHARE_VISITS_TITLE } from '../../lib/visits';
import { signOut } from '../../modules/auth/auth.service';
import type {
  HomeTabParamList,
  HomeTabScreenProps,
} from '../../navigation/types';

// Minha conta (FR-ACS-005): cabeçalho com nome e e-mail, conta, privacidade,
// sessão e, sozinho no fim, "Excluir conta" (S-DEL-7, screens.md §16.2).
export function AccountTab({
  navigation,
  route,
}: HomeTabScreenProps<'Account'>) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const profile = useMyProfile();
  // A minha foto vem do meu perfil público, não de `users`.
  const myPhoto = usePublicProfiles([uid]).get(uid)?.photo;
  const blockedUsers = useBlockedUsers();
  const privacy = usePrivacySwitches();
  const visitSharing = useVisitSharingSwitch();
  const hasPrivacyError =
    privacy.status === 'error' || visitSharing.status === 'error';
  const showSnackbar = useSnackbar();
  const successMessage = returnedSuccessMessage(route.params);
  const openEditProfile = () => navigation.navigate('EditProfile');
  const retryPrivacy = () => {
    if (privacy.status === 'error') {
      privacy.retry();
    }
    if (visitSharing.status === 'error') {
      visitSharing.retry();
    }
  };

  // Aqui, e não nas telas de pilha, para o aviso ficar acima da tab bar.
  useEffect(() => {
    if (successMessage !== null) {
      showSnackbar({
        message: successMessage,
        icon: 'checkmark-circle-outline',
      });
      navigation.setParams({
        passwordChanged: undefined,
        profileUpdated: undefined,
      });
    }
  }, [successMessage, showSnackbar, navigation]);

  return (
    <ScrollView style={styles.screen}>
      <AccountProfile
        uid={uid}
        profile={profile}
        photo={myPhoto}
        onEditProfile={openEditProfile}
      />
      <SettingsGroup label="Conta">
        <SettingsRow
          icon="create-outline"
          title="Editar perfil"
          isNavigation
          hasDivider
          onPress={openEditProfile}
        />
        <SettingsRow
          icon="key-outline"
          title="Trocar senha"
          isNavigation
          onPress={() => navigation.navigate('ChangePassword')}
        />
      </SettingsGroup>
      <SettingsGroup
        label="Privacidade"
        footer={
          hasPrivacyError
            ? 'Não foi possível carregar suas preferências.'
            : privacyFooterWithVisits(
                'Se você desligar, também não verá essas informações dos seus contatos.',
              )
        }
        footerAction={
          hasPrivacyError
            ? { title: 'Tentar de novo', onPress: retryPrivacy }
            : undefined
        }
      >
        <SettingsSwitchRow
          icon="eye-outline"
          title="Online e visto por último"
          accessibilityLabel="Mostrar online e visto por último"
          value={privacy.presence.value}
          onValueChange={privacy.presence.onValueChange}
          disabled={privacy.presence.isDisabled}
          hasDivider
        />
        <SettingsSwitchRow
          icon="checkmark-done-outline"
          title="Confirmações de leitura"
          accessibilityLabel="Confirmações de leitura"
          value={privacy.readReceipts.value}
          onValueChange={privacy.readReceipts.onValueChange}
          disabled={privacy.readReceipts.isDisabled}
          hasDivider
        />
        <SettingsSwitchRow
          icon="people-outline"
          title={SHARE_VISITS_TITLE}
          accessibilityLabel={SHARE_VISITS_TITLE}
          value={visitSharing.value}
          onValueChange={visitSharing.onValueChange}
          disabled={visitSharing.isDisabled}
          hasDivider
        />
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
      <SettingsGroup>
        <SettingsRow
          icon="trash-outline"
          title={DELETE_ACCOUNT_TITLE}
          accessibilityHint={DELETE_ACCOUNT_HINT}
          isDestructive
          onPress={() => navigation.navigate('DeleteAccount')}
        />
      </SettingsGroup>
    </ScrollView>
  );
}

/** Snackbar de quem voltou com sucesso de uma tela da conta, ou `null`. */
function returnedSuccessMessage(
  params: HomeTabParamList['Account'],
): string | null {
  if (params?.profileUpdated === true) {
    return 'Perfil atualizado.';
  }
  return params?.passwordChanged === true ? 'Senha alterada.' : null;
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
    showAlert('Não foi possível sair', toUserMessage(error)),
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
