import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { isNearEnd, newestMessageAction } from '../lib/new-messages';
import { useReduceMotion } from './useReduceMotion';

type NewestMessage = { id: string; senderUid: string };

/**
 * Mantém a leitura no lugar quando chega mensagem longe do fim e controla o
 * botão "Novas mensagens" / "ir para o fim" da lista invertida do chat (FR-HIS-002).
 */
export function useNewMessagesButton<T>(
  newest: NewestMessage | undefined,
  myUid: string,
) {
  const listRef = useRef<FlatList<T>>(null);
  const isReduceMotion = useReduceMotion();
  const viewportHeight = useRef(0);
  const scrollOffset = useRef(0);
  const previousNewestId = useRef(newest?.id);
  const isScrollToEndPending = useRef(false);
  const [isFarFromEnd, setIsFarFromEnd] = useState(false);
  const [hasNewMessages, setHasNewMessages] = useState(false);

  const scrollToEnd = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: !isReduceMotion });
    setHasNewMessages(false);
  }, [isReduceMotion]);

  const newestId = newest?.id;
  const newestSenderUid = newest?.senderUid;

  useEffect(() => {
    const action = newestMessageAction(
      previousNewestId.current,
      newestId === undefined || newestSenderUid === undefined
        ? undefined
        : { id: newestId, senderUid: newestSenderUid },
      myUid,
      isNearEnd(scrollOffset.current, viewportHeight.current),
    );
    previousNewestId.current = newestId;
    if (action === 'scrollToEnd') {
      // A lista mantém a posição (maintainVisibleContentPosition) quando a
      // mensagem nova é desenhada, desfazendo uma rolagem feita antes disso:
      // rola de novo no quadro seguinte à mudança de tamanho do conteúdo.
      isScrollToEndPending.current = true;
      scrollToEnd();
    } else if (action === 'showNewMessages') {
      setHasNewMessages(true);
    }
  }, [newestId, newestSenderUid, myUid, scrollToEnd]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
      const isNear = isNearEnd(scrollOffset.current, viewportHeight.current);
      setIsFarFromEnd(!isNear);
      if (isNear) {
        setHasNewMessages(false);
      }
    },
    [],
  );

  const onContentSizeChange = useCallback(() => {
    if (isScrollToEndPending.current) {
      isScrollToEndPending.current = false;
      requestAnimationFrame(scrollToEnd);
    }
  }, [scrollToEnd]);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    viewportHeight.current = event.nativeEvent.layout.height;
  }, []);

  return {
    listRef,
    onScroll,
    onLayout,
    onContentSizeChange,
    scrollToEnd,
    isButtonVisible: isFarFromEnd || hasNewMessages,
    hasNewMessages,
  };
}
