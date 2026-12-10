import React, { type ReactElement } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import type { SubscriptionResult } from '../../hooks/useSubscription';
import { EmptyState, type EmptyStateProps } from './EmptyState';
import { ErrorState } from './ErrorState';
import { SkeletonList } from './SkeletonList';

type SubscriptionListProps<T extends { id: string }> = {
  state: SubscriptionResult<T[]>;
  renderItem: (item: T) => ReactElement;
  empty: EmptyStateProps;
  ListHeaderComponent?: ReactElement;
};

/** Lista em tempo real com os estados carregando, erro (com nova tentativa) e vazio. */
export function SubscriptionList<T extends { id: string }>({
  state,
  renderItem,
  empty,
  ListHeaderComponent,
}: SubscriptionListProps<T>) {
  if (state.status === 'loading') {
    return <SkeletonList />;
  }
  if (state.status === 'error') {
    return <ErrorState message={state.message} onRetry={state.retry} />;
  }
  return (
    <FlatList
      data={state.data}
      keyExtractor={item => item.id}
      renderItem={({ item }) => renderItem(item)}
      contentContainerStyle={styles.content}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={<EmptyState {...empty} />}
    />
  );
}

const styles = StyleSheet.create({
  // Faz o EmptyState ocupar a tela toda quando a lista está vazia.
  content: { flexGrow: 1 },
});
