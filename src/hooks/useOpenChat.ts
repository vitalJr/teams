import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';

type ChatTarget = { id: string; name: string };

/** Abre a conversa com um contato (usado nas abas Conversas e Contatos). */
export function useOpenChat() {
  const navigation = useNavigation();
  return useCallback(
    ({ id, name }: ChatTarget) =>
      navigation.navigate('Chat', { contactId: id, name }),
    [navigation],
  );
}

/** Abre um item de Conversas ou Arquivadas: o chat 1:1 ou o do grupo. */
export function useOpenConversation() {
  const navigation = useNavigation();
  return useCallback(
    (
      conversation:
        | { kind: 'direct'; peerUid: string; name: string }
        | { kind: 'group'; id: string; name: string },
    ) =>
      conversation.kind === 'direct'
        ? navigation.navigate('Chat', {
            contactId: conversation.peerUid,
            name: conversation.name,
          })
        : navigation.navigate('GroupChat', {
            groupId: conversation.id,
            name: conversation.name,
          }),
    [navigation],
  );
}
