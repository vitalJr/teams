import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** Navegação usada fora das telas (avisos dentro do app). */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** Contato do chat em foco (a tela Chat no topo da navegação), ou `null`. */
export function focusedChatContactId(): string | null {
  if (!navigationRef.isReady()) {
    return null;
  }
  const route = navigationRef.getCurrentRoute();
  const params = route?.params;
  if (
    route?.name !== 'Chat' ||
    params === undefined ||
    !('contactId' in params) ||
    typeof params.contactId !== 'string'
  ) {
    return null;
  }
  return params.contactId;
}

/** Grupo do chat em foco (a tela GroupChat no topo da navegação), ou `null`. */
export function focusedGroupId(): string | null {
  if (!navigationRef.isReady()) {
    return null;
  }
  const route = navigationRef.getCurrentRoute();
  const params = route?.params;
  if (
    route?.name !== 'GroupChat' ||
    params === undefined ||
    !('groupId' in params) ||
    typeof params.groupId !== 'string'
  ) {
    return null;
  }
  return params.groupId;
}

/** Dono da tela Recados em foco (no topo da navegação), ou `null`. */
export function focusedScrapsOwnerUid(): string | null {
  return focusedOwnerUidOf('Scraps');
}

/** Dono da tela Depoimentos em foco (qualquer segmento), ou `null`. */
export function focusedTestimonialsOwnerUid(): string | null {
  return focusedOwnerUidOf('Testimonials');
}

function focusedOwnerUidOf(routeName: 'Scraps' | 'Testimonials'): string | null {
  if (!navigationRef.isReady()) {
    return null;
  }
  const route = navigationRef.getCurrentRoute();
  const params = route?.params;
  if (
    route?.name !== routeName ||
    params === undefined ||
    !('ownerUid' in params) ||
    typeof params.ownerUid !== 'string'
  ) {
    return null;
  }
  return params.ownerUid;
}

/** Postagem em foco (a tela Postagem no topo da navegação), ou `null`. */
export function focusedPost(): { authorUid: string; postId: string } | null {
  if (!navigationRef.isReady()) {
    return null;
  }
  const route = navigationRef.getCurrentRoute();
  const params = route?.params;
  if (
    route?.name !== 'Post' ||
    params === undefined ||
    !('authorUid' in params) ||
    !('postId' in params) ||
    typeof params.authorUid !== 'string' ||
    typeof params.postId !== 'string'
  ) {
    return null;
  }
  return { authorUid: params.authorUid, postId: params.postId };
}
