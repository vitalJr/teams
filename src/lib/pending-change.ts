import { toUserMessage } from './errors';
import { TimeoutError } from './timeout';

/** Complemento do Snackbar quando a gravação ficou guardada no aparelho. */
export const SENT_WHEN_ONLINE_SUFFIX =
  'A mudança será enviada quando a conexão voltar.';

/**
 * Texto do Snackbar quando remover, bloquear ou desbloquear não terminou.
 * Tempo esgotado: a conexão caiu no meio e o SDK já aplicou a mudança no
 * aparelho, enviando-a quando a conexão voltar (screens.md §21.4). Outros
 * erros: o texto amigável de `toUserMessage`.
 */
export function changeFailureMessage(
  successMessage: string,
  error: unknown,
): string {
  return error instanceof TimeoutError
    ? `${successMessage} ${SENT_WHEN_ONLINE_SUFFIX}`
    : toUserMessage(error);
}
