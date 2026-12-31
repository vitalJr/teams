import { useHeaderHeight } from '@react-navigation/elements';
import React, { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ChatFooter } from '../../components/chat/ChatFooter';
import { ChatHeaderTitle } from '../../components/chat/ChatHeaderTitle';
import { ChatOptionsButton } from '../../components/chat/ChatOptionsButton';
import { ChatSkeleton } from '../../components/chat/ChatSkeleton';
import { FailedMessageSheet } from '../../components/chat/FailedMessageSheet';
import { ImageSendPreview } from '../../components/chat/ImageSendPreview';
import { MentionSuggestions } from '../../components/chat/MentionSuggestions';
import { MessageList } from '../../components/chat/MessageList';
import { sizes, spacing, type ColorTokens } from '../../components/theme';
import { ActionSheet, ConnectionBanner, ErrorState } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useAnnouncesNoticeChanges } from '../../hooks/useAnnouncesNoticeChanges';
import { isInBlockedList, useBlockedUsers } from '../../hooks/useBlockedUsers';
import { useChatImages } from '../../hooks/useChatImages';
import { useChatSummary } from '../../hooks/useChatSummary';
import { useChatMute } from '../../hooks/useConversationMute';
import { useChatPin } from '../../hooks/useConversationPin';
import { useClearConversation } from '../../hooks/useClearConversation';
import { useComposerDraft } from '../../hooks/useComposerDraft';
import { useIsOffline } from '../../hooks/useConnection';
import { useGroup } from '../../hooks/useGroup';
import { useGroupChatMenu } from '../../hooks/useGroupChatMenu';
import { useGroupChatMessages } from '../../hooks/useGroupChatMessages';
import { useGroupMembers } from '../../hooks/useGroupMembers';
import { useImageSend } from '../../hooks/useImageSend';
import { useLeaveGroup } from '../../hooks/useLeaveGroup';
import { useLeftGroupNameSync } from '../../hooks/useLeftGroupNameSync';
import { useMarkChatAsRead } from '../../hooks/useMarkChatAsRead';
import { useMemberIdentities } from '../../hooks/useMemberIdentities';
import { useMentionSuggestions } from '../../hooks/useMentionSuggestions';
import { useMessageEdit } from '../../hooks/useMessageEdit';
import { useMessageMenu } from '../../hooks/useMessageMenu';
import { useReadReceipts } from '../../hooks/useReadReceipts';
import {
  useFailedMessageMenu,
  useSendGroupImage,
  useSendGroupMessage,
} from '../../hooks/useOutbox';
import { useReturnedText } from '../../hooks/useReturnedText';
import { useThemedStyles } from '../../hooks/useTheme';
import { useChatTypers, useTypingSender } from '../../hooks/useTyping';
import {
  groupChatAccess,
  groupHeaderAccessibilityLabel,
  groupHistoryStartLabel,
  groupPeopleUids,
  LEFT_GROUP_MESSAGE,
  membersSubtitle,
} from '../../lib/group-chat';
import { OPEN_GROUP_INFO_HINT } from '../../lib/group-info';
import { mentionCandidates } from '../../lib/mentions';
import { groupReaders, newestIncomingId } from '../../lib/read-receipts';
import { typingLabel, typingSpokenText } from '../../lib/typing';
import { MESSAGE_MAX_LENGTH } from '../../modules/chat/chat.schema';
import type { RootScreenProps } from '../../navigation/types';

/** Chat do grupo (screens.md §25.2 a §25.5, §26.4): ver, conversar, Dados do grupo e sair. */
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
  const isActive = membership?.status === 'active';
  // "digitando…": só membro ativo, conectado; só aparecem os membros ativos (W27).
  const activeUids = members.activeUids;
  // Quem conta para a ✓✓: os outros membros ativos, com a entrada (BR-PRS-008).
  const readers = useMemo(
    () => groupReaders(members.entries, user.uid),
    [members.entries, user.uid],
  );
  const typers = useChatTypers(groupId, isActive && !isOffline, typerUid =>
    activeUids === undefined ? false : activeUids.has(typerUid),
  );
  // Os membros ativos também: nomes e fotos da lista de sugestões (FR-MEN-001).
  const identityUids = useMemo(
    () => [...new Set([...peopleUids, ...typers, ...(activeUids ?? [])])],
    [peopleUids, typers, activeUids],
  );
  const authorOf = useMemberIdentities(identityUids, members.members);
  const typingText =
    typingLabel(
      typers.map(typerUid => authorOf(typerUid).name),
      true,
    ) ?? undefined;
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
  const blockedUsers = useBlockedUsers();
  const isBlockedByMe = useCallback(
    (memberUid: string) => isInBlockedList(blockedUsers, memberUid),
    [blockedUsers],
  );
  const candidates = useMemo(
    () =>
      mentionCandidates(members.entries ?? [], {
        myUid: user.uid,
        isBlockedByMe,
        identityOf: authorOf,
      }),
    [members.entries, user.uid, isBlockedByMe, authorOf],
  );
  const mention = useMentionSuggestions({
    draft,
    candidates,
    isEnabled: isActive && !isReadOnly,
    maxLength: MESSAGE_MAX_LENGTH,
  });
  const send = useSendGroupMessage(groupId, mention.mentionsNow);
  const imageSend = useImageSend(useSendGroupImage(groupId), {
    take: draft.take,
    restore: draft.restore,
  });
  const failedMenu = useFailedMessageMenu();
  const pressImage = useChatImages(groupId);
  useReturnedText(groupId, access, draft.restore);
  const summaryLastMessageId =
    summaryData === undefined ? undefined : summaryData?.lastMessageId ?? null;
  const recipients = useMemo(
    () => [...(activeUids ?? [])].filter(memberUid => memberUid !== user.uid),
    [activeUids, user.uid],
  );
  // Antes do efeito abaixo: sair da edição devolve o rascunho, que ele descarta.
  const edit = useMessageEdit({
    chatId: groupId,
    recipients,
    summaryLastMessageId,
    isReadOnly,
    draft,
    messages,
    mentionsFor: mention.mentionsNow,
  });
  // Editando, o texto do campo não é uma nova mensagem: sem "digitando…" (P-PRS-D3 = A).
  const isEditing = edit.composerEditing !== undefined;
  useTypingSender(groupId, isActive && !isEditing, draft.text);
  // Removido com o chat aberto: o texto digitado se perde com o composer (§25.4).
  const takeDraft = draft.take;
  useEffect(() => {
    if (isReadOnly) {
      takeDraft();
    }
  }, [isReadOnly, takeDraft]);
  const announcesNotice = useAnnouncesNoticeChanges(membership?.status);

  const { confirmClear } = useClearConversation();
  const wasArchived = summaryData?.archivedAt !== undefined;
  const clearConversation = useCallback(() => {
    const { routes, index } = navigation.getState();
    confirmClear(groupId, {
      isAboveTabBar: routes[index - 1]?.name === 'Home',
      wasArchived,
      onStarted: () => navigation.goBack(),
    });
  }, [navigation, confirmClear, groupId, wasArchived]);
  const openInfo = useCallback(
    () => navigation.navigate('GroupInfo', { groupId, name }),
    [navigation, groupId, name],
  );
  const nameOf = useCallback(
    (memberUid: string) => authorOf(memberUid).name,
    [authorOf],
  );
  const leave = useLeaveGroup({
    groupId,
    groupName: name,
    members: isActive ? members.entries : undefined,
    nameOf,
  });
  // Vale também em grupo de que saí (FR-MUT-001); o W50 precisa do resumo.
  const mute = useChatMute(groupId, summaryData);
  const pin = useChatPin(groupId);
  const optionsMenu = useGroupChatMenu(name, {
    onOpenInfo: membership === undefined ? undefined : openInfo,
    onTogglePin: pin.onTogglePin,
    isPinned: pin.isPinned,
    onToggleMute: mute.onToggleMute,
    isMuted: mute.isMuted,
    onLeave: leave.canLeave ? leave.confirmLeave : undefined,
    onClear:
      summaryData === null || summaryData === undefined
        ? undefined
        : clearConversation,
  });
  const messageMenu = useMessageMenu(groupId, summaryLastMessageId, {
    // Sem saber se sou membro ativo, também sem "Editar" (§25.5).
    isReadOnly: access !== 'open',
    onEdit: edit.start,
    recipients,
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: name,
      headerTitle: headerTitleFor({
        name,
        uid: groupId,
        subtitle,
        typingText,
        accessibilityLabel: groupHeaderAccessibilityLabel(
          name,
          typingText === undefined ? subtitle : typingSpokenText(typingText),
        ),
        accessibilityHint: OPEN_GROUP_INFO_HINT,
        onPress: openInfo,
        isMuted: mute.isMuted,
      }),
      headerRight: optionsButtonFor(optionsMenu.open),
    });
  }, [
    navigation,
    name,
    groupId,
    subtitle,
    typingText,
    openInfo,
    optionsMenu.open,
    mute.isMuted,
  ]);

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
  // Confirmação de leitura só para membro ativo (BR-PRS-011).
  useMarkChatAsRead(groupId, live.status === 'ready', {
    canWriteReadReceipt: isActive,
    newestIncomingId: newestIncomingId(messages, user.uid),
  });
  const isReadByOthers = useReadReceipts(groupId, readers, isActive);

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
      {/* Tocar nas mensagens fecha a lista de sugestões (design fase 6). */}
      <View
        style={styles.messages}
        onTouchStart={mention.isOpen ? mention.dismiss : undefined}
      >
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
            canEdit={messageMenu.canEdit}
            myUid={user.uid}
            isReadByOthers={isReadByOthers}
            partnerName={name}
            group={{ authorOf, startLabel: startLabel ?? '', isBlockedByMe }}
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
          aboveComposer={
            mention.isOpen ? (
              <MentionSuggestions
                suggestions={mention.suggestions}
                onChoose={mention.choose}
              />
            ) : undefined
          }
          composer={{
            text: draft.text,
            onChangeText: draft.onChangeText,
            onSend: () => draft.submit(send.send),
            maxLength: MESSAGE_MAX_LENGTH,
            onAttach: imageSend.openSheet,
            editing: edit.composerEditing,
            mentions: draft.mentions,
            selection: mention.selection,
            onSelectionChange: mention.onSelectionChange,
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

/** Título do grupo: tocar abre Dados do grupo, também para quem saiu (§26.4). */
function headerTitleFor(props: React.ComponentProps<typeof ChatHeaderTitle>) {
  return () => <ChatHeaderTitle {...props} />;
}

/** "Mais opções" do grupo (§26.4). */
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
