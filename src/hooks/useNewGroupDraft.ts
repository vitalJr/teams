import { CommonActions, useNavigation } from '@react-navigation/native';
import { useEffect, useRef } from 'react';

/**
 * Volta do passo 2 para o passo 1: o nome digitado e o id do grupo ficam
 * nos parâmetros do passo 1, para o passo 2 abrir igual se a pessoa avançar
 * de novo (screens.md §26.3, "Voltar"). Durante a criação, voltar é bloqueado.
 */
export function useNewGroupDraft({
  draftName,
  groupId,
  isLocked,
}: {
  draftName: string;
  groupId: string;
  isLocked: boolean;
}) {
  const navigation = useNavigation();
  const latest = useRef({ draftName, groupId, isLocked });
  useEffect(() => {
    latest.current = { draftName, groupId, isLocked };
  }, [draftName, groupId, isLocked]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', event => {
        if (latest.current.isLocked) {
          event.preventDefault();
          return;
        }
        // Só ao voltar: depois de criar, o passo 1 também sai da pilha.
        if (
          event.data.action.type !== 'GO_BACK' &&
          event.data.action.type !== 'POP'
        ) {
          return;
        }
        const firstStep = navigation
          .getState()
          ?.routes.find(route => route.name === 'NewGroup');
        if (firstStep !== undefined) {
          navigation.dispatch({
            ...CommonActions.setParams({
              draftName: latest.current.draftName,
              groupId: latest.current.groupId,
            }),
            source: firstStep.key,
          });
        }
      }),
    [navigation],
  );
}
