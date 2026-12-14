import React, { type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme';
import { InlineMessage } from '../ui';
import { MessageComposer } from './MessageComposer';
import { ReadOnlyNotice } from './ReadOnlyNotice';

type ChatFooterProps = {
  isReadOnly: boolean;
  /** Erro do último envio (texto inválido), mostrado acima do campo. */
  sendError: string | null;
  composer: ComponentProps<typeof MessageComposer>;
};

/**
 * Rodapé do chat: o campo de mensagem ou, numa conversa somente leitura, o
 * aviso "Vocês não são mais contatos." no lugar dele (FR-CON-001, D19).
 */
export function ChatFooter({
  isReadOnly,
  sendError,
  composer,
}: ChatFooterProps) {
  if (isReadOnly) {
    return (
      <ReadOnlyNotice
        icon="person-remove-outline"
        message="Vocês não são mais contatos."
      />
    );
  }
  return (
    <>
      {sendError !== null && (
        <View style={styles.sendError}>
          <InlineMessage tone="error" message={sendError} />
        </View>
      )}
      <MessageComposer {...composer} />
    </>
  );
}

const styles = StyleSheet.create({
  sendError: { paddingHorizontal: spacing.ms, paddingBottom: spacing.sm },
});
