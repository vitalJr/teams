// Decisões da tela de perfil aberta por um pedido (screens.md §12.11,
// FR-PRF-004, BR-PRF-015).
import type { ContactProfileState } from './contact-profile';

/** Texto do pedido que deixou de estar pendente (FR-REQ-003, Q-PRF-9 = A). */
export const REQUEST_NOT_PENDING_MESSAGE =
  'Este pedido não está mais pendente.';

/**
 * O que a tela mostra quando aberta de Pedidos. `contact` e `notContact` são
 * os estados do Perfil do contato (§12.2 e §12.5).
 */
export type RequestProfileView =
  | 'loading'
  | 'error'
  | 'contact'
  | 'notContact'
  | 'received'
  | 'sent'
  | 'notPending';

type ListStatus = 'loading' | 'error' | 'ready';

/**
 * Escolha do estado (BR-PRF-015), nesta prioridade: contato, pedido recebido,
 * pedido enviado, nenhum. Sem relação, o texto depende do que a tela já
 * mostrou: quem já apareceu como contato (aceito pela tela, depois removido)
 * fica com "Vocês não são mais contatos."; senão, "Este pedido não está mais
 * pendente." (decisão 26A). Sem saber a relação (uma leitura falhou ou não
 * chegou), não mostra ações.
 */
export function requestProfileView({
  contactState,
  receivedStatus,
  sentStatus,
  hasReceived,
  hasSent,
  hasBeenContact,
}: {
  contactState: ContactProfileState;
  receivedStatus: ListStatus;
  sentStatus: ListStatus;
  hasReceived: boolean;
  hasSent: boolean;
  hasBeenContact: boolean;
}): RequestProfileView {
  if (
    contactState === 'error' ||
    receivedStatus === 'error' ||
    sentStatus === 'error'
  ) {
    return 'error';
  }
  if (
    contactState === 'loading' ||
    receivedStatus === 'loading' ||
    sentStatus === 'loading'
  ) {
    return 'loading';
  }
  if (contactState === 'contact') {
    return 'contact';
  }
  if (hasReceived) {
    return 'received';
  }
  if (hasSent) {
    return 'sent';
  }
  return hasBeenContact ? 'notContact' : 'notPending';
}

/** O perfil público só é lido com pedido pendente (o contato lê no próprio hook). */
export const readsPublicProfile = (view: RequestProfileView): boolean =>
  view === 'received' || view === 'sent';

/** Nome e e-mail copiados no pedido (enviado antigo: sem nome). */
export type RequestCopy = { name?: string; email: string };

export type RequestProfileDetails = {
  name: string;
  /** Sem a linha quando o nome exibido já é o e-mail. */
  email?: string;
  photo?: string;
};

const filled = (text: string | undefined) =>
  text !== undefined && text.trim() !== '' ? text : undefined;

/**
 * Nome, e-mail e foto (§12.11.3). Com pedido pendente: o perfil público,
 * depois o nome copiado, depois o e-mail copiado (enviado antigo sem nome) e,
 * por fim, o nome da origem. Sem pedido: a última cópia vista (ou a da
 * origem), sempre com iniciais, porque o perfil público deixa de ser lido.
 */
export function requestProfileDetails({
  isPending,
  publicPerson,
  copy,
}: {
  isPending: boolean;
  publicPerson: { name: string; photo?: string } | undefined;
  copy: RequestCopy;
}): RequestProfileDetails {
  const copiedName = filled(copy.name) ?? copy.email;
  const name =
    (isPending ? filled(publicPerson?.name) : undefined) ?? copiedName;
  return {
    name,
    email: name === copy.email ? undefined : filled(copy.email),
    photo: isPending ? publicPerson?.photo : undefined,
  };
}

/**
 * Durante uma ação a tela mantém o que mostrava, sem piscar "não está mais
 * pendente" nem trocar foto por iniciais (§12.11.4): enquanto grava, depois
 * de recusar, cancelar ou bloquear (até sair) e, depois de aceitar, até o
 * contato chegar.
 */
export function keepsShownView({
  isActing,
  isLeaving,
  isAwaitingContact,
  view,
}: {
  isActing: boolean;
  isLeaving: boolean;
  isAwaitingContact: boolean;
  view: RequestProfileView;
}): boolean {
  return isActing || isLeaving || (isAwaitingContact && view !== 'contact');
}

/**
 * A troca para "Este pedido não está mais pendente." é anunciada só quando
 * acontece com a tela aberta num pedido pendente; a primeira exibição não
 * (§12.11.7).
 */
export function isLiveLossOfRequest(
  hasBeenPending: boolean,
  view: RequestProfileView,
): boolean {
  return hasBeenPending && view === 'notPending';
}
