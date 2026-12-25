import { useHeaderHeight } from '@react-navigation/elements';
import React, { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ChatFooter } from '../../components/chat/ChatFooter';
import { ChatHeaderTitle } from '../../components/chat/ChatHeaderTitle';
import { ChatOptionsButton } from '../../components/chat/ChatOptionsButton';
import { ChatSkeleton } from '../../components/chat/ChatSkeleton';
import { FailedMessageSheet } from '../../components/chat/FailedMessageSheet';
import { ImageSendPreview } from '../../components/chat/ImageSendPreview';
import { MessageList } from '../../components/chat/MessageList';
import { sizes, spacing, type ColorTokens } from '../../components/theme';
import { ActionSheet, ConnectionBanner, ErrorState } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useAnnouncesNoticeChanges } from '../../hooks/useAnnouncesNoticeChanges';
import { useChatImages } from '../../hooks/useChatImages';
import { useChatSummary } from '../../hooks/useChatSummary';
import { useClearConversation } from '../../hooks/useClearConversation';
import { useComposerDraft } from '../../hooks/useComposerDraft';
import { useIsOffline } from '../../hooks/useConnection';
import { useGroup } from '../../hooks/useGroup';
import { useGroupChatMenu } from '../../hooks/useGroupChatMenu';
import { useGroupChatMessages } from '../../hooks/useGroupChatMessages';
import { useGroupMembers } from '../../hooks/useGroupMembers';
import { useImageSend } from '../../hooks/useImageSend';
import { useLeftGroupNameSync } from '../../hooks/useLeftGroupNameSync';
import { useMarkChatAsRead } from '../../hooks/useMarkChatAsRead';
import { useMemberIdentities } from '../../hooks/useMemberIdentities';
import { useMessageMenu } from '../../hooks/useMessageMenu';
import {
  useFailedMessageMenu,
  useSendGroupImage,
  useSendGroupMessage,
} from '../../hooks/useOutbox';
import { useReturnedText } from '../../hooks/useReturnedText';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  groupChatAccess,
  groupHeaderAccessibilityLabel,
  groupHistoryStartLabel,
  groupPeopleUids,
  LEFT_GROUP_MESSAGE,
  membersSubtitle,
} from '../../lib/group-chat';
import { MESSAGE_MAX_LENGTH } from '../../modules/chat/chat.schema';
import type { RootScreenProps } from '../../navigation/types';

/** Chat do grupo (screens.md §25.2 a §25.5): ver e conversar; criar e administrar ficam para depois. */
export function GroupChatScreen({
  navigation,
  route,
}: RootScreenProps<'GroupChat'>) {
  const { groupId, name: openedWith } = route.params;
  const styles = useThemedStyles(createStyles);
  const user = useCurrentUser();
  const headerHeight = useHeaderHeight();
  const isOffline = useIsOffline();
  const chat = useGroupChatMessages(groupId);
  const { live, membership, messages } = chat;
  const group = useGroup(groupId);
  const groupInfo = group.status === 'ready' ? group.data : null;
  const summary = useChatSummary(groupId);
  const summaryData = summary.status === 'ready' ? summary.data : undefined;
  const name = groupInfo?.name ?? summaryData?.name ?? openedWith;

  const peopleUids = useMemo(() => groupPeopleUids(messages), [messages]);
  const members = useGroupMembers(groupId, membership, peopleUids);
  const authorOf = useMemberIdentities(peopleUids, members.members);
  const isActive = membership?.status === 'active';
  // Quem saiu só lê parte dos membros: a contagem ficaria errada (Q-DM-8 = B).
  const subtitle =
    isActive && members.activeCount !== undefined
      ? membersSubtitle(members.activeCount)
      : undefined;
  useLeftGroupNameSync(
    groupId,
    membership?.status === 'left',
    groupInfo?.name,
    summaryData === null || summaryData === undefined
      ? undefined
      : summaryData.name ?? '',
  );

  const access = groupChatAccess(membership);
  const isReadOnly = access === 'readOnly';
  const draft = useComposerDraft();
  const send = useSendGroupMessage(groupId);
  const imageSend = useImageSend(useSendGroupImage(groupId), {
    take: draft.take,
    restore: draft.restore,
  });
  const failedMenu = useFailedMessageMenu();
  const pressImage = useChatImages(groupId);
  useReturnedText(groupId, access, draft.restore);
  // Removido com o chat aberto: o texto digitado se perde com o composer (§25.4).
  const takeDraft = draft.take;
  useEffect(() => {
    if (isReadOnly) {
      takeDraft();
    }
  }, [isReadOnly, takeDraft]);
  const announcesNotice = useAnnouncesNoticeChanges(membership?.status);

  const { confirmClear } = useClearConversation();
  const clearConversation = useCallback(() => {
    const { routes, index } = navigation.getState();
    confirmClear(groupId, {
      isAboveTabBar: routes[index - 1]?.name === 'Home',
      onStarted: () => navigation.goBack(),
    });
  }, [navigation, confirmClear, groupId]);
  const optionsMenu = useGroupChatMenu(
    name,
    summaryData === null || summaryData === undefined
      ? undefined
      : clearConversation,
  );
  const messageMenu = useMessageMenu(
    groupId,
    summaryData === undefined ? undefined : summaryData?.lastMessageId ?? null,
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: name,
      headerTitle: headerTitleFor({
        name,
        uid: groupId,
        subtitle,
        accessibilityLabel: groupHeaderAccessibilityLabel(name, subtitle),
      }),
      headerRight: optionsButtonFor(optionsMenu.open),
    });
  }, [navigation, name, groupId, subtitle, optionsMenu.open]);

  const isLoading = live.status === 'loading' || members.status === 'loading';
  const loadError =
    live.status === 'error'
      ? { message: live.message, retry: live.retry }
      : members.status === 'error'
      ? { message: members.errorMessage ?? '', retry: members.retry }
      : null;
  // Sem conexão ao abrir: as minhas "enviando" já aparecem (como no 1:1).
  const isPendingOnly = isLoading && loadError === null && messages.length > 0;
  const showsList = (!isLoading && loadError === null) || isPendingOnly;
  useMarkChatAsRead(groupId, live.status === 'ready');

  const startLabel =
    membership === undefined ||
    membership.status === 'none' ||
    chat.window === undefined
      ? undefined
      : groupHistoryStartLabel({
          isLeftWindowFull: chat.isLeftWindowFull,
          joinedAt: membership.joinedAt,
          queryStart: chat.window.start,
          groupCreatedAt: groupInfo?.createdAt,
        });

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ConnectionBanner isVisible={isOffline} />
      <View style={styles.messages}>
        {isLoading && !isPendingOnly && loadError === null && (
          <ChatSkeleton withAvatars />
        )}
        {loadError !== null && (
          <ErrorState message={loadError.message} onRetry={loadError.retry} />
        )}
        {showsList && (
          <MessageList
            chatId={groupId}
            messages={messages}
            newestMessage={chat.newest}
            canDelete={messageMenu.canDelete}
            myUid={user.uid}
            partnerName={name}
            group={{ authorOf, startLabel: startLabel ?? '' }}
            historyEdge={isPendingOnly ? 'loading' : chat.edge}
            onLoadOlder={chat.loadOlder}
            onPressFailed={failedMenu.open}
            onPressImage={pressImage}
            onLongPressMessage={messageMenu.open}
            onMessageMenuAction={messageMenu.run}
          />
        )}
      </View>

      {/* Sem saber se sou membro ativo, nem campo nem aviso (§25.5). */}
      {access === 'unknown' ? (
        <View style={styles.footerPlaceholder} />
      ) : (
        <ChatFooter
          isReadOnly={isReadOnly}
          readOnlyNotice={{
            icon: 'exit-outline',
            message: LEFT_GROUP_MESSAGE,
            announcesChanges: announcesNotice,
          }}
          sendError={send.error}
          composer={{
            text: draft.text,
            onChangeText: draft.onChangeText,
            onSend: () => draft.submit(send.send),
            maxLength: MESSAGE_MAX_LENGTH,
            onAttach: imageSend.openSheet,
          }}
        />
      )}
      <ActionSheet {...imageSend.sheet} />
      {imageSend.preview !== null && (
        <ImageSendPreview
          uri={imageSend.preview.image.uri}
          caption={imageSend.preview.caption}
          onChangeCaption={imageSend.setCaption}
          maxLength={MESSAGE_MAX_LENGTH}
          isSending={imageSend.isSending}
          onCancel={imageSend.cancel}
          onSend={imageSend.send}
        />
      )}
      <ActionSheet {...optionsMenu.sheet} />
      <ActionSheet {...messageMenu.sheet} />
      <FailedMessageSheet
        isVisible={failedMenu.selected !== null}
        canRetry={failedMenu.selected?.canRetry ?? false}
        canDelete={failedMenu.selected?.canDelete ?? false}
        onRetry={failedMenu.retry}
        onDelete={failedMenu.discard}
        onClose={failedMenu.close}
      />
    </KeyboardAvoidingView>
  );
}

/** Título do grupo, não tocável no STEP-GRP-03 (Dados do grupo chega no GRP-04). */
function headerTitleFor(props: React.ComponentProps<typeof ChatHeaderTitle>) {
  return () => <ChatHeaderTitle {...props} />;
}

/** "Mais opções": no STEP-GRP-03, só "Apagar conversa" (§25.2). */
function optionsButtonFor(onPress: () => void) {
  return () => <ChatOptionsButton onPress={onPress} />;
}

const COMPOSER_PLACEHOLDER_HEIGHT = sizes.touchTarget + 2 * spacing.sm;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    messages: { flex: 1 },
    footerPlaceholder: {
      minHeight: COMPOSER_PLACEHOLDER_HEIGHT,
      backgroundColor: c.surface,
    },
  });
