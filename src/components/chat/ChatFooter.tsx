import React, { type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme';
import { InlineMessage } from '../ui';
import { MessageComposer } from './MessageComposer';
import { ReadOnlyNotice } from './ReadOnlyNotice';

type ChatFooterProps = {
  isReadOnly: boolean;
  /** Variação do aviso da conversa somente leitura (screens.md §22). */
  readOnlyNotice: ComponentProps<typeof ReadOnlyNotice>;
  /** Erro do último envio (texto inválido), mostrado acima do campo. */
  sendError: string | null;
  composer: ComponentProps<typeof MessageComposer>;
  /** Acima do campo (ex.: a lista de sugestões de menção, STEP-MEN-01). */
  aboveComposer?: ReactNode;
};

/**
 * Rodapé do chat: o campo de mensagem ou, numa conversa somente leitura, o
 * aviso no lugar dele (FR-CON-001, FR-CON-004, D19).
 */
export function ChatFooter({
  isReadOnly,
  readOnlyNotice,
  sendError,
  composer,
  aboveComposer,
}: ChatFooterProps) {
  if (isReadOnly) {
    return <ReadOnlyNotice {...readOnlyNotice} />;
  }
  return (
    <>
      {aboveComposer}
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
