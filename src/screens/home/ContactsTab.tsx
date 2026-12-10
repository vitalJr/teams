import React from 'react';
import { ListItem, SubscriptionList } from '../../components/ui';
import { useContacts } from '../../hooks/useContacts';
import { useOpenChat } from '../../hooks/useOpenChat';

export function ContactsTab() {
  const contacts = useContacts();
  const openChat = useOpenChat();

  return (
    <SubscriptionList
      state={contacts}
      emptyMessage="Você ainda não tem contatos. Toque em + para adicionar."
      renderItem={contact => (
        <ListItem
          title={contact.name}
          subtitle={contact.email}
          onPress={() => openChat(contact)}
        />
      )}
    />
  );
}
