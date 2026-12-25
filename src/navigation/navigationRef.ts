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
