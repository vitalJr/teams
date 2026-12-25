import React from 'react';
import type { ChatImage } from '../../hooks/useChatImages';
import { useMessageImage } from '../../hooks/useSessionImage';
import type { DeliveryStatus } from '../../lib/delivery-status';
import type { SessionImage } from '../../lib/session-images';
import type { BubblePosition } from '../../lib/message-groups';
import type { MessageMenuOption } from '../../lib/message-menu';
import type { MessageImage } from '../../modules/chat/chat.schema';
import { spokenAuthor } from '../../lib/image-message';
import type { BubbleLeading } from './BubbleLeading';
import { ImageBubble } from './ImageBubble';

type ImageMessageProps = {
  chatId: string;
  message: { id: string; text: string; createdAt: number; image: MessageImage };
  time: string;
  isMine: boolean;
  /** Nome do outro participante (no grupo, o do autor). */
  partnerName: string;
  /** Só em grupos, nas mensagens dos outros (D44). */
  leading?: BubbleLeading;
  position: BubblePosition;
  status?: DeliveryStatus;
  /** Envio com falha: o motivo da recusa definitiva ou `null`. */
  failureReason?: string | null;
  /** Envio com falha: abre o menu da mensagem (FR-ATT-004). */
  onPressFailed?: () => void;
  onPress: (
    image: ChatImage,
    status: SessionImage['status'] | undefined,
  ) => void;
  menuOptions?: readonly MessageMenuOption[];
  onLongPress?: () => void;
  onMenuAction?: (option: MessageMenuOption) => void;
};

/** `ImageBubble` ligado à imagem completa desta sessão (BR-ATT-010). */
export function ImageMessage({
  chatId,
  message,
  time,
  isMine,
  partnerName,
  position,
  status,
  failureReason,
  onPressFailed,
  onPress,
  menuOptions,
  onLongPress,
  onMenuAction,
  leading,
}: ImageMessageProps) {
  const sessionImage = useMessageImage(chatId, message.id);
  const state = sessionImage.status ?? 'thumbnail';

  return (
    <ImageBubble
      thumbnail={message.image.thumbnail}
      width={message.image.width}
      height={message.image.height}
      caption={message.text}
      time={time}
      isMine={isMine}
      authorName={spokenAuthor(isMine, partnerName)}
      position={position}
      status={status}
      state={state}
      fullImage={sessionImage.uri}
      onFullImageError={sessionImage.markBroken}
      failureReason={failureReason}
      onPressFailed={onPressFailed}
      menuOptions={menuOptions}
      onLongPress={onLongPress}
      onMenuAction={onMenuAction}
      leading={leading}
      onPress={() =>
        onPress(
          {
            id: message.id,
            caption: message.text,
            isMine,
            authorName: partnerName,
            createdAt: message.createdAt,
          },
          sessionImage.status,
        )
      }
    />
  );
}
