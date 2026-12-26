import { z } from 'zod';
import {
  DEFAULT_PRIVACY_SETTINGS,
  type PresenceState,
  type PrivacySettings,
} from '../../lib/presence';
import type { TypingEntry } from '../../lib/typing';

/** Chave de conexão (`push().key`), o mesmo formato que as regras aceitam. */
const ConnectionIdSchema = z.string().regex(/^[-_A-Za-z0-9]{1,40}$/);

/** `presence/{uid}` (data-model §3.1): uma conexão por sessão em primeiro plano. */
export const PresenceSchema = z.object({
  connections: z.record(ConnectionIdSchema, z.literal(true)).optional(),
  lastSeenAt: z.number().optional(),
});

/** `privacySettings/{uid}` (data-model §3.1), sempre gravado inteiro (W28). */
export const PrivacySettingsSchema = z.object({
  showPresence: z.boolean(),
  showReadReceipts: z.boolean(),
  updatedAt: z.number(),
});

/** Nó ausente ou inválido = sem presença (sem subtítulo). */
export function parsePresence(value: unknown): PresenceState | null {
  const parsed = PresenceSchema.safeParse(value);
  if (!parsed.success) {
    return null;
  }
  const isOnline = Object.keys(parsed.data.connections ?? {}).length > 0;
  const lastSeenAt = parsed.data.lastSeenAt ?? null;
  return isOnline || lastSeenAt !== null ? { isOnline, lastSeenAt } : null;
}

/** Leitura tolerante: ausente ou inválido = tudo ligado (S-PRS-1). */
export function parsePrivacySettings(value: unknown): PrivacySettings {
  const parsed = PrivacySettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_PRIVACY_SETTINGS;
}

/** `typing/{chatId}/{uid}` (W27, rules-design §19). */
export const TypingEntrySchema = z.object({
  startedAt: z.number(),
  updatedAt: z.number(),
});

/** Nó do chat inteiro; entradas inválidas são ignoradas. */
export function parseTypingEntries(
  value: unknown,
): Record<string, TypingEntry> {
  if (value === null || typeof value !== 'object') {
    return {};
  }
  const entries: Record<string, TypingEntry> = {};
  for (const [typerUid, entry] of Object.entries(value)) {
    const parsed = TypingEntrySchema.safeParse(entry);
    if (parsed.success) {
      entries[typerUid] = parsed.data;
    }
  }
  return entries;
}
