import { z } from 'zod';
import { RICH_PROFILE_FIELDS, type RichProfile } from '../../lib/rich-profile';

/**
 * `socialProfiles/{uid}` (data-model §3.4). Leitura tolerante: campo fora do
 * formato fica de fora; nó ausente ou inválido = perfil vazio.
 */
export const SocialProfileSchema = z.object({
  mood: z.string().optional().catch(undefined),
  aboutMe: z.string().optional().catch(undefined),
  interests: z.string().optional().catch(undefined),
  updatedAt: z.number().optional().catch(undefined),
});

/** Só os campos de texto preenchidos; `null` quando nada foi preenchido. */
export function parseSocialProfile(value: unknown): RichProfile | null {
  const parsed = SocialProfileSchema.safeParse(value);
  if (!parsed.success) {
    return null;
  }
  const profile: RichProfile = {};
  RICH_PROFILE_FIELDS.forEach(field => {
    const text = parsed.data[field];
    if (text !== undefined && text !== '') {
      profile[field] = text;
    }
  });
  return Object.keys(profile).length === 0 ? null : profile;
}
