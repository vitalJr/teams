import { z } from 'zod';

export const NAME_MAX_LENGTH = 60;

export const NameSchema = z
  .string()
  .trim()
  .min(1, 'Informe seu nome.')
  .max(
    NAME_MAX_LENGTH,
    `O nome pode ter no máximo ${NAME_MAX_LENGTH} caracteres.`,
  );

export const EmailSchema = z.string().trim().pipe(z.email('E-mail inválido.'));

/** Perfil salvo em `/users/{uid}`. */
export const UserProfileSchema = z.object({
  name: z.string(),
  email: z.string(),
  createdAt: z.number(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const SignUpInputSchema = z.object({
  name: NameSchema,
  email: EmailSchema,
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
});
export type SignUpInput = z.infer<typeof SignUpInputSchema>;

export const SignInInputSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Informe a senha.'),
});
export type SignInInput = z.infer<typeof SignInInputSchema>;
