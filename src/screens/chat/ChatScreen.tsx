import React, { useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageBubble } from '../../components/chat/MessageBubble';
import { MessageComposer } from '../../components/chat/MessageComposer';
import { spacing } from '../../components/theme';
import type { ColorTokens } from '../../components/theme';
import { ErrorText, LoadingView } from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useCurrentUser } from '../../hooks/useAuth';
import { useMessages } from '../../hooks/useMessages';
import {
  MESSAGE_MAX_LENGTH,
  type Message,
} from '../../modules/chat/chat.schema';
import { sendMessage } from '../../modules/chat/chat.service';
import type { RootScreenProps } from '../../navigation/types';
import { useThemedStyles } from '../../hooks/useTheme';

/** Altura aproximada do header nativo no iOS, para o teclado não cobrir o campo. */
const IOS_HEADER_HEIGHT = 44;

export function ChatScreen({ route }: RootScreenProps<'Chat'>) {
  const styles = useThemedStyles(createStyles);
  const { contactId, name, email } = route.params;
  const user = useCurrentUser();
  const insets = useSafeAreaInsets();
  const messages = useMessages(contactId);
  const send = useAsyncAction(sendMessage);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<Message>>(null);

  const handleSend = async () => {
    const draft = text;
    setText('');
    if (!(await send.run({ id: contactId, name, email }, draft))) {
      setText(draft); // devolve o texto para o usuário tentar de novo
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={
        Platform.OS === 'ios' ? insets.top + IOS_HEADER_HEIGHT : 0
      }
    >
      <View style={styles.messages}>
        {messages.status === 'loading' && <LoadingView />}
        {messages.status === 'error' && (
          <ErrorText message={messages.message} />
        )}
        {messages.status === 'ready' && (
          <FlatList
            ref={listRef}
            data={messages.data}
            keyExtractor={item => item.id}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            renderItem={({ item }) => (
              <MessageBubble
                text={item.text}
                isMine={item.senderUid === user.uid}
              />
            )}
          />
        )}
      </View>

      <ErrorText message={send.error} />
      <MessageComposer
        text={text}
        onChangeText={setText}
        onSend={handleSend}
        isSending={send.isRunning}
        maxLength={MESSAGE_MAX_LENGTH}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    messages: { flex: 1, paddingHorizontal: spacing.sm },
  });
