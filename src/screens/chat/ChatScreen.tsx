import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../../components/theme';
import { ErrorText, LoadingView, TextField } from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useCurrentUser } from '../../hooks/useAuth';
import { useSubscription } from '../../hooks/useSubscription';
import {
  MESSAGE_MAX_LENGTH,
  type Message,
} from '../../modules/chat/chat.schema';
import {
  sendMessage,
  subscribeMessages,
} from '../../modules/chat/chat.service';
import type { RootScreenProps } from '../../navigation/types';

export function ChatScreen({ route, navigation }: RootScreenProps<'Chat'>) {
  const { contactId, name, email } = route.params;
  const user = useCurrentUser();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<Message>>(null);
  const send = useAsyncAction(sendMessage);

  useEffect(() => {
    navigation.setOptions({ title: name });
  }, [navigation, name]);

  const state = useSubscription(
    useCallback(
      (onData: (data: Message[]) => void, onError: (error: Error) => void) =>
        subscribeMessages(user.uid, contactId, onData, onError),
      [user.uid, contactId],
    ),
  );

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
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
    >
      <View style={styles.messages}>
        {state.status === 'loading' && <LoadingView />}
        {state.status === 'error' && <ErrorText message={state.message} />}
        {state.status === 'ready' && (
          <FlatList
            ref={listRef}
            data={state.data}
            keyExtractor={item => item.id}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            renderItem={({ item }) => (
              <Bubble message={item} isMine={item.senderUid === user.uid} />
            )}
          />
        )}
      </View>

      <ErrorText message={send.error} />
      <View
        style={[styles.composer, { paddingBottom: insets.bottom + spacing.sm }]}
      >
        <TextField
          style={styles.input}
          placeholder="Mensagem"
          multiline
          maxLength={MESSAGE_MAX_LENGTH}
          value={text}
          onChangeText={setText}
        />
        <Pressable
          accessibilityLabel="Enviar mensagem"
          accessibilityRole="button"
          disabled={text.trim().length === 0 || send.isRunning}
          onPress={handleSend}
          style={({ pressed }) => [pressed && { opacity: 0.6 }]}
        >
          <Image
            source={require('../../../img/send.png')}
            style={styles.sendIcon}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ message, isMine }: { message: Message; isMine: boolean }) {
  return (
    <View
      style={[styles.bubbleRow, isMine ? styles.rowMine : styles.rowTheirs]}
    >
      <Text
        style={[
          styles.bubble,
          isMine ? styles.bubbleMine : styles.bubbleTheirs,
        ]}
      >
        {message.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  messages: { flex: 1, paddingHorizontal: spacing.sm },
  bubbleRow: { marginVertical: spacing.xs },
  rowMine: { alignItems: 'flex-end', marginLeft: 48 },
  rowTheirs: { alignItems: 'flex-start', marginRight: 48 },
  bubble: {
    fontSize: 17,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  bubbleMine: { backgroundColor: colors.primary, color: colors.textOnPrimary },
  bubbleTheirs: { backgroundColor: colors.surface, color: colors.text },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    backgroundColor: colors.primary,
  },
  input: { flex: 1, maxHeight: 120 },
  sendIcon: { width: 44, height: 44 },
});
