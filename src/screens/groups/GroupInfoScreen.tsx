import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MemberRow } from '../../components/groups/MemberRow';
import {
  iconSize,
  spacing,
  typography,
  type ColorTokens,
} from '../../components/theme';
import {
  ConnectionBanner,
  ErrorState,
  ProfileHeader,
  SettingsGroup,
  SettingsRow,
  SkeletonList,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useGroupInfo } from '../../hooks/useGroupInfo';
import { useLeaveGroup } from '../../hooks/useLeaveGroup';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { LEFT_GROUP_MESSAGE } from '../../lib/group-chat';
import { LEAVE_GROUP_LABEL } from '../../lib/group-info';
import type { RootScreenProps } from '../../navigation/types';

/** Dados do grupo (screens.md §26.5): ver membros e sair; administrar fica para o STEP-GRP-05. */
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

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      <ScrollView contentContainerStyle={styles.content}>
        <ProfileHeader
          name={info.name}
          uid={groupId}
          subtitle={info.subtitle}
          avatarSize="lg"
        />
        {info.view === 'loading' && <SkeletonList />}
        {info.view === 'error' && info.loadError !== null && (
          <ErrorState
            message={info.loadError.message}
            onRetry={info.loadError.retry}
          />
        )}
        {info.view === 'notMember' && <NotMemberLine />}
        {info.view === 'active' && (
          <>
            <SettingsGroup label={`Membros (${info.rows.length})`}>
              {info.rows.map((row, rowIndex) => (
                <MemberRow
                  key={row.id}
                  uid={row.id}
                  name={row.name}
                  avatarName={row.isMe ? info.myAvatarName : row.name}
                  photo={info.photoOf(row.id)}
                  isAdmin={row.isAdmin}
                  hasDivider={rowIndex < info.rows.length - 1}
                  onPress={
                    !row.isMe && info.isContact(row.id)
                      ? () =>
                          navigation.navigate('ContactProfile', {
                            contactId: row.id,
                            name: row.name,
                          })
                      : undefined
                  }
                />
              ))}
            </SettingsGroup>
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
