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
  /** Valor que, ao mudar, faz os itens renderizarem de novo (ex.: o instante atual). */
  extraData?: unknown;
};

/** Lista em tempo real com os estados carregando, erro (com nova tentativa) e vazio. */
export function SubscriptionList<T extends { id: string }>({
  state,
  renderItem,
  empty,
  ListHeaderComponent,
  extraData,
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
      extraData={extraData}
      keyExtractor={item => item.id}
      renderItem={({ item }) => renderItem(item)}
      contentContainerStyle={styles.content}
      // Com o teclado da busca aberto, o primeiro toque já abre o item.
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={<EmptyState {...empty} isScrollable={false} />}
    />
  );
}

const styles = StyleSheet.create({
  // Faz o EmptyState ocupar a tela toda quando a lista está vazia.
  content: { flexGrow: 1 },
});
