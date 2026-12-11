import React from 'react';
import { formatListDate, formatSpokenListDate } from '../../lib/dates';
import { conversationPreview } from '../../lib/format';
import { Avatar, ListItem } from '../ui';

type ConversationListItemProps = {
  name: string;
  peerUid: string;
  lastMessage: { type: string; text: string; senderUid: string };
  updatedAt: number;
  myUid: string;
  now: number;
  onPress: () => void;
};

/** Item da aba Conversas: avatar, nome, data da última mensagem e prévia. */
export function ConversationListItem({
  name,
  peerUid,
  lastMessage,
  updatedAt,
  myUid,
  now,
  onPress,
}: ConversationListItemProps) {
  const preview = conversationPreview(lastMessage, myUid);
  const spokenDate = formatSpokenListDate(updatedAt, now);

  return (
    <ListItem
      leading={<Avatar name={name} uid={peerUid} />}
      title={name}
      meta={formatListDate(updatedAt, now)}
      subtitle={preview}
      accessibilityLabel={`${name}, ${preview}, ${spokenDate}`}
      onPress={onPress}
    />
  );
}
