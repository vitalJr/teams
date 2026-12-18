import React from 'react';
import {
  OPEN_PROFILE_HINT,
  VIEW_PROFILE_LABEL,
} from '../contacts/ContactActionsSheet';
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
  /** Parte de cima do item (e ação "Ver perfil"): abre o perfil (screens.md §12.11.1). */
  onOpenProfile: () => void;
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
  onOpenProfile,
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
      accessibilityHint={OPEN_PROFILE_HINT}
      onPress={onOpenProfile}
      accessibilityActions={[
        { label: VIEW_PROFILE_LABEL, onActivate: onOpenProfile },
      ]}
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
