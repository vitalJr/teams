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
import type { Contact } from '../../modules/contacts/contacts.schema';
import { subscribeContacts } from '../../modules/contacts/contacts.service';

export function ContactsTab() {
  const user = useCurrentUser();
  const navigation = useNavigation();
  const state = useSubscription(
    useCallback(
      (onData: (data: Contact[]) => void, onError: (error: Error) => void) =>
        subscribeContacts(user.uid, onData, onError),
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
        <EmptyState message="Você ainda não tem contatos. Toque em + para adicionar." />
      }
      renderItem={({ item }) => (
        <ListItem
          title={item.name}
          subtitle={item.email}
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
