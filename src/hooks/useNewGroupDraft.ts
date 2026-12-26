import { CommonActions, useNavigation } from '@react-navigation/native';
import { useEffect, useRef } from 'react';

/**
 * Volta do passo 2 para o passo 1: o nome digitado e o id do grupo ficam
 * nos parâmetros do passo 1, para o passo 2 abrir igual se a pessoa avançar
 * de novo (screens.md §26.3, "Voltar"). Durante a criação, voltar é bloqueado.
 *
 * Os parâmetros são copiados a cada mudança, e não dentro do `beforeRemove`:
 * despachar uma ação dentro dele entra em laço no React Navigation
 * ("Maximum call stack size exceeded" ao voltar). O bloqueio vale só para
 * voltar: a troca dos dois passos pelo chat, ao criar, nunca é barrada.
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
  const isLockedNow = useRef(isLocked);
  useEffect(() => {
    isLockedNow.current = isLocked;
  }, [isLocked]);

  useEffect(() => {
    const firstStep = navigation
      .getState()
      ?.routes.find(route => route.name === 'NewGroup');
    if (firstStep !== undefined) {
      navigation.dispatch({
        ...CommonActions.setParams({ draftName, groupId }),
        source: firstStep.key,
      });
    }
  }, [navigation, draftName, groupId]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', event => {
        const isGoingBack =
          event.data.action.type === 'GO_BACK' ||
          event.data.action.type === 'POP';
        if (isGoingBack && isLockedNow.current) {
          event.preventDefault();
        }
      }),
    [navigation],
  );
}
