// Menu da mensagem ao segurar (FR-MSG-001, FR-MSG-004, BR-MSG-007, screens.md §24.1).

/** Itens do menu; "Apagar" escolhe no `Alert` para quem apagar (D56). */
export type MessageMenuOption = 'copy' | 'edit' | 'delete';

export const MESSAGE_MENU_LABELS: Record<MessageMenuOption, string> = {
  copy: 'Copiar',
  edit: 'Editar',
  delete: 'Apagar',
};

/**
 * Texto do item no menu e no leitor de tela. Na mensagem de sistema só existe
 * apagar para mim, então o item já diz isso (BR-MSG-007).
 */
export function menuOptionLabel(
  option: MessageMenuOption,
  messageType: string,
): string {
  return option === 'delete' && messageType === 'system'
    ? 'Apagar para mim'
    : MESSAGE_MENU_LABELS[option];
}

/** O mínimo de uma mensagem do chat para montar o menu. */
export type MenuMessage = {
  type: string;
  text: string;
  /** Imagem válida; sem ela, o balão mostra "não suportada". */
  image?: unknown;
  /** Minha ainda sem confirmação ("enviando" ou "falhou"). */
  delivery?: unknown;
  /** Apagada para todos (W15): só "Apagar" (para mim), §30.3. */
  deletedAt?: number;
};

/**
 * Texto copiado: a mensagem de texto ou a legenda inteira (BR-MSG-011);
 * `null` quando não há o que copiar (imagem sem legenda, tipo desconhecido).
 */
export function copyableText(message: MenuMessage): string | null {
  if (message.deletedAt !== undefined) {
    return null;
  }
  const isText = message.type === 'text';
  const isImage = message.type === 'image' && message.image !== undefined;
  return (isText || isImage) && message.text !== '' ? message.text : null;
}

/**
 * Itens do menu, na ordem do design. Só mensagens enviadas têm menu: a
 * "enviando" não tem e a "falhou" usa o menu do DLV (lista vazia).
 * `canDelete`: falso enquanto o resumo da conversa não foi lido, para o W16
 * não sair sem a marca da última (BR-MSG-009).
 * `canEdit`: a mensagem é editável agora (`canEditMessage`, BR-MSG-001).
 */
export function messageMenuOptions(
  message: MenuMessage,
  { canDelete, canEdit = false }: { canDelete: boolean; canEdit?: boolean },
): MessageMenuOption[] {
  if (message.delivery !== undefined) {
    return [];
  }
  const isDeleted = message.deletedAt !== undefined;
  const options: MessageMenuOption[] = [];
  if (copyableText(message) !== null) {
    options.push('copy');
  }
  if (canEdit && !isDeleted) {
    options.push('edit');
  }
  if (canDelete) {
    options.push('delete');
  }
  return options;
}

/** Dica do leitor de tela no balão com menu (§11). */
export const MESSAGE_ACTIONS_HINT = 'Ações disponíveis.';

/** As mesmas ações do menu, para o leitor de tela (rotor no iOS, menu de ações no Android). */
export function menuAccessibilityActions(
  options: readonly MessageMenuOption[],
  messageType = 'text',
): { name: MessageMenuOption; label: string }[] {
  return options.map(option => ({
    name: option,
    label: menuOptionLabel(option, messageType),
  }));
}

/** A ação escolhida no leitor de tela, se for uma do menu. */
export function menuOptionFromAction(
  actionName: string,
  options: readonly MessageMenuOption[],
): MessageMenuOption | undefined {
  return options.find(option => option === actionName);
}
