import { z } from 'zod';
import type { WrittenScrapRef } from '../../lib/scraps';

/** `scraps/{dono}/{id}` (data-model §3.4); o id vem da chave. */
export const ScrapSchema = z.object({
  authorUid: z.string().min(1),
  authorName: z.string(),
  text: z.string(),
  createdAt: z.number(),
});

const WrittenScrapSchema = z.object({ ownerUid: z.string().min(1) });

/** `socialOut/me/scraps` como lista; entradas fora do formato ficam de fora. */
export function parseWrittenScraps(value: unknown): WrittenScrapRef[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([scrapId, entry]) => {
    const parsed = WrittenScrapSchema.safeParse(entry);
    return parsed.success ? [{ scrapId, ownerUid: parsed.data.ownerUid }] : [];
  });
}
