import { useCallback, useRef, useState } from 'react';
import { stripSentEcho, type SentEcho } from '../lib/composer';
import {
  intactMentions,
  shiftMentions,
  type DraftMention,
} from '../lib/mentions';

const NO_MENTIONS: DraftMention[] = [];

/**
 * Texto do composer e as menções escolhidas nele (STEP-MEN-01). `submit`
 * envia o texto mais recente (não o da última renderização: no Android o
 * toque em enviar pode chegar junto com as últimas letras), limpa o campo e
 * ignora o eco atrasado do texto enviado (ver `stripSentEcho`). Digitar move
 * ou desfaz as menções (BR-MEN-003); `replace` e `restore` recebem as do
 * texto novo, e `restore` devolve as que `take` tirou e seguem inteiras.
 */
export function useComposerDraft() {
  const [text, setText] = useState('');
  const [mentions, setMentions] = useState<DraftMention[]>(NO_MENTIONS);
  const latest = useRef('');
  const latestMentions = useRef<DraftMention[]>(NO_MENTIONS);
  const echo = useRef<SentEcho | null>(null);
  // O que `take` tirou do campo, para `restore` devolver as menções junto.
  const taken = useRef<{ text: string; mentions: DraftMention[] } | null>(null);

  const update = (next: string, nextMentions: DraftMention[] = NO_MENTIONS) => {
    taken.current = null;
    latest.current = next;
    latestMentions.current = nextMentions;
    setText(next);
    setMentions(nextMentions);
  };

  const onChangeText = useCallback((next: string) => {
    const result = stripSentEcho(next, echo.current, Date.now());
    echo.current = result.echo;
    update(
      result.text,
      latestMentions.current.length === 0
        ? NO_MENTIONS
        : shiftMentions(latest.current, result.text, latestMentions.current),
    );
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

  /**
   * Texto devolvido (FR-DLV-005, legenda da imagem cancelada): só entra com o
   * campo vazio, para não apagar o que foi digitado. Sem `returnedMentions`,
   * as menções do último `take` que continuam inteiras no texto voltam
   * ligadas (a legenda pode ter sido mudada na prévia).
   */
  const restore = useCallback(
    (returned: string, returnedMentions?: DraftMention[]) => {
      if (latest.current !== '') {
        return;
      }
      const source = taken.current;
      const restoredMentions =
        returnedMentions ??
        (source === null
          ? NO_MENTIONS
          : shiftMentions(source.text, returned, source.mentions));
      update(returned, intactMentions(returned, restoredMentions));
    },
    [],
  );

  /** Tira o texto do campo, que fica vazio (legenda inicial da imagem, BR-ATT-012). */
  const take = useCallback(() => {
    const draft = latest.current;
    const draftMentions = latestMentions.current;
    echo.current = null;
    update('');
    taken.current = { text: draft, mentions: draftMentions };
    return draft;
  }, []);

  /**
   * Troca o texto do campo (entrar e sair do modo de edição, screens.md §24.2;
   * escolher um nome na lista de sugestões), com as menções do texto novo.
   */
  const replace = useCallback(
    (next: string, nextMentions: DraftMention[] = NO_MENTIONS) => {
      echo.current = null;
      update(next, nextMentions);
    },
    [],
  );

  /** O texto e as menções de agora, sem esperar a renderização (envio e edição). */
  const snapshot = useCallback(
    () => ({ text: latest.current, mentions: latestMentions.current }),
    [],
  );

  return {
    text,
    mentions,
    onChangeText,
    submit,
    restore,
    take,
    replace,
    snapshot,
  };
}
