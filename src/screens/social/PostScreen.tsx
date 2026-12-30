import { useHeaderHeight } from '@react-navigation/elements';
import React, { useCallback, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { MessageComposer } from '../../components/chat/MessageComposer';
import { AccessNote } from '../../components/social/AccessNote';
import { CommentList } from '../../components/social/CommentList';
import { PostCard } from '../../components/social/PostCard';
import { PostLikesFooter } from '../../components/social/PostLikesFooter';
import { PostListSkeleton } from '../../components/social/PostListSkeleton';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  ConnectionBanner,
  EmptyState,
  ErrorState,
  type ActionSheetItem,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useAuthorDisplay } from '../../hooks/useAuthorDisplay';
import { useIsOffline } from '../../hooks/useConnection';
import { useDeleteComment } from '../../hooks/useDeleteComment';
import { useBecameTrueWhileOpen } from '../../hooks/useBecameTrueWhileOpen';
import { useNow } from '../../hooks/useNow';
import { useOwnerAccess } from '../../hooks/useOwnerAccess';
import { usePost } from '../../hooks/usePost';
import { usePostActions } from '../../hooks/usePostActions';
import { usePostAuthors } from '../../hooks/usePostAuthors';
import { usePostComments } from '../../hooks/usePostComments';
import { usePostLikes } from '../../hooks/usePostLikes';
import { useReportItem } from '../../hooks/useReportItem';
import { useSendComment } from '../../hooks/useSendComment';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  canDeleteComment,
  commentAccessibilityLabel,
  COMMENT_COUNTER_FROM,
  COMMENT_MAX_LENGTH,
  COMMENT_PLACEHOLDER,
  DELETE_COMMENT_LABEL,
  GO_BACK_LABEL,
  POST_GONE_TITLE,
  type Comment,
} from '../../lib/comments';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import { formatSocialDate } from '../../lib/dates';
import { ACCOUNT_DELETED_MESSAGE } from '../../lib/deleted-users';
import type { Post } from '../../lib/posts';
import { canReport, commentReportTarget } from '../../lib/reports';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'Post'>;

/**
 * "Postagem" (FR-SOC-011, FR-SOC-012, design social SOC-06): o cartão
 * completo, os comentários e o composer fixo embaixo. Postagem apagada:
 * "Esta postagem não existe mais" + "Voltar"; perda de acesso com a tela
 * aberta: o mesmo estado do perfil (FR-SOC-002).
 */
export function PostScreen({ navigation, route }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const headerHeight = useHeaderHeight();
  const { uid } = useCurrentUser();
  const { authorUid, postId } = route.params;
  const isOwn = authorUid === uid;
  const isOffline = useIsOffline();
  const {
    isOwnerDeleted: isAuthorDeleted,
    wasOwnerDeletedWhileOpen: wasAuthorDeletedWhileOpen,
    isFormerContact,
    wasRemovedWhileOpen,
  } = useOwnerAccess(authorUid, isOwn);
  const live = usePost(authorUid, postId);
  const wasDeniedWhileOpen = useBecameTrueWhileOpen(
    live.status === 'ready' ? live.data.access === 'denied' : undefined,
  );

  let body: React.ReactNode;
  if (isAuthorDeleted) {
    body = (
      <AccessNote
        icon="person-outline"
        message={ACCOUNT_DELETED_MESSAGE}
        isAnnounced={wasAuthorDeletedWhileOpen}
      />
    );
  } else if (isFormerContact || (live.status === 'ready' && live.data.access === 'denied')) {
    body = (
      <AccessNote
        icon="person-remove-outline"
        message={NOT_CONTACTS_MESSAGE}
        isAnnounced={wasRemovedWhileOpen || wasDeniedWhileOpen}
      />
    );
  } else if (live.status === 'loading') {
    body = <PostListSkeleton />;
  } else if (live.status === 'error') {
    body = <ErrorState message={live.message} onRetry={live.retry} />;
  } else if (live.data.access === 'allowed' && live.data.value === null) {
    body = (
      <EmptyState
        icon="document-text-outline"
        title={POST_GONE_TITLE}
        action={{ title: GO_BACK_LABEL, onPress: () => navigation.goBack() }}
      />
    );
  } else if (live.data.access === 'allowed' && live.data.value !== null) {
    body = (
      <PostDetail
        post={live.data.value}
        focusComposer={route.params.focusComposer === true}
        onDeleted={() => navigation.goBack()}
        onOpenProfile={(contactId, name) =>
          navigation.push('ContactProfile', { contactId, name })
        }
      />
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ConnectionBanner isVisible={isOffline} />
      {body}
    </KeyboardAvoidingView>
  );
}

function PostDetail({
  post,
  focusComposer,
  onDeleted,
  onOpenProfile,
}: {
  post: Post;
  focusComposer: boolean;
  onDeleted: () => void;
  onOpenProfile: (contactId: string, name: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const now = useNow();
  const view = usePostComments(post);
  const wereCommentsDeniedWhileOpen = useBecameTrueWhileOpen(
    view.status === 'loading' ? undefined : view.status === 'denied',
  );
  const actions = usePostActions(onDeleted);
  // A postagem apagada aparece pela escuta da tela; nada a tirar daqui.
  const likeFor = usePostLikes(useCallback(() => undefined, []));
  const postAuthor = usePostAuthors(useMemo(() => [post], [post]))(post);
  const requestDelete = useDeleteComment(post);
  const reportItem = useReportItem();
  const [menuComment, setMenuComment] = useState<Comment | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const [scrollToEndRequest, setScrollToEndRequest] = useState(0);
  const comments = useMemo(() => (view.status === 'ready' ? view.comments : []), [view]);
  const authorOf = useAuthorDisplay(comments);
  const dateOf = (comment: Comment) => formatSocialDate(comment.createdAt, now);

  const header = (
    <PostCard
      post={post}
      authorName={postAuthor.name}
      authorPhoto={postAuthor.photo}
      dateText={formatSocialDate(post.createdAt, now)}
      onPressAuthor={
        post.authorUid === uid ? undefined : () => onOpenProfile(post.authorUid, postAuthor.name)
      }
      onOpenMenu={actions.menuFor(post, postAuthor.name)}
      onReport={actions.reportFor(post, postAuthor.name)}
      onOpenPhoto={() => actions.openPhoto(post, postAuthor.name)}
      footer={
        <PostLikesFooter
          {...likeFor(post)}
          comments={{
            count: post.commentCount,
            onComment: () => setFocusRequest(current => current + 1),
            onOpenComments: () => setScrollToEndRequest(current => current + 1),
          }}
        />
      }
    />
  );

  // Só o permitido (design social §4): "Apagar comentário" e/ou "Denunciar" (SOC-09).
  const menuItems: ActionSheetItem[] = [];
  if (menuComment !== null && canDeleteComment(menuComment, post.authorUid, uid)) {
    menuItems.push({
      label: DELETE_COMMENT_LABEL,
      icon: 'trash-outline',
      isDestructive: true,
      onPress: () => requestDelete(menuComment),
    });
  }
  if (menuComment !== null && canReport(menuComment.authorUid, uid)) {
    menuItems.push(
      reportItem(commentReportTarget(menuComment, post, authorOf(menuComment).name)),
    );
  }

  return (
    <>
      <View style={styles.body}>
        {view.status === 'ready' ? (
          <CommentList
            comments={view.comments}
            arrivedIds={view.arrivedIds}
            header={header}
            authorOf={authorOf}
            dateOf={dateOf}
            accessibilityLabelOf={comment =>
              commentAccessibilityLabel(authorOf(comment).name, dateOf(comment), comment.text)
            }
            reportFor={comment =>
              canReport(comment.authorUid, uid)
                ? reportItem(commentReportTarget(comment, post, authorOf(comment).name)).onPress
                : undefined
            }
            menuFor={comment =>
              canDeleteComment(comment, post.authorUid, uid) ||
              canReport(comment.authorUid, uid)
                ? () => setMenuComment(comment)
                : undefined
            }
            onPressAuthor={(comment, author) => onOpenProfile(comment.authorUid, author.name)}
            hasMore={view.hasMore}
            isLoadingMore={view.isLoadingMore}
            loadMoreError={view.loadMoreError}
            onLoadMore={view.loadMore}
            scrollToEndRequest={scrollToEndRequest}
          />
        ) : (
          <CommentsState
            view={view}
            header={header}
            isDeniedAnnounced={wereCommentsDeniedWhileOpen}
          />
        )}
      </View>
      {view.status !== 'denied' && (
        <CommentComposer
          post={post}
          autoFocus={focusComposer}
          focusRequest={focusRequest}
          onSent={() => setScrollToEndRequest(current => current + 1)}
        />
      )}
      <ActionSheet
        isVisible={menuComment !== null}
        items={menuItems}
        onClose={() => setMenuComment(null)}
      />
      <ActionSheet {...actions.sheet} />
    </>
  );
}

/** Comentários carregando, com erro ou negados: o cartão da postagem continua visível. */
function CommentsState({
  view,
  header,
  isDeniedAnnounced,
}: {
  view: Exclude<ReturnType<typeof usePostComments>, { status: 'ready' }>;
  header: React.ReactElement;
  isDeniedAnnounced: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.state}>
      {header}
      {view.status === 'error' && <ErrorState message={view.message} onRetry={view.retry} />}
      {view.status === 'denied' && (
        <AccessNote
          icon="person-remove-outline"
          message={NOT_CONTACTS_MESSAGE}
          isAnnounced={isDeniedAnnounced}
        />
      )}
    </View>
  );
}

/** Composer fixo (padrão do chat, sem anexo). O texto fica quando o envio falha. */
function CommentComposer({
  post,
  autoFocus,
  focusRequest,
  onSent,
}: {
  post: Post;
  autoFocus: boolean;
  focusRequest: number;
  onSent: () => void;
}) {
  const [text, setText] = useState('');
  const { send, isSending } = useSendComment(post);

  return (
    <MessageComposer
      text={text}
      onChangeText={setText}
      placeholder={COMMENT_PLACEHOLDER}
      maxLength={COMMENT_MAX_LENGTH}
      counterFrom={COMMENT_COUNTER_FROM}
      isSending={isSending}
      autoFocus={autoFocus}
      focusRequest={focusRequest}
      onSend={() => {
        send(text)
          .then(isSent => {
            if (isSent) {
              setText('');
              onSent();
            }
          })
          .catch(error => console.error(error));
      }}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    body: { flex: 1 },
    state: { flex: 1, paddingTop: spacing.md, gap: spacing.md },
  });
