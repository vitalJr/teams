import { useHeaderHeight } from '@react-navigation/elements';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ChatSkeleton } from '../../components/chat/ChatSkeleton';
import { FailedMessageSheet } from '../../components/chat/FailedMessageSheet';
import { MessageComposer } from '../../components/chat/MessageComposer';
import { MessageList } from '../../components/chat/MessageList';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  ConnectionBanner,
  EmptyState,
  ErrorState,
  InlineMessage,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useComposerDraft } from '../../hooks/useComposerDraft';
import { useChatMessages } from '../../hooks/useChatMessages';
import { useIsOffline } from '../../hooks/useConnection';
import { useMarkChatAsRead } from '../../hooks/useMarkChatAsRead';
import { useFailedMessageMenu, useSendMessage } from '../../hooks/useOutbox';
import { useReturnedText } from '../../hooks/useReturnedText';
import { useThemedStyles } from '../../hooks/useTheme';
import { MESSAGE_MAX_LENGTH } from '../../modules/chat/chat.schema';
import type { RootScreenProps } from '../../navigation/types';

export function ChatScreen({ route }: RootScreenProps<'Chat'>) {
  const { contactId, name } = route.params;
  const styles = useThemedStyles(createStyles);
  const user = useCurrentUser();
  const headerHeight = useHeaderHeight();
  const isOffline = useIsOffline();
  const { live, messages, edge, loadOlder } = useChatMessages(contactId);
  const send = useSendMessage(contactId);
  const draft = useComposerDraft();
  const failedMenu = useFailedMessageMenu();
  useReturnedText(contactId, draft.restore);
  const isNewChat = live.status === 'ready' && messages.length === 0;
  // Sem a página do servidor (ex.: abriu o chat sem internet), as minhas
  // mensagens "enviando" já aparecem; o topo mostra que o resto está carregando.
  const isPendingOnly = live.status === 'loading' && messages.length > 0;
  const showsList = (live.status === 'ready' && !isNewChat) || isPendingOnly;
  useMarkChatAsRead(contactId, live.status === 'ready');

  // A bolha aparece na hora como "enviando" e o campo fica livre (FR-DLV-001).
  const handleSend = () => draft.submit(send.send);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ConnectionBanner isVisible={isOffline} />
      <View style={styles.messages}>
        {live.status === 'loading' && !isPendingOnly && <ChatSkeleton />}
        {live.status === 'error' && (
          <ErrorState message={live.message} onRetry={live.retry} />
        )}
        {isNewChat && (
          <EmptyState
            icon="chatbubbles-outline"
            title="Início da conversa"
            description={`Diga olá para ${name}!`}
          />
        )}
        {showsList && (
          <MessageList
            messages={messages}
            myUid={user.uid}
            partnerName={name}
            historyEdge={isPendingOnly ? 'loading' : edge}
            onLoadOlder={loadOlder}
            onPressFailed={failedMenu.open}
          />
        )}
      </View>

      {send.error !== null && (
        <View style={styles.sendError}>
          <InlineMessage tone="error" message={send.error} />
        </View>
      )}
      <MessageComposer
        text={draft.text}
        onChangeText={draft.onChangeText}
        onSend={handleSend}
        maxLength={MESSAGE_MAX_LENGTH}
        autoFocus={isNewChat}
      />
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

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    messages: { flex: 1 },
    sendError: { paddingHorizontal: spacing.ms, paddingBottom: spacing.sm },
  });
