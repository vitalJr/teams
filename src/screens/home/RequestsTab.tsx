import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { ReceivedRequestItem } from '../../components/requests/ReceivedRequestItem';
import { SubscriptionList } from '../../components/ui';
import { useContactRequests } from '../../hooks/useContactRequests';
import { useRequestActions } from '../../hooks/useRequestActions';

// Fase 1: só os pedidos recebidos. "Enviados" e "Bloquear" chegam com REQ/CON.
export function RequestsTab() {
  const requests = useContactRequests();
  const { accept, decline, pendingAction } = useRequestActions();
  const navigation = useNavigation();

  return (
    <SubscriptionList
      state={requests}
      empty={{
        icon: 'mail-outline',
        title: 'Nenhum pedido recebido.',
        action: {
          title: 'Adicionar contato',
          icon: 'person-add-outline',
          onPress: () => navigation.navigate('AddContact'),
        },
      }}
      renderItem={request => (
        <ReceivedRequestItem
          id={request.id}
          name={request.name}
          email={request.email}
          pendingAction={pendingAction(request.id)}
          onAccept={() => accept(request)}
          onDecline={() => decline(request)}
        />
      )}
    />
  );
}
