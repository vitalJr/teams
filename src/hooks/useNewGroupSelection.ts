import { useCallback, useMemo, useState } from 'react';
import {
  GROUP_LIMIT_MESSAGE,
  keepContacts,
  MAX_SELECTED_CONTACTS,
  toggleSelected,
} from '../lib/new-group';
import { sortByName, withPublicProfiles } from '../lib/public-profiles';
import { filterBySearch } from '../lib/search';
import type { Contact } from '../modules/contacts/contacts.schema';
import { useContacts } from './useContacts';
import { useWithoutDeletedUsers } from './useWithoutDeletedUsers';
import { usePublicProfiles } from './usePublicProfiles';
import { useSnackbar } from './useSnackbar';

export type SelectableContact = Contact & { photo?: string };

const contactSearchFields = (contact: Contact) => [contact.name, contact.email];
const contactUid = (contact: Contact) => contact.id;

/**
 * Passo 1 do Novo grupo (screens.md §26.2): meus contatos (BR-GRP-002; quem
 * bloqueou ou foi bloqueado já não é contato, BR-GRP-006) em ordem alfabética
 * pelo nome exibido, a busca e a seleção de até 19 (FR-GRP-001).
 * Em Adicionar membros (§29.5): sem `excludedUids` (membros ativos) e com
 * `limit` = 20 − ativos.
 */
export function useNewGroupSelection({
  excludedUids,
  limit = MAX_SELECTED_CONTACTS,
}: { excludedUids?: ReadonlySet<string>; limit?: number } = {}) {
  const contacts = useWithoutDeletedUsers(useContacts(), { list: 'contacts' });
  const publicProfiles = usePublicProfiles(
    contacts.status === 'ready' ? contacts.data.map(contactUid) : [],
  );
  const showSnackbar = useSnackbar();
  const [chosen, setChosen] = useState<string[]>([]);
  const [query, setQuery] = useState('');

  const allContacts = useMemo<SelectableContact[]>(
    () =>
      contacts.status === 'ready'
        ? sortByName(
            withPublicProfiles(
              contacts.data.filter(
                contact => excludedUids?.has(contact.id) !== true,
              ),
              publicProfiles,
              contactUid,
            ),
          )
        : [],
    [contacts, publicProfiles, excludedUids],
  );
  const contactsById = useMemo(
    () => new Map(allContacts.map(contact => [contact.id, contact])),
    [allContacts],
  );
  // Um contato removido com a tela aberta sai da seleção.
  const selected = useMemo(
    () =>
      contacts.status === 'ready'
        ? keepContacts(chosen, new Set(contactsById.keys()))
        : chosen,
    [contacts.status, chosen, contactsById],
  );
  const selectedContacts = useMemo(
    () =>
      selected
        .map(selectedUid => contactsById.get(selectedUid))
        .filter(
          (contact): contact is SelectableContact => contact !== undefined,
        ),
    [selected, contactsById],
  );
  const filtered = useMemo(
    () => filterBySearch(allContacts, query, contactSearchFields),
    [allContacts, query],
  );

  const toggle = useCallback(
    (selectedUid: string) => {
      const change = toggleSelected(selected, selectedUid, limit);
      if (change.isOverLimit) {
        showSnackbar({
          message: GROUP_LIMIT_MESSAGE,
          icon: 'alert-circle-outline',
        });
        return;
      }
      setChosen(change.selected);
    },
    [selected, limit, showSnackbar],
  );

  return {
    status: contacts.status,
    errorMessage: contacts.status === 'error' ? contacts.message : undefined,
    retry: contacts.retry,
    contactCount: allContacts.length,
    filtered,
    query,
    setQuery,
    selected,
    selectedContacts,
    toggle,
  };
}
