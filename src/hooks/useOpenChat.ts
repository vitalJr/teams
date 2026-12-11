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
