import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  Avatar,
  ListItem,
  SearchField,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import { useContacts } from '../../hooks/useContacts';
import { useOpenChat } from '../../hooks/useOpenChat';
import { useThemedStyles } from '../../hooks/useTheme';
import { filterBySearch, searchTerm } from '../../lib/search';
import type { Contact } from '../../modules/contacts/contacts.schema';

const contactSearchFields = (contact: Contact) => [contact.name, contact.email];

export function ContactsTab() {
  const styles = useThemedStyles(createStyles);
  const contacts = useContacts();
  const openChat = useOpenChat();
  const navigation = useNavigation();
  // Fica no estado da aba, que continua montada ao trocar de aba.
  const [query, setQuery] = useState('');
  const term = searchTerm(query);

  const filtered = useMemo(
    () =>
      contacts.status === 'ready'
        ? {
            ...contacts,
            data: filterBySearch(contacts.data, query, contactSearchFields),
          }
        : contacts,
    [contacts, query],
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
            leading={<Avatar name={contact.name} uid={contact.id} />}
            title={contact.name}
            subtitle={contact.email}
            onPress={() => openChat(contact)}
          />
        )}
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
