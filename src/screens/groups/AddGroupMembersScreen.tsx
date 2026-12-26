import { usePreventRemove } from '@react-navigation/native';
import React, { useLayoutEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ContactPicker } from '../../components/groups/ContactPicker';
import { type ColorTokens } from '../../components/theme';
import {
  Button,
  ConnectionBanner,
  EmptyState,
  ErrorState,
  SkeletonList,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useGroupAdminForm } from '../../hooks/useGroupAdminWrite';
import { useGroupMembers } from '../../hooks/useGroupMembers';
import { useMyGroupMembership } from '../../hooks/useMyGroupMembership';
import { useNewGroupSelection } from '../../hooks/useNewGroupSelection';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  ADD_MEMBERS_FAILED_MESSAGE,
  ADD_SELECTION_HINT,
  addSelectionHelpText,
  adminNotice,
  membersAddedMessage,
  NEW_MEMBERS_NOTICE,
  NO_CONTACTS_TO_ADD,
  remainingSlots,
  type AdminActionOutcome,
} from '../../lib/group-admin';
import { searchTerm } from '../../lib/search';
import { addGroupMembers } from '../../modules/groups/group-admin.service';
import type { RootScreenProps } from '../../navigation/types';

const NO_AUTHORS: string[] = [];
const NO_UIDS: ReadonlySet<string> = new Set();

/** Adicionar membros (screens.md §29.5, FR-GRP-002, W21): reusa o passo 1 do Novo grupo. */
export function AddGroupMembersScreen({
  navigation,
  route,
}: RootScreenProps<'AddGroupMembers'>) {
  const { groupId } = route.params;
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const isOffline = useIsOffline();
  const showSnackbar = useSnackbar();
  const { membership } = useMyGroupMembership(groupId);
  const members = useGroupMembers(groupId, membership, NO_AUTHORS);
  const slots = remainingSlots(members.activeCount ?? 0);
  const selection = useNewGroupSelection({
    excludedUids: members.activeUids ?? NO_UIDS,
    limit: slots,
  });
  const people = usePublicProfiles(selection.selected);
  const adding = useGroupAdminForm();
  const selectedCount = selection.selected.length;
  const isReady = selection.status === 'ready' && members.status === 'ready';

  usePreventRemove(adding.isRunning, () => undefined);

  const chosen = useMemo(
    // A cópia do nome só com o do perfil público, igual a `users` (BR-PRF-006).
    () =>
      selection.selected.map(selectedUid => ({
        uid: selectedUid,
        name: people.get(selectedUid)?.name,
      })),
    [selection.selected, people],
  );

  useLayoutEffect(() => {
    // Sucesso, sem efeito ou sem papel: volta a Dados do grupo (§29.5). Sem
    // conexão, 10 s ou falha: fica, com a seleção; o resultado tardio decide.
    const handleOutcome = (outcome: AdminActionOutcome, isOpen: boolean) => {
      const notice = adminNotice(outcome, {
        success: membersAddedMessage,
        failure: ADD_MEMBERS_FAILED_MESSAGE,
      });
      if (notice !== null) {
        showSnackbar(notice);
      }
      if (
        isOpen &&
        outcome.kind !== 'offline' &&
        outcome.kind !== 'timeout' &&
        outcome.kind !== 'failed'
      ) {
        navigation.goBack();
      }
    };
    const add = async () => {
      const outcome = await adding.run(
        () => addGroupMembers(uid, groupId, chosen),
        handleOutcome,
      );
      if (outcome !== null) {
        handleOutcome(outcome, true);
      }
    };
    navigation.setOptions({
      gestureEnabled: !adding.isRunning,
      headerBackVisible: !adding.isRunning,
      headerRight: addButtonFor({
        isEnabled: isReady && selectedCount > 0,
        isLoading: adding.isRunning,
        onPress: () => {
          add().catch(error => console.error(error));
        },
      }),
    });
  }, [
    navigation,
    adding,
    uid,
    groupId,
    chosen,
    isReady,
    selectedCount,
    showSnackbar,
  ]);

  const loadError =
    selection.status === 'error'
      ? { message: selection.errorMessage ?? '', retry: selection.retry }
      : members.status === 'error'
      ? { message: members.errorMessage ?? '', retry: members.retry }
      : null;

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {loadError !== null && (
        <ErrorState message={loadError.message} onRetry={loadError.retry} />
      )}
      {loadError === null && !isReady && <SkeletonList />}
      {isReady && selection.contactCount === 0 && (
        <EmptyState
          icon="people-outline"
          title={NO_CONTACTS_TO_ADD.title}
          description={NO_CONTACTS_TO_ADD.description}
          action={{
            title: 'Adicionar contato',
            icon: 'person-add-outline',
            onPress: () => navigation.navigate('AddContact'),
          }}
        />
      )}
      {isReady && selection.contactCount > 0 && (
        <View
          style={styles.screen}
          pointerEvents={adding.isRunning ? 'none' : 'auto'}
        >
          <ContactPicker
            query={selection.query}
            onChangeQuery={selection.setQuery}
            searchTerm={searchTerm(selection.query)}
            helpText={addSelectionHelpText(selectedCount, slots)}
            notice={NEW_MEMBERS_NOTICE}
            contacts={selection.filtered}
            selectedContacts={selection.selectedContacts}
            selectedUids={selection.selected}
            onToggle={selection.toggle}
          />
        </View>
      )}
    </View>
  );
}

/** "Adicionar" no cabeçalho; desabilitado com 0 escolhidos (§29.5). */
function addButtonFor({
  isEnabled,
  isLoading,
  onPress,
}: {
  isEnabled: boolean;
  isLoading: boolean;
  onPress: () => void;
}) {
  return () => (
    <Button
      title="Adicionar"
      loadingTitle="Adicionando…"
      variant="text"
      size="sm"
      isLoading={isLoading}
      disabled={!isEnabled}
      accessibilityHint={isEnabled ? undefined : ADD_SELECTION_HINT}
      onPress={onPress}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
