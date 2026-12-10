import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Avatar, ListItem, SubscriptionList } from '../../components/ui';
import { useContacts } from '../../hooks/useContacts';
import { useOpenChat } from '../../hooks/useOpenChat';

export function ContactsTab() {
  const contacts = useContacts();
  const openChat = useOpenChat();
  const navigation = useNavigation();

  return (
    <SubscriptionList
      state={contacts}
      empty={{
        icon: 'people-outline',
        title: 'Você ainda não tem contatos',
        description:
          'Envie um pedido pelo e-mail da pessoa. Quando ela aceitar, vocês podem conversar.',
        action: {
          title: 'Adicionar contato',
          icon: 'person-add-outline',
          onPress: () => navigation.navigate('AddContact'),
        },
      }}
      renderItem={contact => (
        <ListItem
          leading={<Avatar name={contact.name} uid={contact.id} />}
          title={contact.name}
          subtitle={contact.email}
          onPress={() => openChat(contact)}
        />
      )}
    />
  );
}
