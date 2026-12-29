import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { unseenArrivedIds } from '../lib/scraps';

const NOTHING_SEEN: ReadonlySet<string> = new Set();

/**
 * Itens que entraram ao vivo com a tela aberta (BR-SOC-013, design social
 * §4): quantos ainda não apareceram na tela (pílula "{n} novos …") e o
 * anúncio do leitor de tela uma vez por item (`announcementOf`).
 */
export function useArrivedItems<Item extends { id: string }>(
  items: readonly Item[],
  arrivedIds: ReadonlySet<string>,
  announcementOf: (item: Item) => string,
) {
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(NOTHING_SEEN);
  const announcedIds = useRef(new Set<string>());

  useEffect(() => {
    const newest = items.find(
      item => arrivedIds.has(item.id) && !announcedIds.current.has(item.id),
    );
    arrivedIds.forEach(itemId => announcedIds.current.add(itemId));
    if (newest !== undefined) {
      AccessibilityInfo.announceForAccessibility(announcementOf(newest));
    }
  }, [items, arrivedIds, announcementOf]);

  const markVisible = useCallback((visibleIds: readonly string[]) => {
    setSeenIds(current => {
      const unseen = visibleIds.filter(itemId => !current.has(itemId));
      return unseen.length === 0 ? current : new Set([...current, ...unseen]);
    });
  }, []);

  return {
    unseenCount: unseenArrivedIds(arrivedIds, seenIds).length,
    markVisible,
  };
}
