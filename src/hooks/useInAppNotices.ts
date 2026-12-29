import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { isBlockingOverlayOpen } from '../lib/blocking-overlays';
import type { PublicPeople } from '../lib/public-profiles';
import type { GroupConversation } from '../modules/chat/chat.schema';
import { subscribeGroupConversations } from '../modules/chat/chat.service';
import {
  readGroupMember,
  readGroupMessage,
} from '../modules/groups/group.service';
import {
  noticeMemberName,
  resolveGroupNotice,
} from '../modules/notices/group-notices';
import { subscribeConnection } from '../modules/connection/connection.service';
import { isKnownDeleted } from '../modules/users/deleted-users.service';
import {
  noticeContentFor,
  shouldShowNotice,
  type DisplayableNotice,
  type NoticeContext,
  type NoticeTarget,
} from '../modules/notices/in-app-notices';
import {
  createNoticeEventTracker,
  type GroupSummaryNoticeEvent,
  type NoticeEvent,
} from '../modules/notices/notice-events';
import { createQuietPeriod } from '../modules/notices/quiet-period';
import {
  createCommentNoticeTracker,
  toCommentNotice,
  type CommentNoticeCandidate,
} from '../modules/notices/comment-notices';
import { createScrapNoticeTracker } from '../modules/notices/scrap-notices';
import { createTestimonialNoticeTracker } from '../modules/notices/testimonial-notices';
import { subscribePendingTestimonials } from '../modules/social/testimonials.service';
import type { PendingTestimonial } from '../lib/testimonials';
import { subscribeLatestScraps } from '../modules/social/scraps.service';
import { readComment } from '../modules/social/comments.service';
import { subscribeLatestCommentedPost } from '../modules/social/posts.service';
import type { Post } from '../lib/posts';
import type { Scrap } from '../lib/scraps';
import { useCurrentUser } from './useAuth';
import { useBlockedUsers } from './useBlockedUsers';
import { useIsOffline } from './useConnection';
import { useContactRequests, useSentRequests } from './useContactRequests';
import { useContacts } from './useContacts';
import { useConversations } from './useConversations';
import { useInAppNotice } from './useInAppNotice';
import { usePublicProfiles } from './usePublicProfiles';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

type InAppNoticesOptions = {
  /** Contato do chat em foco, ou `null` (sem aviso dessa conversa). */
  getFocusedChatContactId: () => string | null;
  /** Grupo do chat em foco, ou `null`. */
  getFocusedGroupId: () => string | null;
  /** Dono da tela Recados em foco, ou `null`. */
  getFocusedScrapsOwnerUid: () => string | null;
  /** Dono da tela Depoimentos em foco, ou `null`. */
  getFocusedTestimonialsOwnerUid: () => string | null;
  /** Postagem em foco (autor e id), ou `null`. */
  getFocusedPost?: () => { authorUid: string; postId: string } | null;
  openTarget: (target: NoticeTarget) => void;
};

const NO_FOCUSED_POST = () => null;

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

/** Nome e foto do perfil público na mensagem, no recado e no depoimento, quando já chegaram (D33). */
function withPublicProfile(
  event: DisplayableNotice,
  people: PublicPeople,
): DisplayableNotice {
  if (
    event.kind === 'scrap' ||
    event.kind === 'testimonial' ||
    event.kind === 'comment'
  ) {
    const author = people.get(event.authorUid);
    return author === undefined
      ? event
      : { ...event, authorName: author.name, authorPhoto: author.photo };
  }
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
  getFocusedGroupId,
  getFocusedScrapsOwnerUid,
  getFocusedTestimonialsOwnerUid,
  getFocusedPost = NO_FOCUSED_POST,
  openTarget,
}: InAppNoticesOptions): void {
  const { uid } = useCurrentUser();
  const notices = useInAppNotice();
  const conversations = useConversations();
  const groups = useSubscription(
    useCallback<Subscribe<GroupConversation[]>>(
      (onData, onError) => subscribeGroupConversations(uid, onData, onError),
      [uid],
    ),
  );
  const latestScrap = useSubscription(
    useCallback<Subscribe<Scrap[]>>(
      (onData, onError) => subscribeLatestScraps(uid, 1, onData, onError),
      [uid],
    ),
  );
  const [scrapTracker] = useState(() => createScrapNoticeTracker(uid));
  const latestCommentedPost = useSubscription(
    useCallback<Subscribe<Post[]>>(
      (onData, onError) => subscribeLatestCommentedPost(uid, onData, onError),
      [uid],
    ),
  );
  const [commentTracker] = useState(createCommentNoticeTracker);
  const pendingTestimonials = useSubscription(
    useCallback<Subscribe<PendingTestimonial[]>>(
      (onData, onError) => subscribePendingTestimonials(uid, onData, onError),
      [uid],
    ),
  );
  const [testimonialTracker] = useState(() =>
    createTestimonialNoticeTracker(uid),
  );
  const blockedUsers = useBlockedUsers();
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

  const blockedIds = new Set(
    (readyData(blockedUsers) ?? []).map(blockedUser => blockedUser.id),
  );
  const latest = useRef({
    isOffline,
    publicProfiles,
    openTarget,
    blockedIds,
    contactList,
  });
  useEffect(() => {
    latest.current = {
      isOffline,
      publicProfiles,
      openTarget,
      blockedIds,
      contactList,
    };
  });

  const contextNow = useCallback(
    (): NoticeContext => ({
      myUid: uid,
      openChatPeerUid: getFocusedChatContactId(),
      openGroupId: getFocusedGroupId(),
      openScrapsOwnerUid: getFocusedScrapsOwnerUid(),
      openTestimonialsOwnerUid: getFocusedTestimonialsOwnerUid(),
      openPost: getFocusedPost(),
      contactIds: tracker.contactIds(),
      blockedIds: latest.current.blockedIds,
      isQuiet: isQuiet(),
      isOfflineBannerVisible: latest.current.isOffline,
      isBlockingOverlayOpen: isBlockingOverlayOpen(),
    }),
    [
      uid,
      getFocusedChatContactId,
      getFocusedGroupId,
      getFocusedScrapsOwnerUid,
      getFocusedTestimonialsOwnerUid,
      getFocusedPost,
      tracker,
      isQuiet,
    ],
  );

  const show = useCallback(
    (event: DisplayableNotice) => {
      const content = noticeContentFor(
        withPublicProfile(event, latest.current.publicProfiles),
      );
      notices.show({
        ...content,
        onPress: () => latest.current.openTarget(content.target),
      });
    },
    [notices],
  );

  const notify = useCallback(
    (events: readonly Exclude<NoticeEvent, GroupSummaryNoticeEvent>[]) => {
      const context = contextNow();
      const allowed = events.filter(event => shouldShowNotice(event, context));
      const newest = allowed[allowed.length - 1];
      if (newest !== undefined) {
        show(newest);
      }
    },
    [contextNow, show],
  );

  // No grupo, o texto precisa de leituras: o aviso só sai se ainda valer depois delas.
  const notifyGroup = useCallback(
    (events: readonly GroupSummaryNoticeEvent[]) => {
      const allowed = events.filter(event =>
        shouldShowNotice(event, contextNow()),
      );
      const newest = allowed[allowed.length - 1];
      if (newest === undefined) {
        return;
      }
      resolveGroupNotice(newest, uid, {
        nameOf: (groupId, memberUid) =>
          noticeMemberName(() => readGroupMember(groupId, memberUid), {
            contactName: latest.current.contactList.find(
              contact => contact.id === memberUid,
            )?.name,
            publicName: latest.current.publicProfiles.get(memberUid)?.name,
            isDeleted: isKnownDeleted(memberUid),
          }),
        readMessage: readGroupMessage,
      })
        .then(notice => {
          if (notice !== null && shouldShowNotice(newest, contextNow())) {
            show(notice);
          }
        })
        .catch(error => console.error(error));
    },
    [uid, contextNow, show],
  );

  // No comentário, o texto e o autor precisam da leitura do comentário (A40):
  // o aviso só sai se ainda valer depois dela.
  const notifyComment = useCallback(
    (candidates: readonly CommentNoticeCandidate[]) => {
      const newest = candidates[candidates.length - 1];
      if (newest === undefined) {
        return;
      }
      readComment({ authorUid: uid, id: newest.postId }, newest.commentId)
        .then(comment => {
          const notice = toCommentNotice(uid, newest, comment, isKnownDeleted);
          if (notice !== null && shouldShowNotice(notice, contextNow())) {
            show(notice);
          }
        })
        .catch(error => console.error(error));
    },
    [uid, contextNow, show],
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
  useEffect(() => {
    notifyGroup(tracker.groups(readyData(groups)));
  }, [tracker, groups, notifyGroup]);
  useEffect(() => {
    notify(scrapTracker.next(readyData(latestScrap), isKnownDeleted));
  }, [scrapTracker, latestScrap, notify]);
  useEffect(() => {
    notifyComment(commentTracker.next(readyData(latestCommentedPost)));
  }, [commentTracker, latestCommentedPost, notifyComment]);
  useEffect(() => {
    notify(
      testimonialTracker.next(readyData(pendingTestimonials), isKnownDeleted),
    );
  }, [testimonialTracker, pendingTestimonials, notify]);

  // A faixa "Sem conexão" tira o aviso visível (D36).
  useEffect(() => {
    if (isOffline) {
      notices.hide();
    }
  }, [isOffline, notices]);

  // Ao sair da conta, nenhum aviso fica na tela.
  useEffect(() => () => notices.hide(), [notices]);
}
