import React from 'react';
import { formatDate, formatSpokenDate } from '../../lib/dates';
import { Avatar, Button, ListItem } from '../ui';

type BlockedUserItemProps = {
  id: string;
  /** Nome mostrado (o e-mail quando a cópia não tem nome). */
  name: string;
  /** E-mail abaixo do nome; ausente quando o nome mostrado já é o e-mail. */
  email?: string;
  blockedAt: number;
  isUnblocking: boolean;
  onUnblock: () => void;
};

/**
 * Item de Usuários bloqueados (screens.md §21.6): não é tocável; o botão
 * "Desbloquear" fica na linha de ações, fora do grupo lido pelo leitor de tela.
 */
export function BlockedUserItem({
  id,
  name,
  email,
  blockedAt,
  isUnblocking,
  onUnblock,
}: BlockedUserItemProps) {
  return (
    <ListItem
      leading={<Avatar name={name} uid={id} />}
      title={name}
      subtitle={email}
      meta={`Bloqueado em ${formatDate(blockedAt)}`}
      accessibilityLabel={[
        name,
        email,
        `bloqueado em ${formatSpokenDate(blockedAt)}`,
      ]
        .filter(part => part !== undefined)
        .join(', ')}
      actions={
        <Button
          title="Desbloquear"
          variant="text"
          size="sm"
          isLoading={isUnblocking}
          accessibilityLabel={
            isUnblocking ? `Desbloqueando ${name}` : `Desbloquear ${name}`
          }
          onPress={onUnblock}
        />
      }
    />
  );
}
