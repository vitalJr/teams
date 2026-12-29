import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  newScrapAnnouncement,
  unseenArrivedIds,
  type Scrap,
} from '../lib/scraps';

const NOTHING_SEEN: ReadonlySet<string> = new Set();

/**
 * Recados que entraram ao vivo em Meus recados (BR-SOC-013, design social
 * §4): quantos ainda não apareceram na tela (pílula "{n} novos recados") e o
 * anúncio "Novo recado de {nome}" uma vez por recado.
 */
export function useArrivedScraps(
  scraps: readonly Scrap[],
  arrivedIds: ReadonlySet<string>,
  authorNameOf: (scrap: Scrap) => string,
) {
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(NOTHING_SEEN);
  const announcedIds = useRef(new Set<string>());

  useEffect(() => {
    const newest = scraps.find(
      scrap => arrivedIds.has(scrap.id) && !announcedIds.current.has(scrap.id),
    );
    arrivedIds.forEach(scrapId => announcedIds.current.add(scrapId));
    if (newest !== undefined) {
      AccessibilityInfo.announceForAccessibility(
        newScrapAnnouncement(authorNameOf(newest)),
      );
    }
  }, [scraps, arrivedIds, authorNameOf]);

  const markVisible = useCallback((visibleIds: readonly string[]) => {
    setSeenIds(current => {
      const unseen = visibleIds.filter(scrapId => !current.has(scrapId));
      return unseen.length === 0 ? current : new Set([...current, ...unseen]);
    });
  }, []);

  return {
    unseenCount: unseenArrivedIds(arrivedIds, seenIds).length,
    markVisible,
  };
}
