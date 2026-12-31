import React from 'react';
import { withMentionSuffix } from '../../lib/mentions';
import { formatListDate, formatSpokenListDate } from '../../lib/dates';
import {
  conversationAccessibilityLabel,
  conversationPreview,
  type MessagePreview,
} from '../../lib/format';
import { withMutedSuffix } from '../../lib/mute';
import { withPinnedSuffix } from '../../lib/pin';
import { typingSpokenText } from '../../lib/typing';
import { Avatar, ListItem, type ListItemAccessibilityAction } from '../ui';
import { ConversationRowMarks } from './ConversationRowMarks';

type ConversationListItemProps = {
  name: string;
  /** Cor do avatar: o uid do contato ou o id do grupo (BR-GRP-009). */
  peerUid: string;
  /** Foto do perfil público do contato (STEP-PRF-02); sem ela, iniciais. */
  photo?: string;
  /** `isHidden`: apaguei a última para mim; a linha fica vazia (screens.md §24.4). */
  lastMessage: {
    type: string;
    text: string;
    senderUid: string;
    isHidden?: boolean;
  };
  updatedAt: number;
  unreadCount: number;
  myUid: string;
  now: number;
  onPress: () => void;
  /** Segurar: abre o menu da conversa (screens.md §24.5). */
  onLongPress?: () => void;
  /** As mesmas ações do menu, para o leitor de tela. */
  accessibilityActions?: readonly ListItemAccessibilityAction[];
  /** Prévia já montada (grupo, screens.md §25.6); sem ela, a do 1:1. */
  preview?: MessagePreview;
  /** Nome lido pelo leitor de tela (grupo: "Grupo {nome}"); sem ele, `name`. */
  spokenName?: string;
  /** "digitando…" no lugar da prévia (screens.md §28); data, badge e negrito ficam. */
  typingText?: string;
  /** Conta excluída: avatar genérico (D22, §16.1). */
  isDeleted?: boolean;
  /** Silenciada (FR-MUT-001): sino, contador cinza, data sem destaque e ", silenciada" no rótulo. */
  isMuted?: boolean;
  /** Fixada (FR-PIN-001): alfinete e ", fixada" no rótulo. */
  isPinned?: boolean;
  /** Só grupo: marca "@" e ", menção a você" no rótulo (BR-MEN-007). */
  hasMention?: boolean;
};

const EMPTY_PREVIEW = '\u00A0';

/** Item da aba Conversas: avatar, nome, data, prévia e contador de não lidas. */
export function ConversationListItem({
  name,
  peerUid,
  photo,
  lastMessage,
  updatedAt,
  unreadCount,
  myUid,
  now,
  onPress,
  onLongPress,
  accessibilityActions,
  preview: givenPreview,
  spokenName = name,
  typingText,
  isDeleted = false,
  isMuted = false,
  isPinned = false,
  hasMention = false,
}: ConversationListItemProps) {
  const preview =
    typingText === undefined
      ? givenPreview ?? conversationPreview(lastMessage, myUid)
      : { text: typingText, spokenText: typingSpokenText(typingText) };
  // Ordem dos sufixos do design fase 6 §5: ", menção a você", ", fixada" e ", silenciada".
  const label = withMutedSuffix(
    withPinnedSuffix(
      withMentionSuffix(
        conversationAccessibilityLabel({
          name: spokenName,
          unreadCount,
          preview: preview.spokenText,
          spokenDate: formatSpokenListDate(updatedAt, now),
        }),
        hasMention,
      ),
      isPinned,
    ),
    isMuted,
  );
  const isUnread = unreadCount > 0;

  return (
    <ListItem
      leading={
        <Avatar name={name} uid={peerUid} photo={photo} isDeleted={isDeleted} />
      }
      title={name}
      meta={formatListDate(updatedAt, now)}
      // Espaço sem quebra: a linha vazia mantém a altura do item.
      subtitle={preview.text === '' ? EMPTY_PREVIEW : preview.text}
      subtitleIcon={preview.icon}
      isSubtitleHighlighted={typingText !== undefined}
      isSubtitleItalic={preview.isItalic}
      trailing={
        isUnread || isMuted || isPinned || hasMention ? (
          <ConversationRowMarks
            unreadCount={unreadCount}
            isMuted={isMuted}
            isPinned={isPinned}
            hasMention={hasMention}
          />
        ) : undefined
      }
      isUnread={isUnread}
      isMetaHighlighted={isUnread && !isMuted}
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityActions={accessibilityActions}
    />
  );
}
