import { useHeaderHeight } from '@react-navigation/elements';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ChatSkeleton } from '../../components/chat/ChatSkeleton';
import { MessageComposer } from '../../components/chat/MessageComposer';
import { MessageList } from '../../components/chat/MessageList';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  ConnectionBanner,
  EmptyState,
  ErrorState,
  InlineMessage,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useMarkChatAsRead } from '../../hooks/useMarkChatAsRead';
import { useMessages } from '../../hooks/useMessages';
import { useThemedStyles } from '../../hooks/useTheme';
import { MESSAGE_MAX_LENGTH } from '../../modules/chat/chat.schema';
import { sendMessage } from '../../modules/chat/chat.service';
import { lastIncomingMessageId } from '../../lib/message-groups';
import type { RootScreenProps } from '../../navigation/types';

export function ChatScreen({ route }: RootScreenProps<'Chat'>) {
  const { contactId, name } = route.params;
  const styles = useThemedStyles(createStyles);
  const user = useCurrentUser();
  const headerHeight = useHeaderHeight();
  const isOffline = useIsOffline();
  const messages = useMessages(contactId);
  const send = useAsyncAction(sendMessage);
  const [text, setText] = useState('');
  const isNewChat = messages.status === 'ready' && messages.data.length === 0;
  useMarkChatAsRead(
    contactId,
    messages.status === 'ready'
      ? lastIncomingMessageId(messages.data, user.uid)
      : undefined,
  );

  const handleSend = async () => {
    const draft = text;
    setText('');
    if (!(await send.run(contactId, draft))) {
      setText(draft); // devolve o texto para o usuário tentar de novo
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ConnectionBanner isVisible={isOffline} />
      <View style={styles.messages}>
        {messages.status === 'loading' && <ChatSkeleton />}
        {messages.status === 'error' && (
          <ErrorState message={messages.message} onRetry={messages.retry} />
        )}
        {isNewChat && (
          <EmptyState
            icon="chatbubbles-outline"
            title="Início da conversa"
            description={`Diga olá para ${name}!`}
          />
        )}
        {messages.status === 'ready' && !isNewChat && (
          <MessageList
            messages={messages.data}
            myUid={user.uid}
            partnerName={name}
          />
        )}
      </View>

      {send.error !== null && (
        <View style={styles.sendError}>
          <InlineMessage tone="error" message={send.error} />
        </View>
      )}
      <MessageComposer
        text={text}
        onChangeText={setText}
        onSend={handleSend}
        isSending={send.isRunning}
        maxLength={MESSAGE_MAX_LENGTH}
        autoFocus={isNewChat}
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
