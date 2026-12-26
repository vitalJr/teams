// Dados do grupo e sair (STEP-GRP-04, FR-GRP-003, BR-GRP-005, screens.md §26.5–§26.6).

export const GROUP_INFO_LABEL = 'Dados do grupo';
export const LEAVE_GROUP_LABEL = 'Sair do grupo';
export const OPEN_GROUP_INFO_HINT = 'Abre os dados do grupo.';
export const ADMIN_LABEL = 'Administrador';
export const ME_LABEL = 'Você';
export const LEFT_GROUP_DONE_MESSAGE = 'Você saiu do grupo.';
export const LEAVE_GROUP_FAILED_MESSAGE =
  'Não foi possível sair do grupo. Tente de novo.';

/** O que a regra de saída precisa saber de cada entrada de `chatMembers`. */
export type MemberRecord = {
  id: string;
  role: 'admin' | 'member';
  joinedAt: number;
  leftAt?: number;
};

const isActive = (member: MemberRecord) => member.leftAt === undefined;

/** O mais antigo: menor `joinedAt`; empate pelo uid, para todos os aparelhos escolherem o mesmo. */
const byJoinedAt = (first: MemberRecord, second: MemberRecord) =>
  first.joinedAt - second.joinedAt || first.id.localeCompare(second.id);

/**
 * O que acontece quando eu saio (FR-GRP-003, BR-GRP-005, W23):
 * - `lastMember`: sou o único ativo; o grupo é encerrado;
 * - `lastAdmin`: sou o único administrador ativo; o membro ativo mais antigo
 *   vira administrador na mesma operação;
 * - `member`: nada além da minha saída.
 */
export type LeaveOutcome =
  | { kind: 'member' }
  | { kind: 'lastAdmin'; nextAdminUid: string }
  | { kind: 'lastMember' };

export function leaveOutcome(
  members: readonly MemberRecord[],
  myUid: string,
): LeaveOutcome {
  const others = members.filter(
    member => member.id !== myUid && isActive(member),
  );
  const oldest = [...others].sort(byJoinedAt)[0];
  if (oldest === undefined) {
    return { kind: 'lastMember' };
  }
  const me = members.find(member => member.id === myUid);
  const isOnlyAdmin =
    me?.role === 'admin' && !others.some(member => member.role === 'admin');
  return isOnlyAdmin
    ? { kind: 'lastAdmin', nextAdminUid: oldest.id }
    : { kind: 'member' };
}

/** Os outros membros ativos (destinatários das prévias do W23). */
export function otherActiveUids(
  members: readonly MemberRecord[],
  myUid: string,
): string[] {
  return members
    .filter(member => member.id !== myUid && isActive(member))
    .map(member => member.id);
}

/** Título e mensagem do `Alert` de saída (P-GRP-D6 = A). */
export function leaveConfirmation(
  groupName: string,
  outcome: LeaveOutcome,
  nameOf: (memberUid: string) => string,
): { title: string; message: string } {
  const title = `Sair do grupo ${groupName}?`;
  const stopsReceiving = 'Você deixará de receber as mensagens deste grupo.';
  switch (outcome.kind) {
    case 'lastMember':
      return {
        title,
        message: 'Você é o último membro. O grupo será encerrado.',
      };
    case 'lastAdmin':
      return {
        title,
        message: `${stopsReceiving} ${nameOf(
          outcome.nextAdminUid,
        )} passará a ser administrador.`,
      };
    case 'member':
      return { title, message: stopsReceiving };
  }
}

/** Linha da lista de membros de Dados do grupo. */
export type MemberRow = {
  id: string;
  name: string;
  isAdmin: boolean;
  isMe: boolean;
};

/**
 * Membros ativos para Dados do grupo (D50): eu primeiro, como "Você"; os
 * outros em ordem alfabética pelo nome exibido.
 */
export function groupInfoRows(
  members: readonly MemberRecord[],
  myUid: string,
  nameOf: (memberUid: string) => string,
): MemberRow[] {
  const rows = members.filter(isActive).map(member => ({
    id: member.id,
    name: member.id === myUid ? ME_LABEL : nameOf(member.id),
    isAdmin: member.role === 'admin',
    isMe: member.id === myUid,
  }));
  const me = rows.filter(row => row.isMe);
  const others = rows
    .filter(row => !row.isMe)
    .sort((firstRow, secondRow) =>
      firstRow.name.localeCompare(secondRow.name, 'pt-BR'),
    );
  return [...me, ...others];
}

/** Rótulo lido da linha: "{nome}" ou "{nome}, administrador". */
export const memberRowLabel = (row: Pick<MemberRow, 'name' | 'isAdmin'>) =>
  row.isAdmin ? `${row.name}, administrador` : row.name;
