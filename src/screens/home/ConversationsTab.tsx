import { useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { FlatList } from 'react-native';
import {
  EmptyState,
  ErrorText,
  ListItem,
  listStyles,
  LoadingView,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useSubscription } from '../../hooks/useSubscription';
import type { Conversation } from '../../modules/chat/chat.schema';
import { subscribeConversations } from '../../modules/chat/chat.service';

export function ConversationsTab() {
  const user = useCurrentUser();
  const navigation = useNavigation();
  const state = useSubscription(
    useCallback(
      (
        onData: (data: Conversation[]) => void,
        onError: (error: Error) => void,
      ) => subscribeConversations(user.uid, onData, onError),
      [user.uid],
    ),
  );

  if (state.status === 'loading') {
    return <LoadingView />;
  }
  if (state.status === 'error') {
    return <ErrorText message={state.message} />;
  }

  return (
    <FlatList
      data={state.data}
      keyExtractor={item => item.id}
      contentContainerStyle={
        state.data.length === 0 ? listStyles.emptyContent : undefined
      }
      ListEmptyComponent={
        <EmptyState
          message="Nenhuma conversa iniciada"
          image={require('../../../img/teamsBV.png')}
        />
      }
      renderItem={({ item }) => (
        <ListItem
          title={item.name}
          subtitle={item.lastMessage}
          onPress={() =>
            navigation.navigate('Chat', {
              contactId: item.id,
              name: item.name,
              email: item.email,
            })
          }
        />
      )}
    />
  );
}
