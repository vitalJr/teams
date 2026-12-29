import { StackActions } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { OPEN_PROFILE_HINT } from '../../components/contacts/ContactActionsSheet';
import type { ColorTokens } from '../../components/theme';
import {
  Avatar,
  EmptyState,
  ErrorState,
  ListItem,
  SkeletonList,
} from '../../components/ui';
import { useAuthorDisplay } from '../../hooks/useAuthorDisplay';
import { useLikesList } from '../../hooks/useLikesList';
import { useThemedStyles } from '../../hooks/useTheme';
import { LIKES_ERROR_TITLE, NO_LIKES_TEXT } from '../../lib/likes';
import type { RootScreenProps } from '../../navigation/types';

/**
 * "Curtidas" (FR-SOC-010, design social SOC-05): contatos com foto e chevron
 * (abrem o perfil); quem não é contato com iniciais, sem toque; bloqueados e
 * contas excluídas não aparecem.
 */
export function PostLikesScreen({ navigation, route }: RootScreenProps<'PostLikes'>) {
  const styles = useThemedStyles(createStyles);
  const { authorUid, postId } = route.params;
  const view = useLikesList(authorUid, postId);
  const likes = useMemo(() => (view.status === 'ready' ? view.likes : []), [view]);
  const displayOf = useAuthorDisplay(
    useMemo(
      () => likes.map(like => ({ authorUid: like.uid, authorName: like.authorName })),
      [likes],
    ),
  );

  if (view.status === 'loading') {
    return <SkeletonList />;
  }
  if (view.status === 'error') {
    return (
      <ErrorState title={LIKES_ERROR_TITLE} message={view.message} onRetry={view.retry} />
    );
  }
  if (likes.length === 0) {
    return <EmptyState icon="thumbs-up-outline" title={NO_LIKES_TEXT} />;
  }

  return (
    <FlatList
      style={styles.list}
      data={likes}
      keyExtractor={like => like.uid}
      renderItem={({ item: like }) => {
        const author = displayOf({ authorUid: like.uid, authorName: like.authorName });
        return (
          <ListItem
            title={author.name}
            leading={<Avatar name={author.name} uid={like.uid} photo={author.photo} size="md" />}
            hasChevron={author.isContact}
            accessibilityHint={author.isContact ? OPEN_PROFILE_HINT : undefined}
            onPress={
              author.isContact
                ? () =>
                    navigation.dispatch(
                      StackActions.push('ContactProfile', {
                        contactId: like.uid,
                        name: author.name,
                      }),
                    )
                : undefined
            }
          />
        );
      }}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    list: { flex: 1, backgroundColor: c.surface },
  });
