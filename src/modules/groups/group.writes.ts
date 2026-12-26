// Mapas de `update()` dos STEP-GRP-04 e 05 (write-sets W20 a W25 e a parte
// de grupos do W2). Sem imports de valor relativos: os testes das regras importam este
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
  Object.assign(
    changes,
    systemPreviews({ groupId, messageId, myUid, otherUids: otherActiveUids }),
  );
  return changes;
}

/**
 * Prévia P(m) campo a campo no meu resumo (0 não lidas) e no de cada um de
 * `otherUids` (+1 não lida). Campo a campo para não apagar `clearedAt` e
 * `archivedAt`; o `unreadCount` meu evita que um resumo ausente seja negado.
 */
function systemPreviews({
  groupId,
  messageId,
  myUid,
  otherUids,
}: {
  groupId: string;
  messageId: string;
  myUid: string;
  otherUids: readonly string[];
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  const preview = (owner: string) => {
    for (const [field, value] of Object.entries(
      systemPreview(messageId, myUid),
    )) {
      changes[`conversations/${owner}/${groupId}/${field}`] = value;
    }
  };
  preview(myUid);
  changes[`conversations/${myUid}/${groupId}/unreadCount`] = 0;
  for (const memberUid of otherUids) {
    preview(memberUid);
    changes[`conversations/${memberUid}/${groupId}/unreadCount`] = increment(1);
  }
  return changes;
}

const systemMessage = (
  myUid: string,
  event: 'memberAdded' | 'memberRemoved' | 'adminPromoted',
  targetUid: string,
) => ({
  senderUid: myUid,
  type: 'system',
  event,
  targetUid,
  createdAt: serverTimestamp(),
});

/** Uma pessoa a adicionar (W21), com o id da sua mensagem `memberAdded`. */
export type MemberToAdd = NewGroupMember & { messageId: string };

export type AddMembersInput = {
  groupId: string;
  myUid: string;
  /** `chats/{g}/name` atual: vai no resumo de cada novo membro. */
  groupName: string;
  /** Ao menos uma pessoa; nenhuma já ativa (a regra negaria). */
  people: readonly MemberToAdd[];
  /** Os outros membros ativos de antes (sem mim nem os novos). */
  otherActiveUids: readonly string[];
};

/**
 * W21 — adicionar ou readmitir (FR-GRP-002, BR-GRP-013): para cada pessoa,
 * a entrada inteira (substitui a antiga: novo `joinedAt`, sem `leftAt`, papel
 * `member`) e a mensagem `memberAdded`; as prévias de todos apontam para a
 * última mensagem; o resumo de cada novo membro leva o nome do grupo.
 */
export function buildAddMembersUpdate(
  input: AddMembersInput,
): Record<string, unknown> {
  const { groupId, myUid, groupName, people, otherActiveUids } = input;
  const lastPerson = people[people.length - 1];
  if (lastPerson === undefined) {
    return {};
  }
  const changes: Record<string, unknown> = {};
  for (const person of people) {
    changes[`chatMembers/${groupId}/${person.uid}`] = {
      role: 'member',
      joinedAt: serverTimestamp(),
      ...withName(person.name),
    };
    changes[`messages/${groupId}/${person.messageId}`] = systemMessage(
      myUid,
      'memberAdded',
      person.uid,
    );
  }
  Object.assign(
    changes,
    systemPreviews({
      groupId,
      messageId: lastPerson.messageId,
      myUid,
      otherUids: [...otherActiveUids, ...people.map(person => person.uid)],
    }),
  );
  for (const person of people) {
    changes[`conversations/${person.uid}/${groupId}/name`] = groupName;
  }
  return changes;
}

export type TargetedChangeInput = {
  groupId: string;
  messageId: string;
  myUid: string;
  targetUid: string;
  /** Os outros membros ativos, sem mim e sem o alvo. */
  otherActiveUids: readonly string[];
};

/**
 * W22 — remover (FR-GRP-002, BR-GRP-016): `leftAt` do alvo, a mensagem
 * `memberRemoved` e as prévias; o removido recebe a da própria remoção.
 */
export function buildRemoveMemberUpdate(
  input: TargetedChangeInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, targetUid, otherActiveUids } = input;
  return {
    [`chatMembers/${groupId}/${targetUid}/leftAt`]: serverTimestamp(),
    [`messages/${groupId}/${messageId}`]: systemMessage(
      myUid,
      'memberRemoved',
      targetUid,
    ),
    ...systemPreviews({
      groupId,
      messageId,
      myUid,
      otherUids: [...otherActiveUids, targetUid],
    }),
  };
}

/** W25 — promover (FR-GRP-007, BR-GRP-012): `member` → `admin` e `adminPromoted`. */
export function buildPromoteMemberUpdate(
  input: TargetedChangeInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, targetUid, otherActiveUids } = input;
  return {
    [`chatMembers/${groupId}/${targetUid}/role`]: 'admin',
    [`messages/${groupId}/${messageId}`]: systemMessage(
      myUid,
      'adminPromoted',
      targetUid,
    ),
    ...systemPreviews({
      groupId,
      messageId,
      myUid,
      otherUids: [...otherActiveUids, targetUid],
    }),
  };
}

export type RenameGroupInput = {
  groupId: string;
  messageId: string;
  myUid: string;
  /** Já sem espaços nas pontas (1 a 60) e diferente do atual. */
  name: string;
  /** Os outros membros ativos (sem mim). */
  otherActiveUids: readonly string[];
};

/**
 * W24 — renomear (FR-GRP-006, BR-GRP-008): o nome em `chats`, a mensagem
 * `groupRenamed` com o nome e o nome e a prévia no resumo de cada ativo.
 */
export function buildRenameGroupUpdate(
  input: RenameGroupInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, name, otherActiveUids } = input;
  const changes: Record<string, unknown> = {
    [`chats/${groupId}/name`]: name,
    [`messages/${groupId}/${messageId}`]: {
      senderUid: myUid,
      type: 'system',
      event: 'groupRenamed',
      name,
      createdAt: serverTimestamp(),
    },
    ...systemPreviews({
      groupId,
      messageId,
      myUid,
      otherUids: otherActiveUids,
    }),
  };
  for (const memberUid of [myUid, ...otherActiveUids]) {
    changes[`conversations/${memberUid}/${groupId}/name`] = name;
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
