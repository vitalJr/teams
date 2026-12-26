// Mapas de `update()` do STEP-GRP-04 (write-sets W20, W23 e a parte de grupos
// do W2). Sem imports de valor relativos: os testes das regras importam este
// arquivo direto no Node (rules-tests/groups-create.rules.test.mts).

import { increment, serverTimestamp } from 'firebase/database';

/** Um contato escolhido; `name` = `publicProfiles/{uid}/name` (= `users/{uid}/name`), se lido. */
export type NewGroupMember = { uid: string; name?: string };

export type CreateGroupInput = {
  groupId: string;
  /** Id da mensagem `groupCreated`. */
  messageId: string;
  myUid: string;
  /** Exatamente `users/{eu}/name` (a regra compara). */
  myName: string;
  /** Nome do grupo já sem espaços nas pontas (1 a 60). */
  name: string;
  members: readonly NewGroupMember[];
};

/** Prévia de mensagem de sistema P(m) (BR-GRP-014): texto vazio, tipo `system`. */
const systemPreview = (messageId: string, senderUid: string) => ({
  lastMessageId: messageId,
  lastMessage: '',
  lastMessageType: 'system',
  lastSenderUid: senderUid,
  updatedAt: serverTimestamp(),
});

/** Sem cópia legível, a entrada fica sem `name` (a regra aceita; BR-PRF-006). */
const withName = (name: string | undefined) =>
  name === undefined || name === '' ? {} : { name };

/**
 * W20 — criar grupo (FR-GRP-001): o grupo, a minha entrada de administrador,
 * a de cada contato, a mensagem `groupCreated` e o resumo de cada membro
 * (o meu com 0 não lidas; os outros com 1), num único `update`.
 */
export function buildCreateGroupUpdate(
  input: CreateGroupInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, myName, name, members } = input;
  const summary = (unreadCount: number) => ({
    ...systemPreview(messageId, myUid),
    unreadCount,
    name,
  });
  const changes: Record<string, unknown> = {
    [`chats/${groupId}`]: {
      name,
      createdAt: serverTimestamp(),
      createdBy: myUid,
    },
    [`chatMembers/${groupId}/${myUid}`]: {
      role: 'admin',
      joinedAt: serverTimestamp(),
      name: myName,
    },
    [`messages/${groupId}/${messageId}`]: {
      senderUid: myUid,
      type: 'system',
      event: 'groupCreated',
      createdAt: serverTimestamp(),
    },
    [`conversations/${myUid}/${groupId}`]: summary(0),
  };
  for (const member of members) {
    changes[`chatMembers/${groupId}/${member.uid}`] = {
      role: 'member',
      joinedAt: serverTimestamp(),
      ...withName(member.name),
    };
    changes[`conversations/${member.uid}/${groupId}`] = summary(1);
  }
  return changes;
}

export type LeaveGroupInput = {
  groupId: string;
  /** Id da mensagem `memberLeft`. */
  messageId: string;
  myUid: string;
  /** Os outros membros ativos (recebem a prévia e +1 não lida). */
  otherActiveUids: readonly string[];
  /** Só quando sou o último administrador: o membro ativo mais antigo. */
  nextAdminUid?: string;
};

/**
 * W23 — sair (FR-GRP-003): a minha saída, a promoção automática (sem
 * mensagem própria, BR-GRP-004), a mensagem `memberLeft` e as prévias. O
 * último membro grava só as próprias linhas e o grupo fica encerrado.
 */
export function buildLeaveGroupUpdate(
  input: LeaveGroupInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, otherActiveUids, nextAdminUid } = input;
  const changes: Record<string, unknown> = {
    [`chatMembers/${groupId}/${myUid}/leftAt`]: serverTimestamp(),
    [`messages/${groupId}/${messageId}`]: {
      senderUid: myUid,
      type: 'system',
      event: 'memberLeft',
      targetUid: myUid,
      createdAt: serverTimestamp(),
    },
  };
  if (nextAdminUid !== undefined) {
    changes[`chatMembers/${groupId}/${nextAdminUid}/role`] = 'admin';
  }
  const preview = (owner: string) => {
    for (const [field, value] of Object.entries(
      systemPreview(messageId, myUid),
    )) {
      changes[`conversations/${owner}/${groupId}/${field}`] = value;
    }
  };
  preview(myUid);
  // Sem isto, um resumo meu ausente (gravado campo a campo) seria negado.
  changes[`conversations/${myUid}/${groupId}/unreadCount`] = 0;
  for (const memberUid of otherActiveUids) {
    preview(memberUid);
    changes[`conversations/${memberUid}/${groupId}/unreadCount`] = increment(1);
  }
  return changes;
}

/**
 * Parte de grupos do W2 (BR-PRF-006): a cópia do meu nome em cada grupo em
 * que estou ativo, para ir no mesmo `update` do nome.
 */
export function groupNameCopiesUpdate(
  myUid: string,
  activeGroupIds: readonly string[],
  name: string,
): Record<string, string> {
  return Object.fromEntries(
    activeGroupIds.map(groupId => [
      `chatMembers/${groupId}/${myUid}/name`,
      name,
    ]),
  );
}
