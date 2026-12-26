import { useCallback, useRef, useState } from 'react';
import { stripSentEcho, type SentEcho } from '../lib/composer';

/**
 * Texto do composer. `submit` envia o texto mais recente (não o da última
 * renderização: no Android o toque em enviar pode chegar junto com as últimas
 * letras), limpa o campo e ignora o eco atrasado do texto enviado
 * (ver `stripSentEcho`).
 */
export function useComposerDraft() {
  const [text, setText] = useState('');
  const latest = useRef('');
  const echo = useRef<SentEcho | null>(null);

  const update = (next: string) => {
    latest.current = next;
    setText(next);
  };

  const onChangeText = useCallback((next: string) => {
    const result = stripSentEcho(next, echo.current, Date.now());
    echo.current = result.echo;
    update(result.text);
  }, []);

  /** `send` devolve `false` quando não enviou: o texto fica no campo. */
  const submit = useCallback((send: (draft: string) => boolean) => {
    const draft = latest.current;
    // Toque duplo: o segundo chega antes de o botão ser desabilitado.
    if (draft.trim() === '') {
      return;
    }
    if (send(draft)) {
      echo.current = { text: draft, sentAt: Date.now() };
      update('');
    }
  }, []);

  /** Texto devolvido (FR-DLV-005): só entra com o campo vazio, para não apagar o que foi digitado. */
  const restore = useCallback((returned: string) => {
    if (latest.current === '') {
      update(returned);
    }
  }, []);

  /** Tira o texto do campo, que fica vazio (legenda inicial da imagem, BR-ATT-012). */
  const take = useCallback(() => {
    const draft = latest.current;
    echo.current = null;
    update('');
    return draft;
  }, []);

  /** Troca o texto do campo (entrar e sair do modo de edição, screens.md §24.2). */
  const replace = useCallback((next: string) => {
    echo.current = null;
    update(next);
  }, []);

  return { text, onChangeText, submit, restore, take, replace };
}
