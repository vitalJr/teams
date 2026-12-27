import { useEffect, useMemo, useRef } from 'react';
import {
  areMarkersSettled,
  isMarkedDeleted,
  withoutDeleted,
  type LeftoverList,
} from '../lib/deleted-users';
import { removeLeftoverEntry } from '../modules/users/deleted-users.service';
import { useDeletedUserStatuses } from './useDeletedUsers';
import type { SubscriptionResult } from './useSubscription';

type Options = {
  /** Lista minha de onde a sobra é apagada (BR-DEL-007). */
  list: LeftoverList;
  /**
   * `true`: `loading` até todos os marcadores chegarem (Usuários bloqueados,
   * §16.1). `false`: mostra na hora e esconde quando o marcador chega.
   */
  waitsForMarkers?: boolean;
  /** Apaga as sobras encontradas (ao abrir a tela que as lista). */
  removesLeftovers?: boolean;
};

const idOf = (item: { id: string }) => item.id;

/**
 * A lista sem as pessoas com marcador de exclusão (FR-DEL-002, BR-DEL-007,
 * Q-DM-14 = A). Se a leitura do marcador falha, a pessoa aparece como hoje.
 * Com `removesLeftovers`, cada sobra encontrada é apagada uma vez; sem conexão
 * ou negada, só fica escondida.
 */
export function useWithoutDeletedUsers<T extends { id: string }>(
  state: SubscriptionResult<T[]>,
  { list, waitsForMarkers = false, removesLeftovers = false }: Options,
): SubscriptionResult<T[]> {
  const uids = useMemo(
    () => (state.status === 'ready' ? state.data.map(idOf) : []),
    [state],
  );
  const markers = useDeletedUserStatuses(uids);
  const removedRef = useRef(new Set<string>());

  const leftovers = uids.filter(uid => isMarkedDeleted(markers, uid));
  const leftoversKey = leftovers.join(',');
  useEffect(() => {
    if (!removesLeftovers || leftoversKey === '') {
      return;
    }
    for (const deletedUid of leftoversKey.split(',')) {
      if (!removedRef.current.has(deletedUid)) {
        removedRef.current.add(deletedUid);
        removeLeftoverEntry(list, deletedUid).catch(() => undefined);
      }
    }
  }, [removesLeftovers, leftoversKey, list]);

  const isSettled = areMarkersSettled(markers, uids);
  return useMemo(() => {
    if (state.status !== 'ready') {
      return state;
    }
    if (waitsForMarkers && !isSettled) {
      return { status: 'loading', retry: state.retry };
    }
    return { ...state, data: withoutDeleted(state.data, markers, idOf) };
  }, [state, markers, waitsForMarkers, isSettled]);
}
