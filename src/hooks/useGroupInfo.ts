import { useCallback, useMemo } from 'react';
import { isActiveAdmin } from '../lib/group-admin';
import { groupInfoRows } from '../lib/group-info';
import { membersSubtitle } from '../lib/group-chat';
import { useCurrentUser } from './useAuth';
import { useContacts } from './useContacts';
import { useGroup } from './useGroup';
import { useGroupMembers } from './useGroupMembers';
import { useMemberIdentities } from './useMemberIdentities';
import { useMyGroupMembership } from './useMyGroupMembership';
import { usePublicProfiles } from './usePublicProfiles';

const NO_AUTHORS: string[] = [];

/**
 * Dados do grupo (screens.md §26.5): nome atual, membros ativos (eu primeiro,
 * depois em ordem alfabética), quem é contato e as entradas para a saída.
 * Quem saiu só vê o nome (Q-DM-10 = A): nenhuma leitura além da própria entrada.
 */
export function useGroupInfo(groupId: string, openedName: string) {
  const { uid } = useCurrentUser();
  const group = useGroup(groupId);
  const mine = useMyGroupMembership(groupId);
  const { membership } = mine;
  const members = useGroupMembers(groupId, membership, NO_AUTHORS);
  const entries = members.entries;
  const memberUids = useMemo(
    () => (entries ?? []).map(entry => entry.id),
    [entries],
  );
  const identityOf = useMemberIdentities(memberUids, members.members);
  const nameOf = useCallback(
    (memberUid: string) => identityOf(memberUid).name,
    [identityOf],
  );
  const contacts = useContacts();
  const contactUids = useMemo(
    () =>
      new Set(
        contacts.status === 'ready'
          ? contacts.data.map(contact => contact.id)
          : [],
      ),
    [contacts],
  );
  const myPhoto = usePublicProfiles([uid]).get(uid)?.photo;
  const rows = useMemo(
    () => (entries === undefined ? [] : groupInfoRows(entries, uid, nameOf)),
    [entries, uid, nameOf],
  );

  const name =
    group.status === 'ready' && group.data !== null
      ? group.data.name
      : openedName;
  const loadError =
    mine.errorMessage !== undefined
      ? { message: mine.errorMessage, retry: mine.retry }
      : members.status === 'error'
      ? { message: members.errorMessage ?? '', retry: members.retry }
      : null;
  const view: 'loading' | 'error' | 'active' | 'notMember' =
    loadError !== null
      ? 'error'
      : membership === undefined
      ? 'loading'
      : membership.status !== 'active'
      ? 'notMember'
      : members.status === 'ready'
      ? 'active'
      : 'loading';

  return {
    view,
    name,
    loadError,
    subtitle: view === 'active' ? membersSubtitle(rows.length) : undefined,
    rows,
    entries,
    /** Sou administrador ativo, ao vivo (screens.md §29.1). */
    isAdmin: view === 'active' && isActiveAdmin(entries, uid),
    nameOf,
    photoOf: (memberUid: string) =>
      memberUid === uid ? myPhoto : identityOf(memberUid).photo,
    myAvatarName: nameOf(uid),
    isContact: (memberUid: string) => contactUids.has(memberUid),
  };
}
