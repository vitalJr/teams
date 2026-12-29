import { newestCreatedAt, type Scrap } from '../../lib/scraps';

/** Recado novo no meu perfil (BR-SOC-013, FR-SOC-003). */
export type ScrapNoticeEvent = {
  kind: 'scrap';
  /** Eu: o toque abre Meus recados. */
  ownerUid: string;
  scrapId: string;
  authorUid: string;
  authorName: string;
  /** Do perfil público, quando o autor é um contato já escutado (D33). */
  authorPhoto?: string;
  text: string;
  /** O autor tem marcador de exclusão conhecido nesta sessão: sem aviso. */
  isAuthorDeleted: boolean;
};

/**
 * Recados novos a partir de `scraps/me` (o mais recente, ao vivo). A primeira
 * lista vira a base; depois, só o que tem `createdAt` acima do maior já visto
 * (apagar o mais novo não avisa nada). `undefined` (ainda não chegou ou
 * falhou): a próxima lista vira a base de novo, como nos outros avisos.
 */
export function createScrapNoticeTracker(ownerUid: string) {
  let newestSeen: number | null = null;

  return {
    next(
      latest: readonly Scrap[] | undefined,
      isDeleted: (uid: string) => boolean,
    ): ScrapNoticeEvent[] {
      if (latest === undefined) {
        newestSeen = null;
        return [];
      }
      const newestInList = newestCreatedAt(latest) ?? 0;
      if (newestSeen === null) {
        newestSeen = newestInList;
        return [];
      }
      const baseline = newestSeen;
      newestSeen = Math.max(baseline, newestInList);
      return latest
        .filter(scrap => scrap.createdAt > baseline)
        .map(scrap => ({
          kind: 'scrap',
          ownerUid,
          scrapId: scrap.id,
          authorUid: scrap.authorUid,
          authorName: scrap.authorName,
          text: scrap.text,
          isAuthorDeleted: isDeleted(scrap.authorUid),
        }));
    },
  };
}
