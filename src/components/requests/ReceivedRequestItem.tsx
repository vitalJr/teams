import React from 'react';
import { Avatar, Button, ListItem } from '../ui';

type ReceivedRequestItemProps = {
  id: string;
  name: string;
  email: string;
  /** Data relativa do pedido ("há 2 dias"). */
  timeAgo: string;
  /** Ação em andamento neste pedido (os dois botões ficam ocupados). */
  pendingAction?: 'accept' | 'decline' | 'cancel';
  onAccept: () => void;
  onDecline: () => void;
};

/** Pedido recebido, com "Aceitar" e "Recusar" numa linha própria. */
export function ReceivedRequestItem({
  id,
  name,
  email,
  timeAgo,
  pendingAction,
  onAccept,
  onDecline,
}: ReceivedRequestItemProps) {
  const isBusy = pendingAction !== undefined;

  return (
    <ListItem
      leading={<Avatar name={name} uid={id} />}
      title={name}
      subtitle={email}
      meta={timeAgo}
      accessibilityLabel={`Pedido de ${name}, ${email}, ${timeAgo}`}
      actions={
        <>
          <Button
            title="Aceitar"
            size="sm"
            isLoading={pendingAction === 'accept'}
            disabled={isBusy}
            onPress={onAccept}
          />
          <Button
            title="Recusar"
            variant="outline"
            size="sm"
            isLoading={pendingAction === 'decline'}
            disabled={isBusy}
            onPress={onDecline}
          />
        </>
      }
    />
  );
}
