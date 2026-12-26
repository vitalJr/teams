import React from 'react';
import type { MemberRow as MemberRowData } from '../../lib/group-info';
import {
  SettingsGroup,
  SettingsRow,
  type ListItemAccessibilityAction,
} from '../ui';
import { MemberRow } from './MemberRow';

type GroupMembersSectionProps = {
  rows: readonly MemberRowData[];
  photoOf: (memberUid: string) => string | undefined;
  /** Nome do meu avatar (a minha linha mostra "Você"). */
  myAvatarName: string;
  /** Só administradores: a linha "Adicionar membros" no topo (screens.md §29.1). */
  onAdd?: () => void;
  /** O toque na linha; `undefined` deixa a linha sem toque. */
  pressHandlerOf: (row: MemberRowData) => (() => void) | undefined;
  /** Dica do toque (perfil ou opções do membro). */
  hintOf: (row: MemberRowData) => string | undefined;
  accessibilityActionsOf: (
    row: MemberRowData,
  ) => readonly ListItemAccessibilityAction[];
};

/** "MEMBROS ({n})" de Dados do grupo (screens.md §26.5, §29.1). */
export function GroupMembersSection({
  rows,
  photoOf,
  myAvatarName,
  onAdd,
  pressHandlerOf,
  hintOf,
  accessibilityActionsOf,
}: GroupMembersSectionProps) {
  return (
    <SettingsGroup label={`Membros (${rows.length})`}>
      {onAdd !== undefined && (
        <SettingsRow
          icon="person-add-outline"
          title="Adicionar membros"
          isAccent
          hasDivider
          onPress={onAdd}
        />
      )}
      {rows.map((row, rowIndex) => (
        <MemberRow
          key={row.id}
          uid={row.id}
          name={row.name}
          avatarName={row.isMe ? myAvatarName : row.name}
          photo={photoOf(row.id)}
          isAdmin={row.isAdmin}
          hasDivider={rowIndex < rows.length - 1}
          onPress={pressHandlerOf(row)}
          accessibilityHint={hintOf(row)}
          accessibilityActions={accessibilityActionsOf(row)}
        />
      ))}
    </SettingsGroup>
  );
}
