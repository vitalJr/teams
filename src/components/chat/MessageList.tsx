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
import { mentionParts, type MessageMentions } from '../../lib/mentions';
import {
  groupMessages,
  sequenceEdges,
  type BubblePosition,
  type ChatRow,
} from '../../lib/message-groups';
import {
  messageMenuOptions,
  type MessageMenuOption,
} from '../../lib/message-menu';
import type { HistoryEdgeStatus } from '../../lib/message-history';
import type { SessionImage } from '../../lib/session-images';
import { systemMessageText } from '../../lib/system-messages';
import type { MessageImage } from '../../modules/chat/chat.schema';
import { spacing } from '../theme';
import type { BubbleLeading } from './BubbleLeading';
import { DateSeparator } from './DateSeparator';
import { HistoryEdge } from './HistoryEdge';
import { ImageMessage } from './ImageMessage';
import { MessageBubble } from './MessageBubble';
import { NewMessagesButton } from './NewMessagesButton';
import { SystemMessage } from './SystemMessage';

export type ListMessage = {
  id: string;
  type: string;
  senderUid: string;
  text: string;
  /** Só em `type: 'image'` válida; sem ela, o aviso de não suportada. */
  image?: MessageImage;
  createdAt: number;
  /** Editada (W14): o balão mostra "(editada)". */
  editedAt?: number;
  /** Apagada para todos (W15): "Mensagem apagada" no lugar do conteúdo. */
  deletedAt?: number;
  /** Minha, ainda sem confirmação do servidor. */
  delivery?: PendingDelivery;
  /** Só texto de grupo: uid → nome escrito (STEP-MEN-01). */
  mentions?: MessageMentions;
  /** Só em `type: 'system'` (grupo): o evento, o alvo e o novo nome. */
  event?: string;
  targetUid?: string;
  name?: string;
};

/** Autor de uma mensagem do grupo: nome e foto do §25.1. */
export type ListAuthor = { name: string; photo?: string; isDeleted?: boolean };

/** Só no chat do grupo (screens.md §25.2). */
export type GroupListOptions = {
  authorOf: (uid: string) => ListAuthor;
  /** Texto do topo quando não há mais antigas. */
  startLabel: string;
  /** Autor que eu bloqueei: a menção a mim não ganha o destaque "a você" (Q-DM-20 = A). */
  isBlockedByMe?: (uid: string) => boolean;
};

const NOT_BLOCKED = () => false;

type MessageListProps = {
  chatId: string;
  /** Mensagens em ordem cronológica. */
  messages: readonly ListMessage[];
  /** A mais recente carregada, mesmo escondida: esconder não é mensagem nova. */
  newestMessage: { id: string; senderUid: string } | undefined;
  /** "Apagar" só com o resumo da conversa lido (marca do W16, BR-MSG-009). */
  canDelete: boolean;
  /** "Editar" para esta mensagem agora (prazo, autor, tipo, somente leitura). */
  canEdit?: (message: ListMessage) => boolean;
  myUid: string;
  /** A minha mensagem de `createdAt` foi lida por todos que contam (✓✓, FR-PRS-003). */
  isReadByOthers?: (createdAt: number) => boolean;
  /** No 1:1, o nome do contato; no grupo vale o de cada autor (`group`). */
  partnerName: string;
  /** Chat do grupo: nomes, avatares e mensagens de sistema. */
  group?: GroupListOptions;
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
  canEdit,
  myUid,
  isReadByOthers,
  partnerName,
  group,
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
      menuOptions: messageMenuOptions(message, {
        canDelete,
        canEdit: canEdit?.(message) ?? false,
      }),
      onLongPress: () => onLongPressMessage(message),
      onMenuAction: (option: MessageMenuOption) =>
        onMessageMenuAction(message, option),
    };
    const time = formatTime(message.createdAt);
    const isMine = message.senderUid === myUid;
    if (group !== undefined && message.type === 'system') {
      const system = systemMessageText(
        message,
        myUid,
        uid => group.authorOf(uid).name,
      );
      return (
        <SystemMessage
          text={system.text}
          nameRanges={system.nameRanges}
          time={time}
          {...menu}
        />
      );
    }
    const author = group?.authorOf(message.senderUid);
    const authorName = author?.name ?? partnerName;
    const leading =
      author === undefined || isMine
        ? undefined
        : leadingOf(item.position, message.senderUid, author);
    const isDeleted = message.deletedAt !== undefined;
    const image = isDeleted ? undefined : displayableImage(item.message);
    if (image !== undefined) {
      return (
        <ImageMessage
          chatId={chatId}
          message={{ ...item.message, image }}
          time={time}
          isMine={isMine}
          partnerName={authorName}
          leading={leading}
          position={item.position}
          status={deliveryStatusOf(item.message, myUid, isReadByOthers)}
          failureReason={delivery?.failureReason}
          onPressFailed={onPressMessageFailed}
          onPress={onPressImage}
          {...menu}
        />
      );
    }
    const mentionPartsOf =
      group !== undefined &&
      !isDeleted &&
      message.type === 'text' &&
      message.mentions !== undefined
        ? mentionParts(message, myUid, group.isBlockedByMe ?? NOT_BLOCKED)
        : undefined;
    return (
      <MessageBubble
        text={messageBodyText(item.message)}
        mentionParts={mentionPartsOf}
        time={time}
        isMine={isMine}
        authorName={authorName}
        leading={leading}
        position={item.position}
        status={deliveryStatusOf(item.message, myUid, isReadByOthers)}
        failureReason={delivery?.failureReason}
        onPressFailed={onPressMessageFailed}
        isEdited={!isDeleted && message.editedAt !== undefined}
        isDeleted={isDeleted}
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
          <HistoryEdge
            status={historyEdge}
            onRetry={onLoadOlder}
            startLabel={group?.startLabel}
          />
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

/** Nome acima do primeiro balão da sequência e avatar ao lado do último (D44). */
function leadingOf(
  position: BubblePosition,
  uid: string,
  author: ListAuthor,
): BubbleLeading {
  const { startsSequence, endsSequence } = sequenceEdges(position);
  return {
    senderName: startsSequence ? author.name : undefined,
    avatar: endsSequence
      ? {
          name: author.name,
          uid,
          photo: author.photo,
          isDeleted: author.isDeleted,
        }
      : undefined,
  };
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
