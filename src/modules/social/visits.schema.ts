import { z } from 'zod';
import type { Visit } from '../../lib/visits';

/** `visitSettings/{uid}` (data-model §3.4). Ausente ou inválido = desligado. */
export const VisitSettingsSchema = z.object({
  shareVisits: z.boolean(),
  updatedAt: z.number(),
});

/** `visits/{ownerUid}/{visitorUid}`; o visitante vem da chave. */
export const VisitSchema = z.object({ visitedAt: z.number() });

/** "Compartilhar minhas visitas" ligado? Desligado por padrão (BR-SOC-010). */
export function parseShareVisits(value: unknown): boolean {
  const parsed = VisitSettingsSchema.safeParse(value);
  return parsed.success && parsed.data.shareVisits;
}

/** Uma visita (`visits/{o}/{v}`); `null` quando não existe ou está fora do formato. */
export function parseVisitedAt(value: unknown): number | null {
  const parsed = VisitSchema.safeParse(value);
  return parsed.success ? parsed.data.visitedAt : null;
}

/** `visits/{ownerUid}` inteiro como lista; itens fora do formato saem. */
export function parseVisits(value: unknown): Visit[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([visitorUid, entry]) => {
    const visitedAt = parseVisitedAt(entry);
    return visitedAt === null ? [] : [{ visitorUid, visitedAt }];
  });
}

/** `socialOut/{uid}/visits`: os donos dos perfis que visitei. */
export function parseVisitedOwnerUids(value: unknown): string[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value)
    .filter(([, entry]) => entry === true)
    .map(([ownerUid]) => ownerUid);
}
