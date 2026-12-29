import { useCallback, useMemo } from 'react';
import type { PostAuthor } from '../components/social/PostList';
import type { Post } from '../lib/posts';
import { useCurrentUser } from './useAuth';
import { useContacts } from './useContacts';
import { useMyProfile } from './useMyProfile';
import { usePublicProfiles } from './usePublicProfiles';

/**
 * Nome e foto de quem publicou (D-SOC-6: a postagem não copia o nome): quem
 * lê é sempre o autor ou um contato dele, então vêm do perfil público, com o
 * nome de `contacts` (ou o meu) enquanto ele não chega. O nome abre o perfil.
 */
export function usePostAuthors(
  posts: readonly Pick<Post, 'authorUid'>[],
): (post: Pick<Post, 'authorUid'>) => PostAuthor {
  const { uid } = useCurrentUser();
  const myProfile = useMyProfile();
  const contacts = useContacts();
  const contactNames = useMemo(
    () =>
      new Map(
        contacts.status === 'ready'
          ? contacts.data.map(contact => [contact.id, contact.name])
          : [],
      ),
    [contacts],
  );
  const people = usePublicProfiles([...new Set(posts.map(post => post.authorUid))]);
  const myName = myProfile.status === 'ready' ? myProfile.data.name : '';

  return useCallback(
    (post: Pick<Post, 'authorUid'>) => {
      const person = people.get(post.authorUid);
      const fallbackName =
        post.authorUid === uid ? myName : contactNames.get(post.authorUid) ?? '';
      return {
        name: person?.name ?? fallbackName,
        photo: person?.photo,
        canOpen: true,
      };
    },
    [people, uid, myName, contactNames],
  );
}
