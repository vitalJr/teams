import React from 'react';
import { Avatar, Button, ListItem } from '../ui';

type ReceivedRequestItemProps = {
  id: string;
  name: string;
  email: string;
  /** Ação em andamento neste pedido (os dois botões ficam ocupados). */
  pendingAction?: 'accept' | 'decline';
  onAccept: () => void;
  onDecline: () => void;
};

/** Pedido recebido, com "Aceitar" e "Recusar" numa linha própria. */
export function ReceivedRequestItem({
  id,
  name,
  email,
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
      accessibilityLabel={`Pedido de ${name}, ${email}`}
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
