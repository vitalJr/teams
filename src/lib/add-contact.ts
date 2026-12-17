// Como a tela Adicionar contato abre, conforme a origem (screens.md §9 e §22.3).

/** Parâmetros da rota `AddContact`: `email` vem do atalho do chat (BR-CON-006). */
export type AddContactParams = { email?: string } | undefined;

/**
 * Como Adicionar contato abre. Pelo "+" (sem e-mail): campo vazio com o
 * teclado aberto e, no sucesso, fica na tela com "Ver enviados". Pelo atalho
 * do chat: campo preenchido e editável, sem teclado, foco do leitor de tela em
 * "Enviar pedido" e, no sucesso, volta para o chat sem "Ver enviados"
 * (screens.md §22.3, resposta 1A).
 */
export function addContactEntry(params: AddContactParams) {
  const prefilledEmail = params?.email?.trim() ?? '';
  const isFromChat = prefilledEmail !== '';
  return {
    initialEmail: prefilledEmail,
    autoFocus: !isFromChat,
    focusesSendButton: isFromChat,
    returnsToChatOnSuccess: isFromChat,
  };
}
