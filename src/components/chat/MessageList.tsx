import React, { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { ChatImage } from '../../hooks/useChatImages';
import { useNewMessagesButton } from '../../hooks/useNewMessagesButton';
import { formatDayLabel, formatTime } from '../../lib/dates';
import {
  deliveryStatusOf,
  type PendingDelivery,
} from '../../lib/delivery-status';
import { messageBodyText } from '../../lib/format';
import { displayableImage } from '../../lib/image-message';
import { groupMessages, type ChatRow } from '../../lib/message-groups';
import {
  messageMenuOptions,
  type MessageMenuOption,
} from '../../lib/message-menu';
import type { HistoryEdgeStatus } from '../../lib/message-history';
import type { SessionImage } from '../../lib/session-images';
import type { MessageImage } from '../../modules/chat/chat.schema';
import { spacing } from '../theme';
import { DateSeparator } from './DateSeparator';
import { HistoryEdge } from './HistoryEdge';
import { ImageMessage } from './ImageMessage';
import { MessageBubble } from './MessageBubble';
import { NewMessagesButton } from './NewMessagesButton';

export type ListMessage = {
  id: string;
  type: string;
  senderUid: string;
  text: string;
  /** Só em `type: 'image'` válida; sem ela, o aviso de não suportada. */
  image?: MessageImage;
  createdAt: number;
  /** Minha, ainda sem confirmação do servidor. */
  delivery?: PendingDelivery;
};

type MessageListProps = {
  chatId: string;
  /** Mensagens em ordem cronológica. */
  messages: readonly ListMessage[];
  /** A mais recente carregada, mesmo escondida: esconder não é mensagem nova. */
  newestMessage: { id: string; senderUid: string } | undefined;
  /** "Apagar" só com o resumo da conversa lido (marca do W16, BR-MSG-009). */
  canDelete: boolean;
  myUid: string;
  partnerName: string;
  /** Estado do topo da lista (mensagens anteriores). */
  historyEdge: HistoryEdgeStatus;
  /** Carrega a página anterior; chamado ao chegar ao topo e ao tocar em "tentar de novo". */
  onLoadOlder: () => void;
  /** Toque numa mensagem minha com falha: abre o menu dela (FR-DLV-003). */
  onPressFailed: (messageId: string, delivery: PendingDelivery) => void;
  /** Toque numa imagem: baixa e abre o visualizador (FR-ATT-002). */
  onPressImage: (
    image: ChatImage,
    status: SessionImage['status'] | undefined,
  ) => void;
  /** Segurar uma mensagem enviada: abre o menu dela (screens.md §24.1). */
  onLongPressMessage: (message: ListMessage) => void;
  /** Ação do menu escolhida pelo leitor de tela, direto na mensagem (§11). */
  onMessageMenuAction: (
    message: ListMessage,
    option: MessageMenuOption,
  ) => void;
};

/** Distância do topo, em telas, que já dispara a página anterior. */
const LOAD_OLDER_THRESHOLD = 0.5;

const SCROLL_EVENT_THROTTLE = 100;

/**
 * Mensagem nova entra no índice 0 (embaixo). Longe do fim, a lista mantém o
 * item visível no lugar em vez de empurrar a leitura (FR-HIS-002).
 */
const KEEP_READING_POSITION = { minIndexForVisible: 0 } as const;

/** Lista invertida do chat: a mais recente fica embaixo, sem rolar na mão. */
export function MessageList({
  chatId,
  messages,
  newestMessage,
  canDelete,
  myUid,
  partnerName,
  historyEdge,
  onLoadOlder,
  onPressFailed,
  onPressImage,
  onLongPressMessage,
  onMessageMenuAction,
}: MessageListProps) {
  // A lista invertida desenha o primeiro item embaixo: a ordem dos dados se inverte.
  const rows = useMemo(() => groupMessages(messages).reverse(), [messages]);
  const now = Date.now();
  const jump = useNewMessagesButton<ChatRow<ListMessage>>(newestMessage, myUid);

  const renderRow = ({ item }: { item: ChatRow<ListMessage> }) => {
    if (item.type === 'date') {
      return <DateSeparator label={formatDayLabel(item.timestamp, now)} />;
    }
    const { delivery } = item.message;
    const onPressMessageFailed =
      delivery === undefined
        ? undefined
        : () => onPressFailed(item.message.id, delivery);
    const { message } = item;
    const menu = {
      menuOptions: messageMenuOptions(message, { canDelete }),
      onLongPress: () => onLongPressMessage(message),
      onMenuAction: (option: MessageMenuOption) =>
        onMessageMenuAction(message, option),
    };
    const image = displayableImage(item.message);
    if (image !== undefined) {
      return (
        <ImageMessage
          chatId={chatId}
          message={{ ...item.message, image }}
          time={formatTime(item.message.createdAt)}
          isMine={item.message.senderUid === myUid}
          partnerName={partnerName}
          position={item.position}
          status={deliveryStatusOf(item.message, myUid)}
          failureReason={delivery?.failureReason}
          onPressFailed={onPressMessageFailed}
          onPress={onPressImage}
          {...menu}
        />
      );
    }
    return (
      <MessageBubble
        text={messageBodyText(item.message)}
        time={formatTime(item.message.createdAt)}
        isMine={item.message.senderUid === myUid}
        authorName={partnerName}
        position={item.position}
        status={deliveryStatusOf(item.message, myUid)}
        failureReason={delivery?.failureReason}
        onPressFailed={onPressMessageFailed}
        {...menu}
      />
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={jump.listRef}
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
        maintainVisibleContentPosition={KEEP_READING_POSITION}
        onScroll={jump.onScroll}
        scrollEventThrottle={SCROLL_EVENT_THROTTLE}
        onLayout={jump.onLayout}
        onContentSizeChange={jump.onContentSizeChange}
      />
      {jump.isButtonVisible && (
        <View style={styles.jumpButton}>
          <NewMessagesButton
            hasNewMessages={jump.hasNewMessages}
            onPress={jump.scrollToEnd}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  jumpButton: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.md,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  content: { paddingHorizontal: spacing.ms, paddingVertical: spacing.sm },
});
