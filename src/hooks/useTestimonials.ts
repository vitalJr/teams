import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  arrivedTestimonialIds,
  newestUpdatedAt,
  newTestimonialAnnouncement,
  sortApproved,
  sortPending,
  withoutHiddenAuthors,
  type ApprovedTestimonial,
  type MyTestimonial,
  type PendingTestimonial,
} from '../lib/testimonials';
import {
  subscribeApprovedTestimonials,
  subscribeMyTestimonial,
  subscribePendingTestimonials,
} from '../modules/social/testimonials.service';
import { useCurrentUser } from './useAuth';
import { useGuardedSubscription } from './useGuardedSubscription';
import { useHiddenAuthorIds } from './useHiddenAuthorIds';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

export type PendingTestimonialsView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | {
      status: 'ready';
      /** O último escrito ou editado no topo, sem autores escondidos. */
      pending: PendingTestimonial[];
      /** Chegaram ou mudaram ao vivo depois da primeira carga (tag "Novo"). */
      arrivedIds: ReadonlySet<string>;
    };

/**
 * A33 (dono): os meus pendentes ao vivo, sem quem eu bloqueei nem contas
 * excluídas (S-SOC-9). A mesma escuta serve ao número de pendentes, ao
 * cartão, à tela e ao aviso: o RTDB a abre uma vez só.
 */
export function useMyPendingTestimonials(): PendingTestimonialsView {
  const { uid } = useCurrentUser();
  const result = useSubscription(
    useCallback<Subscribe<PendingTestimonial[]>>(
      (onData, onError) => subscribePendingTestimonials(uid, onData, onError),
      [uid],
    ),
  );
  const raw = useMemo(
    () => (result.status === 'ready' ? result.data : []),
    [result],
  );
  const hiddenAuthorIds = useHiddenAuthorIds(
    useMemo(() => raw.map(testimonial => testimonial.authorUid), [raw]),
  );
  const [newestAtFirstLoad, setNewestAtFirstLoad] = useState<number | null>(
    null,
  );
  const isReady = result.status === 'ready';
  useEffect(() => {
    if (isReady) {
      // Sem pendentes na primeira carga: qualquer um depois dela é novo.
      setNewestAtFirstLoad(current => current ?? newestUpdatedAt(raw) ?? 0);
    }
  }, [isReady, raw]);

  return useMemo((): PendingTestimonialsView => {
    if (result.status === 'loading') {
      return { status: 'loading' };
    }
    if (result.status === 'error') {
      return { status: 'error', message: result.message, retry: result.retry };
    }
    const pending = sortPending(withoutHiddenAuthors(raw, hiddenAuthorIds));
    return {
      status: 'ready',
      pending,
      arrivedIds: arrivedTestimonialIds(pending, newestAtFirstLoad),
    };
  }, [result, raw, hiddenAuthorIds, newestAtFirstLoad]);
}

/** Número de depoimentos pendentes (badge da aba Novidades e ponto de "Meu perfil", S-SOC-9). */
export function usePendingTestimonialCount(): number {
  const view = useMyPendingTestimonials();
  return view.status === 'ready' ? view.pending.length : 0;
}

export type ApprovedTestimonialsView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'denied' }
  | { status: 'ready'; approved: ApprovedTestimonial[] };

/** A33: os aprovados de `ownerUid`, mais recentes primeiro, sem autores escondidos. */
export function useApprovedTestimonials(
  ownerUid: string,
  isEnabled = true,
): ApprovedTestimonialsView {
  const result = useGuardedSubscription(
    useCallback(
      (
        onData: (testimonials: ApprovedTestimonial[]) => void,
        onError: (error: Error) => void,
      ) => subscribeApprovedTestimonials(ownerUid, onData, onError),
      [ownerUid],
    ),
    isEnabled,
  );
  const raw = useMemo(
    () =>
      result.status === 'ready' && result.data.access === 'allowed'
        ? result.data.value
        : [],
    [result],
  );
  const hiddenAuthorIds = useHiddenAuthorIds(
    useMemo(() => raw.map(testimonial => testimonial.authorUid), [raw]),
  );
  return useMemo((): ApprovedTestimonialsView => {
    if (result.status === 'loading') {
      return { status: 'loading' };
    }
    if (result.status === 'error') {
      return { status: 'error', message: result.message, retry: result.retry };
    }
    if (result.data.access === 'denied') {
      return { status: 'denied' };
    }
    return {
      status: 'ready',
      approved: sortApproved(withoutHiddenAuthors(raw, hiddenAuthorIds)),
    };
  }, [result, raw, hiddenAuthorIds]);
}

/** A33 (autor): o meu depoimento no perfil de `ownerUid` ("Escrever" × "Editar"). */
export function useMyTestimonialFor(
  ownerUid: string,
  isEnabled = true,
): SubscriptionResult<MyTestimonial> {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<MyTestimonial>>(
      (onData, onError) =>
        isEnabled
          ? subscribeMyTestimonial(ownerUid, uid, onData, onError)
          : () => undefined,
      [ownerUid, uid, isEnabled],
    ),
  );
}

/**
 * Anúncio "Novo depoimento de {nome}" uma vez por chegada ao vivo em Meus
 * depoimentos (design social §4, item 7). Uma nova edição do mesmo autor
 * anuncia de novo.
 */
export function useTestimonialArrivalAnnouncement(
  pending: readonly PendingTestimonial[],
  arrivedIds: ReadonlySet<string>,
  authorNameOf: (testimonial: PendingTestimonial) => string,
): void {
  const announcedKeys = useRef(new Set<string>());

  useEffect(() => {
    const arrived = pending.filter(testimonial =>
      arrivedIds.has(testimonial.authorUid),
    );
    const keyOf = (testimonial: PendingTestimonial) =>
      `${testimonial.authorUid}:${testimonial.updatedAt}`;
    const newest = arrived.find(
      testimonial => !announcedKeys.current.has(keyOf(testimonial)),
    );
    arrived.forEach(testimonial => announcedKeys.current.add(keyOf(testimonial)));
    if (newest !== undefined) {
      AccessibilityInfo.announceForAccessibility(
        newTestimonialAnnouncement(authorNameOf(newest)),
      );
    }
  }, [pending, arrivedIds, authorNameOf]);
}
