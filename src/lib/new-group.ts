// Regras do fluxo "Novo grupo" (STEP-GRP-04, FR-GRP-001, screens.md §26.2–§26.3).

import { GROUP_NAME_MAX_LENGTH } from '../modules/groups/group.schema';

/** Pelo menos 2 contatos: com o criador, 3 membros (BR-GRP-001). */
export const MIN_SELECTED_CONTACTS = 2;

/** No máximo 19 contatos: com o criador, 20 membros (BR-GRP-001, Q17 = A). */
export const MAX_SELECTED_CONTACTS = 19;

export const GROUP_LIMIT_MESSAGE = 'Um grupo pode ter no máximo 20 membros.';
export const SELECTION_HINT = 'Escolha pelo menos 2 contatos.';
export const CREATE_GROUP_FAILED_MESSAGE =
  'Não foi possível criar o grupo. Tente de novo.';

/** "Contatos insuficientes" (P-GRP-D7 = A). */
export const NOT_ENOUGH_CONTACTS = {
  title: 'Contatos insuficientes',
  description: 'Para criar um grupo, você precisa de pelo menos 2 contatos.',
};

export type SelectionChange = {
  selected: string[];
  /** O toque tentou marcar além do limite: nada mudou (Snackbar do limite). */
  isOverLimit: boolean;
};

/**
 * Marca ou desmarca um contato. O marcado entra no fim (ordem dos chips).
 * Com `limit` marcados (19 na criação; 20 − ativos ao adicionar, §29.5),
 * marcar mais um não muda nada e avisa do limite.
 */
export function toggleSelected(
  selected: readonly string[],
  contactUid: string,
  limit: number = MAX_SELECTED_CONTACTS,
): SelectionChange {
  if (selected.includes(contactUid)) {
    return {
      selected: selected.filter(selectedUid => selectedUid !== contactUid),
      isOverLimit: false,
    };
  }
  if (selected.length >= limit) {
    return { selected: [...selected], isOverLimit: true };
  }
  return { selected: [...selected, contactUid], isOverLimit: false };
}

/** "Avançar" só com 2 ou mais contatos (D26). */
export const canAdvance = (selectedCount: number): boolean =>
  selectedCount >= MIN_SELECTED_CONTACTS;

/** Linha de ajuda: "Escolha pelo menos 2 contatos." ou "{n} de 19 selecionados". */
export function selectionHelpText(selectedCount: number): string {
  return canAdvance(selectedCount)
    ? `${selectedCount} de ${MAX_SELECTED_CONTACTS} selecionados`
    : SELECTION_HINT;
}

/** Só os escolhidos que ainda são contatos (um contato pode sair com a tela aberta). */
export function keepContacts(
  selected: readonly string[],
  contactUids: ReadonlySet<string>,
): string[] {
  return selected.filter(selectedUid => contactUids.has(selectedUid));
}

/** Contador "{n}/60", sem contar os espaços nas pontas. */
export function nameCounter(name: string): string {
  return `${name.trim().length}/${GROUP_NAME_MAX_LENGTH}`;
}

/** "Membros: {n} (você e mais {n−1})", contando o criador. */
export function membersLine(selectedCount: number): string {
  return `Membros: ${selectedCount + 1} (você e mais ${selectedCount})`;
}
