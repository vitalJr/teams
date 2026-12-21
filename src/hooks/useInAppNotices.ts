import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { isBlockingOverlayOpen } from '../lib/blocking-overlays';
import type { PublicPeople } from '../lib/public-profiles';
import { subscribeConnection } from '../modules/connection/connection.service';
import {
  noticeContentFor,
  shouldShowNotice,
  type NoticeTarget,
} from '../modules/notices/in-app-notices';
import {
  createNoticeEventTracker,
  type NoticeEvent,
} from '../modules/notices/notice-events';
import { createQuietPeriod } from '../modules/notices/quiet-period';
import { useCurrentUser } from './useAuth';
import { useIsOffline } from './useConnection';
import { useContactRequests, useSentRequests } from './useContactRequests';
import { useContacts } from './useContacts';
import { useConversations } from './useConversations';
import { useInAppNotice } from './useInAppNotice';
import { usePublicProfiles } from './usePublicProfiles';
import type { SubscriptionResult } from './useSubscription';

type InAppNoticesOptions = {
  /** Contato do chat em foco, ou `null` (sem aviso dessa conversa). */
  getFocusedChatContactId: () => string | null;
  openTarget: (target: NoticeTarget) => void;
};

const readyData = <T>(result: SubscriptionResult<T>): T | undefined =>
  result.status === 'ready' ? result.data : undefined;

/** Segundo plano e conexão, lidos na hora do evento (FR-PSH-003, BR-PSH-006). */
function useQuietPeriod(): () => boolean {
  const [quietPeriod] = useState(() => createQuietPeriod());

  useEffect(() => subscribeConnection(quietPeriod.setConnected), [quietPeriod]);

  useEffect(() => {
    quietPeriod.setActive(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', state =>
      quietPeriod.setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, [quietPeriod]);

  return quietPeriod.isQuiet;
}

/** Nome e foto do perfil público na mensagem, quando já chegaram (D33). */
function withPublicProfile(
  event: NoticeEvent,
  people: PublicPeople,
): NoticeEvent {
  const person =
    event.kind === 'message' ? people.get(event.peerUid) : undefined;
  return event.kind === 'message' && person !== undefined
    ? { ...event, name: person.name, photo: person.photo }
    : event;
}

/**
 * Avisos dentro do app (STEP-PSH-01): observa as mesmas listas em tempo real
 * das telas (conversas, pedidos e contatos) e mostra o aviso do evento novo
 * mais recente que `shouldShowNotice` permitir.
 */
export function useInAppNotices({
  getFocusedChatContactId,
  openTarget,
}: InAppNoticesOptions): void {
  const { uid } = useCurrentUser();
  const notices = useInAppNotice();
  const conversations = useConversations();
  const contacts = useContacts();
  const receivedRequests = useContactRequests();
  const sentRequests = useSentRequests();
  const isOffline = useIsOffline();
  const isQuiet = useQuietPeriod();
  const [tracker] = useState(createNoticeEventTracker);
  // Os mesmos perfis que a aba Conversas já escuta: nenhuma leitura nova.
  const contactList = readyData(contacts) ?? [];
  const publicProfiles = usePublicProfiles(
    (readyData(conversations) ?? [])
      .map(conversation => conversation.peerUid)
      .filter(peerId => contactList.some(contact => contact.id === peerId)),
  );

  const latest = useRef({ isOffline, publicProfiles, openTarget });
  useEffect(() => {
    latest.current = { isOffline, publicProfiles, openTarget };
  });

  const notify = useCallback(
    (events: readonly NoticeEvent[]) => {
      const context = {
        myUid: uid,
        openChatPeerUid: getFocusedChatContactId(),
        contactIds: tracker.contactIds(),
        isQuiet: isQuiet(),
        isOfflineBannerVisible: latest.current.isOffline,
        isBlockingOverlayOpen: isBlockingOverlayOpen(),
      };
      const allowed = events.filter(event => shouldShowNotice(event, context));
      const newest = allowed[allowed.length - 1];
      if (newest === undefined) {
        return;
      }
      const content = noticeContentFor(
        withPublicProfile(newest, latest.current.publicProfiles),
      );
      notices.show({
        ...content,
        onPress: () => latest.current.openTarget(content.target),
      });
    },
    [uid, getFocusedChatContactId, tracker, isQuiet, notices],
  );

  // A ordem importa: pedidos antes dos contatos, contatos antes das conversas.
  useEffect(() => {
    tracker.sentRequests(readyData(sentRequests));
  }, [tracker, sentRequests]);
  useEffect(() => {
    notify(tracker.receivedRequests(readyData(receivedRequests)));
  }, [tracker, receivedRequests, notify]);
  useEffect(() => {
    notify(tracker.contacts(readyData(contacts)));
  }, [tracker, contacts, notify]);
  useEffect(() => {
    notify(tracker.conversations(readyData(conversations)));
  }, [tracker, conversations, notify]);

  // A faixa "Sem conexão" tira o aviso visível (D36).
  useEffect(() => {
    if (isOffline) {
      notices.hide();
    }
  }, [isOffline, notices]);

  // Ao sair da conta, nenhum aviso fica na tela.
  useEffect(() => () => notices.hide(), [notices]);
}
