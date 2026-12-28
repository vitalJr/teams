import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GroupMembersSection } from '../../components/groups/GroupMembersSection';
import {
  iconSize,
  spacing,
  typography,
  type ColorTokens,
} from '../../components/theme';
import {
  ActionSheet,
  ConnectionBanner,
  ErrorState,
  ProfileHeader,
  SettingsGroup,
  SettingsRow,
  SkeletonList,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useGroupInfo } from '../../hooks/useGroupInfo';
import {
  useGroupMemberActions,
  type MemberTarget,
} from '../../hooks/useGroupMemberActions';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useLeaveGroup } from '../../hooks/useLeaveGroup';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { LEFT_GROUP_MESSAGE } from '../../lib/group-chat';
import {
  MAX_GROUP_MEMBERS,
  MEMBER_OPTIONS_HINT,
} from '../../lib/group-admin';
import { LEAVE_GROUP_LABEL, type MemberRow } from '../../lib/group-info';
import { GROUP_LIMIT_MESSAGE } from '../../lib/new-group';
import type { RootScreenProps } from '../../navigation/types';

/** Dados do grupo (screens.md §26.5, §29): membros, sair e, para administradores, administrar. */
export function GroupInfoScreen({
  navigation,
  route,
}: RootScreenProps<'GroupInfo'>) {
  const { groupId, name: openedName } = route.params;
  const styles = useThemedStyles(createStyles);
  const isOffline = useIsOffline();
  const info = useGroupInfo(groupId, openedName);
  // Saiu: volta ao chat, que fica somente leitura (§26.6).
  const closeAfterLeaving = useCallback(
    () => navigation.goBack(),
    [navigation],
  );
  const { confirmLeave } = useLeaveGroup({
    groupId,
    groupName: info.name,
    members: info.entries,
    nameOf: info.nameOf,
    onLeft: closeAfterLeaving,
  });
  const showSnackbar = useSnackbar();
  const openProfile = useCallback(
    (member: MemberTarget) =>
      navigation.navigate('ContactProfile', {
        contactId: member.id,
        name: member.name,
      }),
    [navigation],
  );
  const memberActions = useGroupMemberActions({
    groupId,
    isViewerAdmin: info.isAdmin,
    isContact: info.isContact,
    onOpenProfile: openProfile,
  });
  const targetOf = (row: MemberRow): MemberTarget => ({
    id: row.id,
    name: row.name,
    role: row.isAdmin ? 'admin' : 'member',
  });
  // Administrador: toda linha de outro membro abre a folha (§29.1).
  const pressHandlerOf = (row: MemberRow) => {
    if (row.isMe) {
      return undefined;
    }
    if (info.isAdmin) {
      return () => memberActions.openSheet(targetOf(row));
    }
    return info.isContact(row.id)
      ? () => openProfile(targetOf(row))
      : undefined;
  };
  const accessibilityActionsOf = (row: MemberRow) =>
    row.isMe || !info.isAdmin
      ? []
      : memberActions.itemsFor(targetOf(row)).map(item => ({
          label: item.label,
          onActivate: item.onPress,
        }));
  // Grupo cheio: a tela não abre (§29.5).
  const openAdd = () => {
    if (info.rows.length >= MAX_GROUP_MEMBERS) {
      showSnackbar({
        message: GROUP_LIMIT_MESSAGE,
        icon: 'alert-circle-outline',
      });
      return;
    }
    navigation.navigate('AddGroupMembers', { groupId });
  };
  const sheetMember = memberActions.sheetMember;

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      <ScrollView contentContainerStyle={styles.content}>
        <ProfileHeader
          name={info.name}
          uid={groupId}
          subtitle={info.subtitle}
          avatarSize="lg"
          onRename={
            info.isAdmin
              ? () =>
                  navigation.navigate('RenameGroup', {
                    groupId,
                    name: info.name,
                  })
              : undefined
          }
        />
        {info.view === 'loading' && <SkeletonList />}
        {info.view === 'error' && info.loadError !== null && (
          <ErrorState
            isScrollable={false}
            message={info.loadError.message}
            onRetry={info.loadError.retry}
          />
        )}
        {info.view === 'notMember' && <NotMemberLine />}
        {info.view === 'active' && (
          <>
            <GroupMembersSection
              rows={info.rows}
              photoOf={info.photoOf}
              myAvatarName={info.myAvatarName}
              onAdd={info.isAdmin ? openAdd : undefined}
              pressHandlerOf={pressHandlerOf}
              hintOf={() => (info.isAdmin ? MEMBER_OPTIONS_HINT : undefined)}
              accessibilityActionsOf={accessibilityActionsOf}
            />
            <SettingsGroup>
              <SettingsRow
                icon="exit-outline"
                title={LEAVE_GROUP_LABEL}
                isDestructive
                hasDivider={false}
                onPress={confirmLeave}
              />
            </SettingsGroup>
          </>
        )}
      </ScrollView>
      <ActionSheet
        isVisible={sheetMember !== null}
        title={sheetMember?.name}
        items={sheetMember === null ? [] : memberActions.itemsFor(sheetMember)}
        onClose={memberActions.closeSheet}
      />
    </View>
  );
}

/** Quem saiu ou foi removido: só o aviso, sem lista (Q-DM-10 = A, P-GRP-D5 = A). */
function NotMemberLine() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View accessible style={styles.notMember}>
      <Ionicons
        name="exit-outline"
        size={iconSize.md}
        color={colors.onSurfaceVariant}
      />
      <Text style={styles.notMemberText}>{LEFT_GROUP_MESSAGE}</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    content: { flexGrow: 1, paddingBottom: spacing.xl },
    notMember: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.lg,
    },
    notMemberText: { ...typography.body, color: c.onSurfaceVariant },
  });
