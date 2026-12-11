import React, { useMemo } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { formatDayLabel, formatTime } from '../../lib/dates';
import { deliveryStatusOf } from '../../lib/delivery-status';
import { messageBodyText } from '../../lib/format';
import { groupMessages, type ChatRow } from '../../lib/message-groups';
import type { HistoryEdgeStatus } from '../../lib/message-history';
import { spacing } from '../theme';
import { DateSeparator } from './DateSeparator';
import { HistoryEdge } from './HistoryEdge';
import { MessageBubble } from './MessageBubble';

type ListMessage = {
  id: string;
  type: string;
  senderUid: string;
  text: string;
  createdAt: number;
  /** Minha, ainda sem confirmação do servidor. */
  isPending?: boolean;
};

type MessageListProps = {
  /** Mensagens em ordem cronológica. */
  messages: readonly ListMessage[];
  myUid: string;
  partnerName: string;
  /** Estado do topo da lista (mensagens anteriores). */
  historyEdge: HistoryEdgeStatus;
  /** Carrega a página anterior; chamado ao chegar ao topo e ao tocar em "tentar de novo". */
  onLoadOlder: () => void;
};

/** Distância do topo, em telas, que já dispara a página anterior. */
const LOAD_OLDER_THRESHOLD = 0.5;

/** Lista invertida do chat: a mais recente fica embaixo, sem rolar na mão. */
export function MessageList({
  messages,
  myUid,
  partnerName,
  historyEdge,
  onLoadOlder,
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
        text={messageBodyText(item.message)}
        time={formatTime(item.message.createdAt)}
        isMine={item.message.senderUid === myUid}
        authorName={partnerName}
        position={item.position}
        status={deliveryStatusOf(item.message, myUid)}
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
      // Na lista invertida o "fim" é o topo: as anteriores entram por cima,
      // no fim dos dados, e a posição de leitura não muda.
      ListFooterComponent={
        <HistoryEdge status={historyEdge} onRetry={onLoadOlder} />
      }
      onEndReached={historyEdge === 'more' ? onLoadOlder : undefined}
      onEndReachedThreshold={LOAD_OLDER_THRESHOLD}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.ms, paddingVertical: spacing.sm },
});
