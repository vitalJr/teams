import React from 'react';
import { Avatar, Button, ListItem } from '../ui';

type SentRequestItemProps = {
  id: string;
  /** Nome do perfil do destinatário; sem ele, o item mostra o e-mail (FR-REQ-002). */
  name?: string;
  email: string;
  /** Foto do perfil público do destinatário (STEP-PRF-02). */
  photo?: string;
  /** Data relativa do pedido ("há 5 dias"). */
  timeAgo: string;
  isCancelling: boolean;
  onCancel: () => void;
};

/** Pedido enviado, com "Cancelar" (screens.md §6). */
export function SentRequestItem({
  id,
  name,
  email,
  photo,
  timeAgo,
  isCancelling,
  onCancel,
}: SentRequestItemProps) {
  const title = name ?? email;

  return (
    <ListItem
      leading={<Avatar name={title} uid={id} photo={photo} />}
      title={title}
      subtitle={name === undefined ? undefined : email}
      meta={timeAgo}
      accessibilityLabel={[`Pedido para ${title}`, name && email, timeAgo]
        .filter(part => Boolean(part))
        .join(', ')}
      actions={
        // Na linha de ações, fora do item, para ser um botão próprio no leitor de tela.
        <Button
          title="Cancelar"
          variant="text"
          size="sm"
          isLoading={isCancelling}
          disabled={isCancelling}
          onPress={onCancel}
        />
      }
    />
  );
}
