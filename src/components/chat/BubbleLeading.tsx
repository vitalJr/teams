import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { sizes, spacing } from '../theme';
import { Avatar } from '../ui';
import { SenderLabel } from './SenderLabel';

/**
 * O que vai à esquerda do balão de outro membro no grupo (D24, D44): o nome
 * acima do primeiro da sequência e o avatar ao lado do último (espaço nos outros).
 */
export type BubbleLeading = {
  /** Só no primeiro balão da sequência. */
  senderName?: string;
  /** Só no último balão da sequência; sem ele, o espaço de 28. */
  avatar?: { name: string; uid: string; photo?: string; isDeleted?: boolean };
};

type LeadingRowProps = {
  leading: BubbleLeading;
  startsGroup: boolean;
  children: ReactNode;
};

/** Linha do balão de outro membro do grupo, com o nome e o avatar escondidos do leitor de tela. */
export function LeadingRow({
  leading,
  startsGroup,
  children,
}: LeadingRowProps) {
  return (
    <View style={startsGroup ? styles.groupStart : styles.groupContinues}>
      {leading.senderName !== undefined && (
        <SenderLabel name={leading.senderName} />
      )}
      <View style={styles.row}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.avatarSlot}
        >
          {leading.avatar !== undefined && (
            <Avatar
              name={leading.avatar.name}
              uid={leading.avatar.uid}
              photo={leading.avatar.photo}
              isDeleted={leading.avatar.isDeleted}
              size="xs"
            />
          )}
        </View>
        <View style={styles.content}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupStart: { marginTop: spacing.sm },
  groupContinues: { marginTop: spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.ms },
  avatarSlot: { width: sizes.avatar.xs },
  content: { flex: 1, alignItems: 'flex-start' },
});
