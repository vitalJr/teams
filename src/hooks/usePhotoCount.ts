import { useCallback } from 'react';
import { subscribePhotoCount } from '../modules/social/posts.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/**
 * Quantas postagens com foto eu tenho (A37, BR-SOC-005), ao vivo; `null`
 * enquanto não chegou (a regra garante o limite de qualquer jeito).
 */
export function usePhotoCount(): number | null {
  const { uid } = useCurrentUser();
  const count = useSubscription(
    useCallback<Subscribe<number>>(
      (onData, onError) => subscribePhotoCount(uid, onData, onError),
      [uid],
    ),
  );
  return count.status === 'ready' ? count.data : null;
}
