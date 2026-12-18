// Decisões da tela Perfil do contato (screens.md §12, FR-PRF-003).

/** Texto de quem não é mais contato, com ou sem bloqueio (decisões 23A e 24A). */
export const NOT_CONTACTS_MESSAGE = 'Vocês não são mais contatos.';

/** Situação da tela: decide se mostra o spinner, o erro, as ações ou o aviso. */
export type ContactProfileState =
  | 'loading'
  | 'error'
  | 'contact'
  | 'notContact';

/**
 * Mesmo critério de "contato" do chat (`useChatAccess`), mas com o erro da
 * leitura dos contatos separado: sem saber se é contato, não mostra ações
 * (§12.5).
 */
export function contactProfileState(
  contactsStatus: 'loading' | 'error' | 'ready',
  access: 'unknown' | 'open' | 'readOnly',
): ContactProfileState {
  if (contactsStatus === 'error') {
    return 'error';
  }
  if (contactsStatus === 'loading' || access === 'unknown') {
    return 'loading';
  }
  return access === 'open' ? 'contact' : 'notContact';
}

type CopiedPerson = { name?: string; email?: string } | null | undefined;

export type ContactProfileDetails = {
  name: string;
  /** Sem e-mail (ex-contato sem e-mail no resumo), a linha não aparece. */
  email?: string;
  photo?: string;
};

const filled = (text: string | undefined) =>
  text !== undefined && text.trim() !== '' ? text : undefined;

/**
 * Nome, e-mail e foto exibidos (§12.3). Contato: perfil público, depois a
 * cópia do contato, depois o nome da origem; e-mail do contato. Não contato:
 * sempre o nome e o e-mail do resumo da conversa, com iniciais (BR-PRF-005,
 * Q17 = A), e o nome da origem como reserva.
 */
export function contactProfileDetails({
  isContact,
  openedWith,
  publicPerson,
  contact,
  summary,
}: {
  isContact: boolean;
  openedWith: string;
  publicPerson: { name: string; photo?: string } | undefined;
  contact: CopiedPerson;
  summary: CopiedPerson;
}): ContactProfileDetails {
  if (isContact) {
    return {
      name: filled(publicPerson?.name) ?? filled(contact?.name) ?? openedWith,
      email: filled(contact?.email),
      photo: publicPerson?.photo,
    };
  }
  return {
    name: filled(summary?.name) ?? openedWith,
    email: filled(summary?.email),
  };
}

/**
 * A troca para "Vocês não são mais contatos." é anunciada só quando acontece
 * ao vivo, com a tela já aberta como contato; a primeira exibição não (§12.8).
 */
export function isLiveLossOfContact(
  hasBeenContact: boolean,
  state: ContactProfileState,
): boolean {
  return hasBeenContact && state === 'notContact';
}
