import { z } from 'zod';

export const NAME_MAX_LENGTH = 60;
export const PASSWORD_MIN_LENGTH = 6;

export const NameSchema = z
  .string()
  .trim()
  .min(1, 'Informe seu nome.')
  .max(
    NAME_MAX_LENGTH,
    `O nome pode ter no máximo ${NAME_MAX_LENGTH} caracteres.`,
  );

export const EmailSchema = z
  .string()
  .trim()
  .min(1, 'Digite seu e-mail.')
  .pipe(z.email('E-mail inválido.'));

/** Senha de uma conta nova. */
export const NewPasswordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
  );

/** Senha digitada no login (só não pode estar vazia). */
export const PasswordSchema = z.string().min(1, 'Digite sua senha.');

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
  password: NewPasswordSchema,
});
export type SignUpInput = z.infer<typeof SignUpInputSchema>;

export const SignInInputSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
});
export type SignInInput = z.infer<typeof SignInInputSchema>;
