import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BLOCK_LABEL,
  ContactActionsSheet,
  REMOVE_CONTACT_LABEL,
  VIEW_PROFILE_LABEL,
} from '../../components/contacts/ContactActionsSheet';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  Avatar,
  ListItem,
  SearchField,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import { useBlockUser } from '../../hooks/useBlockUser';
import { useContacts } from '../../hooks/useContacts';
import { useWithoutDeletedUsers } from '../../hooks/useWithoutDeletedUsers';
import { useOpenChat } from '../../hooks/useOpenChat';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useRemoveContact } from '../../hooks/useRemoveContact';
import { useThemedStyles } from '../../hooks/useTheme';
import { sortByName, withPublicProfiles } from '../../lib/public-profiles';
import { filterBySearch, searchTerm } from '../../lib/search';
import type { Contact } from '../../modules/contacts/contacts.schema';

const contactSearchFields = (contact: Contact) => [contact.name, contact.email];
const contactUid = (contact: Contact) => contact.id;

export function ContactsTab() {
  const styles = useThemedStyles(createStyles);
  // Sobra de uma conta excluída: escondida e apagada (BR-DEL-007, Q-DM-14 = A).
  const contacts = useWithoutDeletedUsers(useContacts(), {
    list: 'contacts',
    removesLeftovers: true,
  });
  const publicProfiles = usePublicProfiles(
    contacts.status === 'ready' ? contacts.data.map(contactUid) : [],
  );
  const openChat = useOpenChat();
  const removeContact = useRemoveContact();
  const { confirmBlock } = useBlockUser();
  const navigation = useNavigation();
  const openProfile = ({ id, name }: Contact) =>
    navigation.navigate('ContactProfile', { contactId: id, name });
  // Contato do toque longo (ActionSheet aberto), screens.md §5.
  const [selected, setSelected] = useState<Contact | null>(null);
  // Fica no estado da aba, que continua montada ao trocar de aba.
  const [query, setQuery] = useState('');
  const term = searchTerm(query);

  // Ordem alfabética e busca pelo nome exibido (BR-PRF-003, SRC).
  const filtered = useMemo(
    () =>
      contacts.status === 'ready'
        ? {
            ...contacts,
            data: filterBySearch(
              sortByName(
                withPublicProfiles(contacts.data, publicProfiles, contactUid),
              ),
              query,
              contactSearchFields,
            ),
          }
        : contacts,
    [contacts, publicProfiles, query],
  );

  // A busca só aparece quando há contatos (não em carregando, vazio ou erro).
  const hasContacts = contacts.status === 'ready' && contacts.data.length > 0;

  const empty: EmptyStateProps =
    hasContacts && term !== ''
      ? {
          icon: 'search-outline',
          title: `Nenhum contato encontrado para "${term}".`,
        }
      : {
          icon: 'people-outline',
          title: 'Você ainda não tem contatos',
          description:
            'Envie um pedido pelo e-mail da pessoa. Quando ela aceitar, vocês podem conversar.',
          action: {
            title: 'Adicionar contato',
            icon: 'person-add-outline',
            onPress: () => navigation.navigate('AddContact'),
          },
        };

  return (
    <View style={styles.screen}>
      {hasContacts && (
        <View style={styles.search}>
          <SearchField
            label="Buscar contatos"
            value={query}
            onChangeText={setQuery}
          />
        </View>
      )}
      <SubscriptionList
        state={filtered}
        empty={empty}
        renderItem={contact => (
          <ListItem
            leading={
              <Avatar
                name={contact.name}
                uid={contact.id}
                photo={contact.photo}
              />
            }
            title={contact.name}
            subtitle={contact.email}
            onPress={() => openChat(contact)}
            onLongPress={() => setSelected(contact)}
            accessibilityActions={[
              {
                label: VIEW_PROFILE_LABEL,
                onActivate: () => openProfile(contact),
              },
              {
                label: REMOVE_CONTACT_LABEL,
                onActivate: () => removeContact(contact),
              },
              { label: BLOCK_LABEL, onActivate: () => confirmBlock(contact) },
            ]}
          />
        )}
      />
      <ContactActionsSheet
        contactName={selected?.name ?? null}
        onViewProfile={() => {
          if (selected !== null) {
            openProfile(selected);
          }
        }}
        onRemove={() => {
          if (selected !== null) {
            removeContact(selected);
          }
        }}
        onBlock={() => {
          if (selected !== null) {
            confirmBlock(selected);
          }
        }}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1 },
    search: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.surface,
    },
  });
