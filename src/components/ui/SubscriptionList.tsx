import React, { type ReactElement } from 'react';
import { FlatList, StyleSheet, type ImageSourcePropType } from 'react-native';
import type { SubscriptionState } from '../../hooks/useSubscription';
import { EmptyState } from './EmptyState';
import { ErrorText } from './ErrorText';
import { LoadingView } from './LoadingView';

type SubscriptionListProps<T extends { id: string }> = {
  state: SubscriptionState<T[]>;
  renderItem: (item: T) => ReactElement;
  emptyMessage: string;
  emptyImage?: ImageSourcePropType;
};

/** Lista em tempo real: mostra carregando, erro ou os itens (ou o estado vazio). */
export function SubscriptionList<T extends { id: string }>({
  state,
  renderItem,
  emptyMessage,
  emptyImage,
}: SubscriptionListProps<T>) {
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
      renderItem={({ item }) => renderItem(item)}
      contentContainerStyle={styles.content}
      ListEmptyComponent={
        <EmptyState message={emptyMessage} image={emptyImage} />
      }
    />
  );
}

const styles = StyleSheet.create({
  // Faz o EmptyState ocupar a tela toda quando a lista está vazia.
  content: { flexGrow: 1 },
});
