import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPostPreview } from '../modules/social/post-images';
import { useIsConnected } from './useConnection';

export type PostPreviewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; uri: string };

/**
 * A prévia de uma postagem com foto (A34, BR-SOC-018): do cache do aparelho
 * quando já baixada, senão do banco. `retry` tenta de novo ("Tocar para
 * tentar de novo"). Liga só quando `isEnabled` (o item apareceu na tela).
 */
export function usePostPreview(
  authorUid: string,
  postId: string,
  isEnabled = true,
) {
  // A conexão só vale numa nova tentativa: não recarrega a prévia já mostrada.
  const connected = useIsConnected();
  const isConnected = useRef(connected);
  isConnected.current = connected;
  const [state, setState] = useState<PostPreviewState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }
    let isCurrent = true;
    setState({ status: 'loading' });
    loadPostPreview(authorUid, postId, isConnected.current).then(
      uri => {
        if (isCurrent) {
          setState({ status: 'loaded', uri });
        }
      },
      () => {
        if (isCurrent) {
          setState({ status: 'error' });
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [authorUid, postId, isEnabled, attempt]);

  const retry = useCallback(() => setAttempt(current => current + 1), []);
  return { state, retry };
}
