import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Keyboard } from 'react-native';
import {
  activeMentionQuery,
  applyMentionChoice,
  filterMentionCandidates,
  isSuggestionListOpen,
  mentionsToSave,
  type DraftMention,
  type MentionCandidate,
  type MessageMentions,
} from '../lib/mentions';

/** O que o hook usa do rascunho do composer (`useComposerDraft`). */
type MentionDraft = {
  text: string;
  mentions: DraftMention[];
  replace: (text: string, mentions?: DraftMention[]) => void;
  snapshot: () => { text: string; mentions: DraftMention[] };
};

type Selection = { start: number; end: number };

/**
 * Lista de sugestões ao digitar "@" no chat do grupo (FR-MEN-001,
 * BR-MEN-002/003). Os candidatos já vêm carregados com o chat (membros
 * ativos de "Dados do grupo"): abrir a lista não lê nada do servidor.
 * `isEnabled`: só para membro ativo de grupo; em 1:1 o hook não é usado.
 */
export function useMentionSuggestions({
  draft,
  candidates,
  isEnabled,
  maxLength,
}: {
  draft: MentionDraft;
  candidates: readonly MentionCandidate[];
  isEnabled: boolean;
  maxLength: number;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const [selection, setSelection] = useState<Selection | undefined>();
  // O "@" fechado à mão (voltar, teclado, toque fora) só reabre em outro "@".
  const [dismissedStart, setDismissedStart] = useState<number | null>(null);
  const { text, mentions, replace, snapshot } = draft;

  const query = isEnabled
    ? activeMentionQuery(text, cursor ?? text.length, mentions)
    : null;
  const queryText = query?.text ?? null;
  const suggestions = useMemo(
    () =>
      queryText === null ? [] : filterMentionCandidates(candidates, queryText),
    [candidates, queryText],
  );
  const isOpen =
    isSuggestionListOpen(query, suggestions.length) &&
    dismissedStart !== query?.start;

  const queryStart = query?.start;
  const dismiss = useCallback(() => {
    setDismissedStart(queryStart ?? null);
  }, [queryStart]);

  // Outro "@" (ou nenhum): o fechamento anterior não vale mais.
  useEffect(() => {
    if (queryStart !== dismissedStart) {
      setDismissedStart(null);
    }
  }, [queryStart, dismissedStart]);

  // Voltar do Android fecha a lista antes de sair do chat; esconder o teclado também fecha.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    const keyboard = Keyboard.addListener('keyboardDidHide', dismiss);
    return () => {
      back.remove();
      keyboard.remove();
    };
  }, [isOpen, dismiss]);

  const choose = useCallback(
    (candidate: MentionCandidate) => {
      if (query === null) {
        return;
      }
      const result = applyMentionChoice(text, query, candidate, mentions, maxLength);
      if (result === null) {
        return;
      }
      replace(result.text, result.mentions);
      setCursor(result.cursor);
      setSelection({ start: result.cursor, end: result.cursor });
    },
    [query, text, mentions, maxLength, replace],
  );

  const onSelectionChange = useCallback((next: Selection) => {
    setCursor(next.end);
    // A posição pedida ao escolher já foi aplicada: o campo volta a ser livre.
    setSelection(undefined);
  }, []);

  const candidateUids = useMemo(
    () => new Set(candidates.map(candidate => candidate.uid)),
    [candidates],
  );
  /**
   * O mapa a gravar (W12, W14) do rascunho dado, padrão o do campo agora:
   * só quem ainda posso mencionar.
   */
  const mentionsNow = useCallback(
    (
      draftNow: { text: string; mentions: DraftMention[] } = snapshot(),
    ): MessageMentions | null =>
      mentionsToSave(draftNow.text, draftNow.mentions, uid =>
        candidateUids.has(uid),
      ),
    [snapshot, candidateUids],
  );

  return {
    isOpen,
    suggestions,
    choose,
    dismiss,
    /** Para o `TextInput`: posição do cursor pedida depois de escolher. */
    selection,
    onSelectionChange,
    mentionsNow,
  };
}
