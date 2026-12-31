/** Caracteres restantes a partir dos quais o contador aparece (900 de 1000). */
export const COUNTER_VISIBLE_FROM_REMAINING = 100;

export type CharacterCounter = { label: string; isAtLimit: boolean };

/**
 * Contador do composer: só aparece perto do limite ("962/1000"), a partir de
 * `visibleFrom` caracteres (padrão: faltando 100).
 */
export function characterCounter(
  length: number,
  maxLength: number,
  visibleFrom: number = maxLength - COUNTER_VISIBLE_FROM_REMAINING,
): CharacterCounter | null {
  if (length < visibleFrom) {
    return null;
  }
  return { label: `${length}/${maxLength}`, isAtLimit: length >= maxLength };
}

/** Por quanto tempo depois do envio um texto que começa pelo enviado ainda é tratado como eco. */
export const SENT_ECHO_WINDOW_MS = 2000;

export type SentEcho = { text: string; sentAt: number };

/**
 * No Android, o campo controlado pode devolver um evento atrasado com o texto
 * já enviado + o que foi digitado logo depois do toque ("oi" + "tudo" =
 * "oitudo"). Remove o texto enviado do começo, para ele nunca ser reenviado; o
 * que foi digitado depois fica como o início da próxima mensagem. Fora da
 * janela, ou quando o texto não começa pelo enviado, o eco acabou.
 */
export function stripSentEcho(
  next: string,
  echo: SentEcho | null,
  now: number,
): { text: string; echo: SentEcho | null } {
  if (
    echo === null ||
    now - echo.sentAt >= SENT_ECHO_WINDOW_MS ||
    !next.startsWith(echo.text)
  ) {
    return { text: next, echo: null };
  }
  return { text: next.slice(echo.text.length), echo };
}

/** Botão do composer: enviar ou, no modo de edição, salvar (screens.md §24.2). */
export type ComposerAction = {
  icon: 'send' | 'checkmark';
  label: string;
  isEnabled: boolean;
};

/**
 * Enviar precisa de texto; salvar a edição precisa de texto diferente do
 * original (FR-MSG-002), sem contar espaços nas pontas, ou de outra mudança
 * (`hasOtherChanges`: as menções, BR-MEN-008).
 */
export function composerAction(
  text: string,
  editingOriginalText?: string,
  hasOtherChanges = false,
): ComposerAction {
  const typed = text.trim();
  if (editingOriginalText === undefined) {
    return { icon: 'send', label: 'Enviar mensagem', isEnabled: typed !== '' };
  }
  return {
    icon: 'checkmark',
    label: 'Salvar edição',
    isEnabled:
      typed !== '' &&
      (hasOtherChanges || typed !== editingOriginalText.trim()),
  };
}
