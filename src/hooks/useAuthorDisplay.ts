import { useCallback, useMemo } from 'react';
import { scrapAuthorDisplay, type ScrapAuthorDisplay } from '../lib/scraps';
import { useCurrentUser } from './useAuth';
import { useContacts } from './useContacts';
import { usePublicProfiles } from './usePublicProfiles';

type Authored = { authorUid: string; authorName: string };

/**
 * Como cada autor aparece num item social (FR-SOC-004, 8A): contato com nome
 * e foto do perfil público e link para o perfil; os outros com o nome
 * copiado e iniciais. Escuta o perfil público só de contatos e de mim.
 */
export function useAuthorDisplay(
  items: readonly Authored[],
): (item: Authored) => ScrapAuthorDisplay {
  const { uid } = useCurrentUser();
  const contacts = useContacts();
  const contactIds = useMemo(
    () =>
      new Set(
        contacts.status === 'ready'
          ? contacts.data.map(contact => contact.id)
          : [],
      ),
    [contacts],
  );
  const people = usePublicProfiles(
    [...new Set(items.map(item => item.authorUid))].filter(
      authorUid => authorUid === uid || contactIds.has(authorUid),
    ),
  );
  return useCallback(
    (item: Authored) =>
      scrapAuthorDisplay(item, { myUid: uid, contactIds, people }),
    [uid, contactIds, people],
  );
}
