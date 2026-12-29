import { useCallback } from 'react';
import { newScrapAnnouncement, type Scrap } from '../lib/scraps';
import { useArrivedItems } from './useArrivedItems';

/**
 * Recados que entraram ao vivo em Meus recados (BR-SOC-013, design social
 * §4): pílula "{n} novos recados" e o anúncio "Novo recado de {nome}".
 */
export function useArrivedScraps(
  scraps: readonly Scrap[],
  arrivedIds: ReadonlySet<string>,
  authorNameOf: (scrap: Scrap) => string,
) {
  const announcementOf = useCallback(
    (scrap: Scrap) => newScrapAnnouncement(authorNameOf(scrap)),
    [authorNameOf],
  );
  return useArrivedItems(scraps, arrivedIds, announcementOf);
}
