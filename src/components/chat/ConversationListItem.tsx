import React from 'react';
import { formatListDate, formatSpokenListDate } from '../../lib/dates';
import {
  conversationAccessibilityLabel,
  conversationPreview,
} from '../../lib/format';
import { Avatar, Badge, ListItem } from '../ui';

type ConversationListItemProps = {
  name: string;
  peerUid: string;
  /** Foto do perfil público do contato (STEP-PRF-02); sem ela, iniciais. */
  photo?: string;
  lastMessage: { type: string; text: string; senderUid: string };
  updatedAt: number;
  unreadCount: number;
  myUid: string;
  now: number;
  onPress: () => void;
};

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
}: ConversationListItemProps) {
  const preview = conversationPreview(lastMessage, myUid);
  const label = conversationAccessibilityLabel({
    name,
    unreadCount,
    preview: preview.spokenText,
    spokenDate: formatSpokenListDate(updatedAt, now),
  });

  return (
    <ListItem
      leading={<Avatar name={name} uid={peerUid} photo={photo} />}
      title={name}
      meta={formatListDate(updatedAt, now)}
      subtitle={preview.text}
      subtitleIcon={preview.icon}
      trailing={unreadCount > 0 ? <Badge count={unreadCount} /> : undefined}
      isUnread={unreadCount > 0}
      accessibilityLabel={label}
      onPress={onPress}
    />
  );
}
