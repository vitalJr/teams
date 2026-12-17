import { z } from 'zod';
import { NAME_MAX_LENGTH, NameSchema } from '../auth/auth.schema';

/** Prefixo obrigatório da foto compacta (BR-PRF-002). */
export const PROFILE_PHOTO_PREFIX = 'data:image/jpeg;base64,';
/** Tamanho máximo da foto compacta em caracteres (BR-PRF-002). */
export const PROFILE_PHOTO_MAX_LENGTH = 20000;

/**
 * `/publicProfiles/{uid}` (DM-6): nome e foto que o dono, os contatos e quem tem
 * pedido pendente com ele podem ler. Fonte da verdade do nome exibido
 * (BR-PRF-003). As regras garantem o formato; aqui a leitura é validada igual.
 * `photo` só é gravável a partir do STEP-PRF-02, mas já é aceita na leitura.
 */
export const PublicProfileSchema = z.object({
  name: z.string().min(1).max(NAME_MAX_LENGTH),
  photo: z
    .string()
    .max(PROFILE_PHOTO_MAX_LENGTH)
    .startsWith(PROFILE_PHOTO_PREFIX)
    .optional(),
  updatedAt: z.number().int().nonnegative(),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

/**
 * Tela Editar perfil (FR-PRF-001): o nome segue as regras do cadastro
 * (BR-PRF-001: 1 a 60 caracteres, sem espaços nas pontas, aplicados pelo trim).
 */
export const EditProfileInputSchema = z.object({ name: NameSchema });
export type EditProfileInput = z.infer<typeof EditProfileInputSchema>;
