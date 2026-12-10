import React, { useMemo } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { formatDayLabel, formatTime } from '../../lib/dates';
import { groupMessages, type ChatRow } from '../../lib/message-groups';
import { spacing } from '../theme';
import { DateSeparator } from './DateSeparator';
import { MessageBubble } from './MessageBubble';

type ListMessage = {
  id: string;
  senderUid: string;
  text: string;
  createdAt: number;
};

type MessageListProps = {
  /** Mensagens em ordem cronológica. */
  messages: readonly ListMessage[];
  myUid: string;
  partnerName: string;
};

/** Lista invertida do chat: a mais recente fica embaixo, sem rolar na mão. */
export function MessageList({
  messages,
  myUid,
  partnerName,
}: MessageListProps) {
  // A lista invertida desenha o primeiro item embaixo: a ordem dos dados se inverte.
  const rows = useMemo(() => groupMessages(messages).reverse(), [messages]);
  const now = Date.now();

  const renderRow = ({ item }: { item: ChatRow<ListMessage> }) => {
    if (item.type === 'date') {
      return <DateSeparator label={formatDayLabel(item.timestamp, now)} />;
    }
    return (
      <MessageBubble
        text={item.message.text}
        time={formatTime(item.message.createdAt)}
        isMine={item.message.senderUid === myUid}
        authorName={partnerName}
        position={item.position}
      />
    );
  };

  return (
    <FlatList
      inverted
      data={rows}
      keyExtractor={row => row.id}
      renderItem={renderRow}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.ms, paddingVertical: spacing.sm },
});
