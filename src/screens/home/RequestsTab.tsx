import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ReceivedRequestItem } from '../../components/requests/ReceivedRequestItem';
import { SentRequestItem } from '../../components/requests/SentRequestItem';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  SegmentedControl,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import {
  useContactRequests,
  useSentRequests,
} from '../../hooks/useContactRequests';
import { useNow } from '../../hooks/useNow';
import { useRequestActions } from '../../hooks/useRequestActions';
import type { SubscriptionResult } from '../../hooks/useSubscription';
import { useThemedStyles } from '../../hooks/useTheme';
import { formatTimeAgo } from '../../lib/dates';
import { countedLabel } from '../../lib/format';
import type {
  HomeTabScreenProps,
  RequestsSegment,
} from '../../navigation/types';

/** As datas relativas mudam de minuto em minuto ("agora" → "há 1 minuto"). */
const TIME_AGO_REFRESH_MS = 60_000;

/** Aba Pedidos: "Recebidos (n)" e "Enviados (n)" (FR-REQ-002, BR-REQ-010). */
export function RequestsTab({
  navigation,
  route,
}: HomeTabScreenProps<'Requests'>) {
  const styles = useThemedStyles(createStyles);
  const received = useContactRequests();
  const sent = useSentRequests();
  const { accept, decline, cancel, pendingAction } = useRequestActions();
  const now = useNow(TIME_AGO_REFRESH_MS);
  // A aba aberta fica nos parâmetros: "Ver enviados" (Adicionar contato) a escolhe.
  const segment: RequestsSegment =
    route.params?.segment === 'sent' ? 'sent' : 'received';

  const emptyState = (title: string): EmptyStateProps => ({
    icon: 'mail-outline',
    title,
    action: {
      title: 'Adicionar contato',
      icon: 'person-add-outline',
      onPress: () => navigation.navigate('AddContact'),
    },
  });

  return (
    <View style={styles.screen}>
      <View style={styles.segments}>
        <SegmentedControl
          segments={[
            {
              key: 'received',
              label: countedLabel('Recebidos', readyCount(received)),
            },
            { key: 'sent', label: countedLabel('Enviados', readyCount(sent)) },
          ]}
          selectedKey={segment}
          onChange={selected => navigation.setParams({ segment: selected })}
        />
      </View>
      {segment === 'received' ? (
        <SubscriptionList
          state={received}
          extraData={now}
          empty={emptyState('Nenhum pedido recebido.')}
          renderItem={request => (
            <ReceivedRequestItem
              id={request.id}
              name={request.name}
              email={request.email}
              timeAgo={formatTimeAgo(request.createdAt, now)}
              pendingAction={pendingAction(request.id)}
              onAccept={() => accept(request)}
              onDecline={() => decline(request)}
            />
          )}
        />
      ) : (
        <SubscriptionList
          state={sent}
          extraData={now}
          empty={emptyState('Nenhum pedido enviado.')}
          renderItem={request => (
            <SentRequestItem
              id={request.id}
              name={request.name}
              email={request.email}
              timeAgo={formatTimeAgo(request.createdAt, now)}
              isCancelling={pendingAction(request.id) === 'cancel'}
              onCancel={() => cancel(request)}
            />
          )}
        />
      )}
    </View>
  );
}

/** Tamanho da lista já carregada; `undefined` enquanto carrega ou com erro. */
function readyCount<T>(state: SubscriptionResult<T[]>): number | undefined {
  return state.status === 'ready' ? state.data.length : undefined;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1 },
    segments: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.surface,
    },
  });
