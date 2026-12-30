import { z } from 'zod';
import type { MyReportRef } from '../../lib/reports';

/** `socialOut/{uid}/reports/{k}`: a minha denúncia de um conteúdo (rules-design §38.2). */
export const MyReportSchema = z.object({
  authorUid: z.string().min(1),
  reportId: z.string().min(1),
});

/** `socialOut/{uid}/reports` inteiro; entradas fora do formato saem. */
export function parseMyReports(value: unknown): MyReportRef[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([contentKey, entry]) => {
    const parsed = MyReportSchema.safeParse(entry);
    return parsed.success ? [{ contentKey, ...parsed.data }] : [];
  });
}
