import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ReceivedRequestItem } from '../../components/requests/ReceivedRequestItem';
import { SentRequestItem } from '../../components/requests/SentRequestItem';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  SegmentedControl,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import { useBlockUser } from '../../hooks/useBlockUser';
import {
  useContactRequests,
  useSentRequests,
} from '../../hooks/useContactRequests';
import { useNow } from '../../hooks/useNow';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useRequestActions } from '../../hooks/useRequestActions';
import type { SubscriptionResult } from '../../hooks/useSubscription';
import { useThemedStyles } from '../../hooks/useTheme';
import { formatTimeAgo } from '../../lib/dates';
import { countedLabel } from '../../lib/format';
import { withPublicProfiles } from '../../lib/public-profiles';
import type { ContactRequest } from '../../modules/contacts/contacts.schema';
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
  const received = useDisplayedRequests(useContactRequests());
  const sent = useDisplayedRequests(useSentRequests());
  const { accept, decline, cancel, pendingAction } = useRequestActions();
  const { confirmBlock, isBlocking } = useBlockUser();
  // Pedido da folha "Mais opções" (screens.md §6). Fica guardado depois de
  // fechar, para o título e o item continuarem durante a saída da folha.
  const [optionsFor, setOptionsFor] = useState<ContactRequest | null>(null);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const now = useNow(TIME_AGO_REFRESH_MS);
  // A aba aberta fica nos parâmetros: "Ver enviados" (Adicionar contato) e
  // "Ver pedido" (conversa somente leitura) a escolhem.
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
              photo={request.photo}
              timeAgo={formatTimeAgo(request.createdAt, now)}
              pendingAction={
                isBlocking(request.id) ? 'block' : pendingAction(request.id)
              }
              onAccept={() => accept(request)}
              onDecline={() => decline(request)}
              onMoreOptions={() => {
                setOptionsFor(request);
                setIsOptionsOpen(true);
              }}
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
              photo={request.photo}
              timeAgo={formatTimeAgo(request.createdAt, now)}
              isCancelling={pendingAction(request.id) === 'cancel'}
              onCancel={() => cancel(request)}
            />
          )}
        />
      )}
      {/* A cópia do pedido aberto vale mesmo se ele sumir com a confirmação
          aberta: o bloqueio é feito assim mesmo (BR-CON-009). */}
      <ActionSheet
        isVisible={isOptionsOpen && optionsFor !== null}
        title={optionsFor?.name}
        items={
          optionsFor === null
            ? []
            : [
                {
                  label: `Bloquear ${optionsFor.name}`,
                  icon: 'ban-outline',
                  isDestructive: true,
                  onPress: () => confirmBlock(optionsFor),
                },
              ]
        }
        onClose={() => setIsOptionsOpen(false)}
      />
    </View>
  );
}

/**
 * Pedidos com o nome do perfil público (BR-PRF-003): quem tem pedido pendente
 * comigo, nos dois sentidos, pode ser lido. Sem ele, a cópia (ou o e-mail).
 */
function useDisplayedRequests<T extends { id: string; name?: string }>(
  requests: SubscriptionResult<T[]>,
): SubscriptionResult<(T & { photo?: string })[]> {
  const people = usePublicProfiles(
    requests.status === 'ready' ? requests.data.map(requestUid) : [],
  );
  return useMemo(
    () =>
      requests.status === 'ready'
        ? {
            ...requests,
            data: withPublicProfiles(requests.data, people, requestUid),
          }
        : requests,
    [requests, people],
  );
}

const requestUid = (request: { id: string }) => request.id;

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
