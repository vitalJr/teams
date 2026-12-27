import { useCallback, useMemo } from 'react';
import {
  memberDisplayName,
  memberPhoto,
  type MemberSources,
} from '../lib/group-chat';
import { useContacts } from './useContacts';
import { useDeletedUsers } from './useDeletedUsers';
import { usePublicProfiles } from './usePublicProfiles';

export type MemberIdentity = {
  name: string;
  photo?: string;
  /** Conta excluída: avatar genérico (D22). */
  isDeleted?: boolean;
};

/** Nome e foto de um membro, dada a cópia do nome lida no grupo. */
export type MemberLookup = (
  memberUid: string,
  copiedName: string | undefined,
) => MemberIdentity;

/**
 * Nome e foto de cada membro (BR-PRF-006, screens.md §25.1): perfil público e
 * dados de contato para os meus contatos; a cópia de `chatMembers` para os
 * demais; "Membro do grupo" sem nada legível (Q-GRP-3 = A); "Usuário excluído"
 * com o marcador, lido uma vez por uid e por sessão (S-DEL-4).
 * `memberUids`: quem pode aparecer (os contatos entre eles têm o perfil escutado).
 */
export function useMemberLookup(memberUids: readonly string[]): MemberLookup {
  const contacts = useContacts();
  const contactsById = useMemo(
    () =>
      new Map(
        contacts.status === 'ready'
          ? contacts.data.map(contact => [contact.id, contact])
          : [],
      ),
    [contacts],
  );
  const deletedUids = useDeletedUsers(memberUids);
  const publicProfiles = usePublicProfiles(
    memberUids.filter(memberUid => contactsById.has(memberUid)),
  );

  return useCallback(
    (memberUid: string, copiedName: string | undefined) => {
      const person = publicProfiles.get(memberUid);
      const sources: MemberSources = {
        copiedName,
        contactName: contactsById.get(memberUid)?.name,
        publicName: person?.name,
        publicPhoto: person?.photo,
        isDeleted: deletedUids.has(memberUid),
      };
      return {
        name: memberDisplayName(sources),
        photo: memberPhoto(sources),
        isDeleted: sources.isDeleted,
      };
    },
    [publicProfiles, contactsById, deletedUids],
  );
}

/** O mesmo de `useMemberLookup` num grupo só: `copiedNames` = `uid` → entrada lida (ou `null`). */
export function useMemberIdentities(
  memberUids: readonly string[],
  copiedNames: ReadonlyMap<string, { name?: string } | null>,
): (memberUid: string) => MemberIdentity {
  const lookup = useMemberLookup(memberUids);
  return useCallback(
    (memberUid: string) => lookup(memberUid, copiedNames.get(memberUid)?.name),
    [lookup, copiedNames],
  );
}
