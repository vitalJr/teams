import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  isMarkedDeleted,
  type DeletedStatus,
  type DeletedUsersSnapshot,
} from '../lib/deleted-users';
import {
  checkDeletedUsers,
  getDeletedUsersSnapshot,
  recheckDeletedUser,
  subscribeDeletedUsers,
  watchDeletedMarker,
} from '../modules/users/deleted-users.service';

/**
 * O que se sabe dos marcadores de `uids` (ponto único "conta excluída?",
 * components.md §22). Lê cada uid uma vez por sessão; nenhuma tela lê
 * `deletedUsers` por conta própria.
 */
export function useDeletedUserStatuses(
  uids: readonly string[],
): DeletedUsersSnapshot {
  const snapshot = useSyncExternalStore(
    subscribeDeletedUsers,
    getDeletedUsersSnapshot,
  );
  // A lista muda de identidade a cada atualização; a chave só com os uids.
  const uidsKey = [...new Set(uids)].sort().join(',');
  useEffect(() => {
    if (uidsKey !== '') {
      checkDeletedUsers(uidsKey.split(','));
    }
  }, [uidsKey]);
  return snapshot;
}

/** Os uids de `uids` com marcador de exclusão (vazio enquanto não se sabe). */
export function useDeletedUsers(uids: readonly string[]): ReadonlySet<string> {
  const snapshot = useDeletedUserStatuses(uids);
  // `uids` entra só pelo conteúdo: a mesma lista não recria o conjunto.
  const uidsKey = [...new Set(uids)].sort().join(',');
  return useMemo(
    () =>
      new Set(
        uidsKey === ''
          ? []
          : uidsKey.split(',').filter(uid => isMarkedDeleted(snapshot, uid)),
      ),
    [snapshot, uidsKey],
  );
}

/**
 * `uid` tem marcador? Enquanto não se sabe, `false`: a tela segue como hoje
 * (nada muda sem marcador). `isLive`: escuta o marcador enquanto a tela está
 * aberta (chat 1:1 e perfil do contato), para trocar na hora.
 */
export function useDeletedUser(
  uid: string,
  { isLive = false }: { isLive?: boolean } = {},
): boolean {
  const snapshot = useDeletedUserStatuses(uid === '' ? [] : [uid]);
  useEffect(() => {
    if (!isLive || uid === '') {
      return undefined;
    }
    return watchDeletedMarker(uid);
  }, [uid, isLive]);
  return isMarkedDeleted(snapshot, uid);
}

/**
 * A conta de `uid` foi excluída com a tela aberta: o primeiro estado conhecido
 * era "sem marcador" e agora há marcador. Abrir a tela de uma conta já
 * excluída não conta como mudança (§16.1, §22.2).
 */
export function useWasDeletedWhileOpen(uid: string): boolean {
  const status = useDeletedUserStatuses(uid === '' ? [] : [uid]).get(uid);
  const knownStatus =
    status === 'alive' || status === 'deleted' ? status : undefined;
  const [firstStatus, setFirstStatus] = useState<DeletedStatus | undefined>();
  if (knownStatus !== undefined && firstStatus === undefined) {
    setFirstStatus(knownStatus);
  }
  return firstStatus === 'alive' && status === 'deleted';
}

/**
 * Anuncia `message` nos dois sistemas quando a conta é excluída com a tela
 * aberta: a troca monta outra árvore, e a região viva do Android não a lê
 * (perfil do contato, P-DEL-D1).
 */
export function useAnnounceDeletedWhileOpen(uid: string, message: string) {
  const wasDeletedWhileOpen = useWasDeletedWhileOpen(uid);
  useEffect(() => {
    if (wasDeletedWhileOpen) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [wasDeletedWhileOpen, message]);
}

/**
 * Gatilho para conferir de novo (write-sets, STEP-DEL-01): cada uid que sai de
 * `uids` (um contato que some da lista, um resumo 1:1 que perde o e-mail) tem
 * o marcador lido outra vez, mesmo com o negativo da sessão. `undefined`
 * enquanto a lista carrega: não conta como saída.
 */
export function useRecheckDeletedWhenRemoved(
  uids: readonly string[] | undefined,
): void {
  const previousRef = useRef<ReadonlySet<string> | null>(null);
  const uidsKey =
    uids === undefined ? undefined : [...new Set(uids)].sort().join(',');
  useEffect(() => {
    if (uidsKey === undefined) {
      return;
    }
    const current = new Set(uidsKey === '' ? [] : uidsKey.split(','));
    const previous = previousRef.current;
    previousRef.current = current;
    previous?.forEach(uid => {
      if (!current.has(uid)) {
        recheckDeletedUser(uid).catch(() => undefined);
      }
    });
  }, [uidsKey]);
}
