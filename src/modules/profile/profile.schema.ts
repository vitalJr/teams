import { z } from 'zod';
import { NAME_MAX_LENGTH, NameSchema } from '../auth/auth.schema';

/** Prefixo obrigatório da foto compacta (BR-PRF-002). */
export const PROFILE_PHOTO_PREFIX = 'data:image/jpeg;base64,';
/**
 * Tamanho máximo da data URL inteira da foto compacta (BR-PRF-002, Q-DM-4 = B):
 * prefixo de 23 caracteres + base64 de um JPEG de até 15 KiB (15.360 bytes).
 */
export const PROFILE_PHOTO_MAX_LENGTH = 20503;

/** Formato completo aceito pelas regras: prefixo + base64 com até 2 `=` no fim. */
export const PROFILE_PHOTO_PATTERN =
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

/** Mensagem da FR-PRF-002 quando a foto não cabe no limite. */
export const PHOTO_UNUSABLE_MESSAGE =
  'Não foi possível usar esta imagem. Escolha outra.';

/**
 * Foto compacta pronta para gravar em `publicProfiles/{uid}/photo`
 * (BR-PRF-002): o mesmo formato e limite das regras. O app valida a data URL
 * gerada antes de gravar; se falhar, tenta qualidade menor e, por fim, mostra
 * `PHOTO_UNUSABLE_MESSAGE`.
 */
export const ProfilePhotoSchema = z
  .string()
  .max(PROFILE_PHOTO_MAX_LENGTH, PHOTO_UNUSABLE_MESSAGE)
  .regex(PROFILE_PHOTO_PATTERN, PHOTO_UNUSABLE_MESSAGE);

/**
 * `/publicProfiles/{uid}` (DM-6): nome e foto que o dono, os contatos e quem tem
 * pedido pendente com ele podem ler. Fonte da verdade do nome exibido
 * (BR-PRF-003). As regras garantem o formato. Uma `photo` fora do formato é
 * descartada (vira iniciais) sem invalidar o nome.
 */
export const PublicProfileSchema = z.object({
  name: z.string().min(1).max(NAME_MAX_LENGTH),
  photo: ProfilePhotoSchema.optional().catch(undefined),
  updatedAt: z.number().int().nonnegative(),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

/**
 * Tela Editar perfil (FR-PRF-001): o nome segue as regras do cadastro
 * (BR-PRF-001: 1 a 60 caracteres, sem espaços nas pontas, aplicados pelo trim).
 */
export const EditProfileInputSchema = z.object({ name: NameSchema });
export type EditProfileInput = z.infer<typeof EditProfileInputSchema>;
