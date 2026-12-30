import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  staleVisitorUids,
  visibleVisitors,
  type Visit,
} from '../lib/visits';
import {
  removeOldVisitors,
  removeVisitors,
  subscribeVisitors,
} from '../modules/social/visits.service';
import { useCurrentUser } from './useAuth';
import { useContacts } from './useContacts';
import { useNow } from './useNow';
import { usePublicProfiles } from './usePublicProfiles';
import { useShareVisits } from './useShareVisits';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/** Uma visita como aparece: nome e foto do perfil público, senão a cópia do contato. */
export type RecentVisitor = Visit & { name: string; photo?: string };

export type RecentVisitorsView =
  /** Compartilhamento desligado (ou ainda sem a escolha): nada aparece. */
  | { status: 'hidden' }
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; visitors: RecentVisitor[] };

const NO_VISITS_SUBSCRIPTION: Subscribe<Visit[]> = () => () => undefined;

/**
 * "Visitantes recentes" (FR-SOC-014, A42): só com o meu compartilhamento
 * ligado. Mostra até 20 dos últimos 30 dias, só de contatos atuais, e faz a
 * limpeza tardia ao abrir (W47): as de mais de 30 dias e as de quem não é
 * mais contato saem da minha lista.
 */
export function useRecentVisitors(): RecentVisitorsView {
  const { uid } = useCurrentUser();
  const setting = useShareVisits();
  const isSharing = setting.status === 'ready' && setting.data;
  const visits = useSubscription(
    useCallback<Subscribe<Visit[]>>(
      (onData, onError) =>
        // Sem compartilhar a regra nega a leitura: nem escuta.
        isSharing
          ? subscribeVisitors(uid, onData, onError)
          : NO_VISITS_SUBSCRIPTION(onData, onError),
      [uid, isSharing],
    ),
  );
  const contacts = useContacts();
  const now = useNow();
  const contactIds = useMemo(
    () =>
      contacts.status === 'ready'
        ? new Set(contacts.data.map(contact => contact.id))
        : null,
    [contacts],
  );
  const shown = useMemo(
    () =>
      visits.status === 'ready' && contactIds !== null
        ? visibleVisitors(visits.data, now, contactIds)
        : [],
    [visits, contactIds, now],
  );
  const people = usePublicProfiles(shown.map(visit => visit.visitorUid));
  useVisitorsCleanup(uid, isSharing ? visits : null, contactIds);

  if (!isSharing) {
    return { status: 'hidden' };
  }
  if (visits.status === 'error') {
    return { status: 'error', message: visits.message, retry: visits.retry };
  }
  if (visits.status === 'loading' || contactIds === null) {
    return { status: 'loading' };
  }
  const contactNames = new Map(
    contacts.status === 'ready'
      ? contacts.data.map(contact => [contact.id, contact.name])
      : [],
  );
  return {
    status: 'ready',
    visitors: shown.map(visit => {
      const person = people.get(visit.visitorUid);
      return {
        ...visit,
        name: person?.name ?? contactNames.get(visit.visitorUid) ?? '',
        photo: person?.photo,
      };
    }),
  };
}

/** W47 (dono), uma vez por abertura da lista, com a lista e os contatos lidos. */
function useVisitorsCleanup(
  uid: string,
  visits: SubscriptionResult<Visit[]> | null,
  contactIds: ReadonlySet<string> | null,
) {
  const hasCleaned = useRef(false);
  useEffect(() => {
    if (
      hasCleaned.current ||
      visits === null ||
      visits.status !== 'ready' ||
      contactIds === null
    ) {
      return;
    }
    hasCleaned.current = true;
    const now = Date.now();
    // Limpeza tardia: uma falha (sem conexão) fica para a próxima abertura.
    removeVisitors(uid, staleVisitorUids(visits.data, now, contactIds)).catch(
      () => undefined,
    );
    removeOldVisitors(uid, now).catch(() => undefined);
  }, [uid, visits, contactIds]);
}
