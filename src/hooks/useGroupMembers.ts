import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { isPermissionDenied } from '../lib/errors';
import type { GroupMembership } from '../lib/group-chat';
import type { ChatMember } from '../modules/groups/group.schema';
import {
  getGroupDirectorySnapshot,
  requestGroupMembers,
  subscribeGroupDirectory,
} from '../modules/groups/group-directory.service';
import { subscribeGroupMembers } from '../modules/groups/group.service';
import { useSubscription, type Subscribe } from './useSubscription';

/** O que a tela usa de uma entrada de membro (`null` = não consigo ler). */
export type MemberEntry = { id: string; name?: string };

export type GroupMembers = {
  status: 'loading' | 'ready' | 'error';
  members: ReadonlyMap<string, MemberEntry | null>;
  /** Membros ativos, eu incluído; só para membro ativo (Q-DM-8 = B). */
  activeCount?: number;
  /** As entradas completas (papel, entrada, saída); só para membro ativo. */
  entries?: readonly ChatMember[];
  /** Os uids desses membros ativos (destinatários da edição, "digitando…" só deles, W27). */
  activeUids?: ReadonlySet<string>;
  /** Texto do erro, com `status: 'error'`. */
  errorMessage?: string;
  retry: () => void;
};

const NO_MEMBERS: ReadonlyMap<string, MemberEntry | null> = new Map();

/**
 * Membros do grupo para nomes e avatares ("Leituras do grupo no app"):
 * - ativo: a lista inteira em tempo real (nomes, "{n} membros");
 * - saí ou fui removido: só as entradas dos autores das mensagens
 *   carregadas, uma por uma, com cache (as de quem entrou depois são negadas
 *   e ficam `null`, Q-DM-8 = B).
 * A recusa da lista quando saio não é erro: a minha entrada troca a forma.
 */
export function useGroupMembers(
  groupId: string,
  membership: GroupMembership | undefined,
  authorUids: readonly string[],
): GroupMembers {
  const isActive = membership?.status === 'active';
  const list = useSubscription(
    useCallback<Subscribe<ChatMember[] | null>>(
      (onData, onError) => {
        if (!isActive) {
          onData(null);
          return () => undefined;
        }
        return subscribeGroupMembers(groupId, onData, error => {
          if (!isPermissionDenied(error)) {
            onError(error);
          }
        });
      },
      [groupId, isActive],
    ),
  );
  const directory = useSyncExternalStore(
    subscribeGroupDirectory,
    getGroupDirectorySnapshot,
  );
  const isLeft = membership?.status === 'left';
  const authorsKey = [...new Set(authorUids)].sort().join(',');

  useEffect(() => {
    if (isLeft && authorsKey !== '') {
      requestGroupMembers(groupId, authorsKey.split(','));
    }
  }, [groupId, isLeft, authorsKey]);

  return useMemo(() => {
    if (membership === undefined) {
      return { status: 'loading', members: NO_MEMBERS, retry: list.retry };
    }
    // Sem entrada (nunca fui membro ou o grupo não existe): nada para ler.
    if (membership.status === 'none') {
      return { status: 'ready', members: NO_MEMBERS, retry: list.retry };
    }
    if (isLeft) {
      return {
        status: 'ready',
        members: directory.members.get(groupId) ?? NO_MEMBERS,
        retry: list.retry,
      };
    }
    if (list.status === 'error') {
      return {
        status: 'error',
        members: NO_MEMBERS,
        errorMessage: list.message,
        retry: list.retry,
      };
    }
    if (list.status !== 'ready' || list.data === null) {
      return { status: 'loading', members: NO_MEMBERS, retry: list.retry };
    }
    const members = new Map<string, MemberEntry | null>(
      list.data.map(entry => [entry.id, entry]),
    );
    const activeUids = new Set(
      list.data
        .filter(entry => entry.leftAt === undefined)
        .map(entry => entry.id),
    );
    return {
      status: 'ready',
      members,
      activeCount: activeUids.size,
      activeUids,
      entries: list.data,
      retry: list.retry,
    };
  }, [membership, isLeft, list, directory, groupId]);
}
