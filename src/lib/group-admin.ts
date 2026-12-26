// Administrar o grupo (STEP-GRP-05, FR-GRP-002, FR-GRP-006, FR-GRP-007,
// BR-GRP-001, BR-GRP-012, BR-GRP-016 a 018, screens.md §29).

import {
  writeIfConnected,
  type ConnectedWriteResult,
} from './connected-write';
import { AppError, OFFLINE_MESSAGE } from './errors';
import type { MemberRecord } from './group-info';

/** Máximo de membros ativos, contando todos (BR-GRP-001, Q17 = A). */
export const MAX_GROUP_MEMBERS = 20;

export const NOT_ADMIN_MESSAGE = 'Você não é mais administrador.';
export const MEMBER_REMOVED_MESSAGE = 'Membro removido.';
export const GROUP_RENAMED_MESSAGE = 'Nome do grupo atualizado.';
export const ADD_MEMBERS_FAILED_MESSAGE =
  'Não foi possível adicionar os membros. Tente de novo.';
export const REMOVE_MEMBER_FAILED_MESSAGE =
  'Não foi possível remover o membro. Tente de novo.';
export const RENAME_GROUP_FAILED_MESSAGE =
  'Não foi possível renomear o grupo. Tente de novo.';

export const ADD_MEMBERS_LABEL = 'Adicionar membros';
export const RENAME_GROUP_LABEL = 'Renomear grupo';
export const RENAME_GROUP_HINT = 'Abre a edição do nome.';
export const MEMBER_OPTIONS_HINT = 'Abre as opções do membro.';
export const UNCHANGED_NAME_HINT = 'Altere o nome para salvar.';
export const ADD_SELECTION_HINT = 'Escolha pelo menos 1 contato.';
export const NEW_MEMBERS_NOTICE =
  'Os novos membros verão só as mensagens a partir da entrada.';
export const NO_CONTACTS_TO_ADD = {
  title: 'Nenhum contato para adicionar',
  description: 'Só aparecem aqui seus contatos que ainda não estão no grupo.',
};

export const membersAddedMessage = (addedCount: number) =>
  addedCount === 1
    ? 'Membro adicionado.'
    : `${addedCount} membros adicionados.`;
export const promotedMessage = (name: string) =>
  `${name} agora é administrador.`;
export const promoteFailedMessage = (name: string) =>
  `Não foi possível tornar ${name} administrador. Tente de novo.`;

const isActive = (member: MemberRecord) => member.leftAt === undefined;

/** Sou administrador ativo? (BR-GRP-017: vale o estado lido agora). */
export function isActiveAdmin(
  members: readonly MemberRecord[] | null | undefined,
  uid: string,
): boolean {
  const me = members?.find(member => member.id === uid);
  return me !== undefined && isActive(me) && me.role === 'admin';
}

/** Quantos membros ativos, eu incluído. */
export const activeMemberCount = (members: readonly MemberRecord[]) =>
  members.filter(isActive).length;

/** Vagas para adicionar: 20 − ativos (nunca negativo). */
export const remainingSlots = (activeCount: number) =>
  Math.max(0, MAX_GROUP_MEMBERS - activeCount);

/** Ajuda de Adicionar membros: "Escolha quem adicionar." ou "{n} de {k} selecionados". */
export function addSelectionHelpText(
  selectedCount: number,
  slots: number,
): string {
  return selectedCount === 0
    ? 'Escolha quem adicionar.'
    : `${selectedCount} de ${slots} selecionados`;
}

export type MemberAction = 'profile' | 'promote' | 'remove';

/**
 * Itens da folha do membro, na ordem do screens.md §29.2: "Ver perfil" (só
 * contato), "Tornar administrador" (só administrador vendo um membro ativo
 * que não é administrador, BR-GRP-012) e "Remover do grupo" (só administrador).
 */
export function memberActions({
  isViewerAdmin,
  isContact,
  member,
}: {
  isViewerAdmin: boolean;
  isContact: boolean;
  member: Pick<MemberRecord, 'role' | 'leftAt'>;
}): MemberAction[] {
  const actions: MemberAction[] = isContact ? ['profile'] : [];
  if (!isViewerAdmin) {
    return actions;
  }
  if (member.role !== 'admin' && member.leftAt === undefined) {
    actions.push('promote');
  }
  actions.push('remove');
  return actions;
}

export const promoteConfirmation = (name: string) => ({
  title: `Tornar ${name} administrador?`,
  message: `${name} poderá adicionar e remover membros, renomear o grupo e tornar outros administradores. Isso não pode ser desfeito.`,
});

export const removeConfirmation = (name: string) => ({
  title: `Remover ${name} do grupo?`,
  message: `${name} deixará de receber as mensagens deste grupo.`,
});

/** "Salvar" só com um nome (sem espaços nas pontas) diferente do atual (FR-GRP-006). */
export const hasGroupNameChange = (draft: string, currentName: string) =>
  draft.trim() !== currentName;

/**
 * O que adicionar agora (W21): só quem não é membro ativo (§9 "sem efeito");
 * `isOverLimit` quando passaria de 20 ativos (BR-GRP-001, só no app, BR-GRP-010).
 */
export function planMembersToAdd<T extends { uid: string }>(
  members: readonly MemberRecord[],
  chosen: readonly T[],
): { toAdd: T[]; isOverLimit: boolean } {
  const activeUids = new Set(
    members.filter(isActive).map(member => member.id),
  );
  const toAdd = chosen.filter(person => !activeUids.has(person.uid));
  return {
    toAdd,
    isOverLimit: activeUids.size + toAdd.length > MAX_GROUP_MEMBERS,
  };
}

/** Remover só tem efeito se o alvo ainda está ativo (S-GRP-8, Q-DM-12 = A). */
export function canRemove(
  members: readonly MemberRecord[],
  targetUid: string,
): boolean {
  const target = members.find(member => member.id === targetUid);
  return target !== undefined && isActive(target);
}

/** Promover só tem efeito com o alvo ativo e ainda `member` (S-GRP-1). */
export function canPromote(
  members: readonly MemberRecord[],
  targetUid: string,
): boolean {
  const target = members.find(member => member.id === targetUid);
  return target !== undefined && isActive(target) && target.role === 'member';
}

/** Os membros ativos fora de `excludedUids` (destinatários das prévias). */
export function activeUidsExcept(
  members: readonly MemberRecord[],
  excludedUids: readonly string[],
): string[] {
  return members
    .filter(member => isActive(member) && !excludedUids.includes(member.id))
    .map(member => member.id);
}

/** Resultado de uma ação de administrador, já pronto para a tela decidir o aviso. */
export type AdminActionOutcome =
  | { kind: 'saved'; count: number }
  | { kind: 'unchanged' }
  | { kind: 'offline' }
  /**
   * 10 s sem resposta: a gravação continua na fila e pode valer depois, então
   * não é falha; o resultado real chega mais tarde (`onLateOutcome`).
   */
  | { kind: 'timeout' }
  | { kind: 'notAdmin' }
  /** `message`: só quando o motivo tem texto próprio (ex.: limite de 20). */
  | { kind: 'failed'; message?: string };

/**
 * Junta o resultado de `writeIfConnected` com o que a gravação devolveu ou
 * lançou: perder o papel vira `notAdmin` (BR-GRP-017); 10 s sem resposta
 * vira `timeout` (ainda na fila); outra recusa vira `failed` (BR-GRP-018).
 */
export function toAdminOutcome(
  writeResult: ConnectedWriteResult,
  written: { kind: 'saved'; count: number } | { kind: 'unchanged' } | undefined,
  error: unknown,
): AdminActionOutcome {
  if (writeResult === 'offline') {
    return { kind: 'offline' };
  }
  if (writeResult === 'timeout') {
    return { kind: 'timeout' };
  }
  if (writeResult === 'saved' && written !== undefined) {
    return written;
  }
  if (writeResult === 'failed' && error instanceof AppError) {
    if (error.code === 'not-group-admin') {
      return { kind: 'notAdmin' };
    }
    if (error.code === 'validation') {
      return { kind: 'failed', message: error.message };
    }
  }
  return { kind: 'failed' };
}

export type AdminNotice = {
  message: string;
  icon: 'checkmark-circle-outline' | 'alert-circle-outline' | 'cloud-offline-outline';
};

/**
 * Snackbar de uma ação de administrador (BR-GRP-018, screens.md §29.3):
 * `success` recebe quantos tiveram efeito; `unchanged` não mostra nada;
 * `timeout` é dito como falta de conexão, sem afirmar que falhou.
 */
export function adminNotice(
  outcome: AdminActionOutcome,
  texts: { success: (count: number) => string; failure: string },
): AdminNotice | null {
  switch (outcome.kind) {
    case 'saved':
      return {
        message: texts.success(outcome.count),
        icon: 'checkmark-circle-outline',
      };
    case 'unchanged':
      return null;
    case 'offline':
    case 'timeout':
      return { message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' };
    case 'notAdmin':
      return { message: NOT_ADMIN_MESSAGE, icon: 'alert-circle-outline' };
    case 'failed':
      return {
        message: outcome.message ?? texts.failure,
        icon: 'alert-circle-outline',
      };
  }
}

/** Resultado real de uma ação que passou do limite (aplicada ou negada depois). */
export type LateOutcomeHandler = (outcome: AdminActionOutcome) => void;

type WrittenResult = { kind: 'saved'; count: number } | { kind: 'unchanged' };

/**
 * Ação de administrador com conexão exigida no toque e limite de tempo.
 * Passado o limite, a gravação continua na fila: devolve `timeout` e, quando
 * ela de fato termina, `onLateOutcome` recebe o resultado real (BR-GRP-018:
 * a tela nunca diz que falhou algo que ainda pode valer).
 */
export async function runAdminAction({
  isConnected,
  action,
  timeoutMs,
  onLateOutcome,
}: {
  isConnected: boolean;
  action: () => Promise<WrittenResult>;
  timeoutMs: number;
  onLateOutcome?: LateOutcomeHandler;
}): Promise<AdminActionOutcome> {
  let written: WrittenResult | undefined;
  let failure: unknown;
  let hasTimedOut = false;
  let settledOutcome: AdminActionOutcome | undefined;
  const writeResult = await writeIfConnected({
    isConnected,
    write: async () => {
      try {
        written = await action();
      } catch (error) {
        failure = error;
        throw error;
      }
    },
    timeoutMs,
    onSettled: isSaved => {
      settledOutcome = toAdminOutcome(
        isSaved ? 'saved' : 'failed',
        written,
        failure,
      );
      if (hasTimedOut) {
        onLateOutcome?.(settledOutcome);
      }
    },
  });
  if (writeResult === 'timeout') {
    hasTimedOut = true;
    // Terminou entre o limite e esta linha: avisa já.
    if (settledOutcome !== undefined) {
      onLateOutcome?.(settledOutcome);
    }
  }
  return toAdminOutcome(writeResult, written, failure);
}
