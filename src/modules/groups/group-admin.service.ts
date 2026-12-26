import { get, ref, update } from 'firebase/database';
import { db } from '../../config/firebase';
import { AppError, isPermissionDenied } from '../../lib/errors';
import {
  activeUidsExcept,
  canPromote,
  canRemove,
  isActiveAdmin,
  NOT_ADMIN_MESSAGE,
  planMembersToAdd,
} from '../../lib/group-admin';
import { GROUP_LIMIT_MESSAGE } from '../../lib/new-group';
import { withTimeout } from '../../lib/timeout';
import type { ChatMember } from './group.schema';
import {
  GROUP_READ_TIMEOUT_MS,
  newPushKey,
  readMembersNow,
} from './group.service';
import {
  buildAddMembersUpdate,
  buildPromoteMemberUpdate,
  buildRemoveMemberUpdate,
  buildRenameGroupUpdate,
  type NewGroupMember,
} from './group.writes';

/** `unchanged`: a ação já não tinha efeito (S-GRP-1, S-GRP-8, §9); sem erro. */
export type AdminWriteResult = { kind: 'saved'; count: number } | {
  kind: 'unchanged';
};

const notAdmin = () => new AppError('not-group-admin', NOT_ADMIN_MESSAGE);

/**
 * Corrida das ações de administrador ("Corridas do STEP-GRP-05"): lê os
 * membros agora, confere que sou administrador ativo (BR-GRP-017) e grava o
 * mapa de `build`. Se as regras negam, relê e decide de novo uma vez (o alvo
 * pode ter saído, ou eu posso ter sido removido); a segunda recusa propaga.
 */
async function writeAsAdmin(
  myUid: string,
  groupId: string,
  build: (
    members: readonly ChatMember[],
  ) => Promise<{ changes: Record<string, unknown>; count: number } | null>,
): Promise<AdminWriteResult> {
  for (const attempt of [1, 2]) {
    const members = await readMembersNow(groupId);
    if (members === null || !isActiveAdmin(members, myUid)) {
      throw notAdmin();
    }
    const plan = await build(members);
    if (plan === null) {
      return { kind: 'unchanged' };
    }
    try {
      await update(ref(db), plan.changes);
      return { kind: 'saved', count: plan.count };
    } catch (error) {
      if (!isPermissionDenied(error) || attempt === 2) {
        throw error;
      }
    }
  }
  throw new AppError('unexpected', 'Ocorreu um erro inesperado.');
}

const messageId = (groupId: string) => newPushKey(`messages/${groupId}`);

async function readGroupName(groupId: string): Promise<string | null> {
  const snapshot = await withTimeout(
    get(ref(db, `chats/${groupId}/name`)),
    GROUP_READ_TIMEOUT_MS,
  );
  const value: unknown = snapshot.val();
  return typeof value === 'string' ? value : null;
}

/**
 * Adiciona ou readmite contatos (W21, FR-GRP-002). Quem já virou membro
 * ativo fica de fora sem erro; passar de 20 ativos é recusado (BR-GRP-001).
 * `count` = quantos foram adicionados de fato.
 */
export function addGroupMembers(
  myUid: string,
  groupId: string,
  people: readonly NewGroupMember[],
): Promise<AdminWriteResult> {
  return writeAsAdmin(myUid, groupId, async members => {
    const { toAdd, isOverLimit } = planMembersToAdd(members, people);
    if (toAdd.length === 0) {
      return null;
    }
    if (isOverLimit) {
      throw new AppError('validation', GROUP_LIMIT_MESSAGE);
    }
    const groupName = await readGroupName(groupId);
    if (groupName === null) {
      throw new AppError('unexpected', 'Ocorreu um erro inesperado.');
    }
    return {
      count: toAdd.length,
      changes: buildAddMembersUpdate({
        groupId,
        myUid,
        groupName,
        people: toAdd.map(person => ({
          ...person,
          messageId: messageId(groupId),
        })),
        otherActiveUids: activeUidsExcept(members, [myUid]),
      }),
    };
  });
}

/** Remove um membro (W22, BR-GRP-016); quem já saiu: sem efeito (S-GRP-8). */
export function removeGroupMember(
  myUid: string,
  groupId: string,
  targetUid: string,
): Promise<AdminWriteResult> {
  return writeAsAdmin(myUid, groupId, async members =>
    canRemove(members, targetUid) && targetUid !== myUid
      ? {
          count: 1,
          changes: buildRemoveMemberUpdate({
            groupId,
            messageId: messageId(groupId),
            myUid,
            targetUid,
            otherActiveUids: activeUidsExcept(members, [myUid, targetUid]),
          }),
        }
      : null,
  );
}

/** Promove a administrador (W25, BR-GRP-012); já admin ou saiu: sem efeito (S-GRP-1). */
export function promoteGroupMember(
  myUid: string,
  groupId: string,
  targetUid: string,
): Promise<AdminWriteResult> {
  return writeAsAdmin(myUid, groupId, async members =>
    canPromote(members, targetUid)
      ? {
          count: 1,
          changes: buildPromoteMemberUpdate({
            groupId,
            messageId: messageId(groupId),
            myUid,
            targetUid,
            otherActiveUids: activeUidsExcept(members, [myUid, targetUid]),
          }),
        }
      : null,
  );
}

/**
 * Renomeia (W24, FR-GRP-006). `name` já validado e sem espaços nas pontas;
 * igual ao nome atual (outro administrador já renomeou assim): sem efeito.
 */
export function renameGroup(
  myUid: string,
  groupId: string,
  name: string,
): Promise<AdminWriteResult> {
  return writeAsAdmin(myUid, groupId, async members =>
    (await readGroupName(groupId)) === name
      ? null
      : {
          count: 1,
          changes: buildRenameGroupUpdate({
            groupId,
            messageId: messageId(groupId),
            myUid,
            name,
            otherActiveUids: activeUidsExcept(members, [myUid]),
          }),
        },
  );
}
