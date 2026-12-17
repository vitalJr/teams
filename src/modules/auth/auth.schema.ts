import { z } from 'zod';

export const NAME_MAX_LENGTH = 60;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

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

/** Quantidade de caracteres como a pessoa vê (pontos de código: um emoji conta 1). */
const characterCount = (value: string) => Array.from(value).length;

/** Senha nova (BR-ACS-001): de 8 a 128 caracteres, qualquer caractere. */
export const NewPasswordSchema = z
  .string()
  .refine(
    value => characterCount(value) >= PASSWORD_MIN_LENGTH,
    `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
  )
  .refine(
    value => characterCount(value) <= PASSWORD_MAX_LENGTH,
    `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`,
  );

/**
 * Senha digitada no login (só não pode estar vazia): contas antigas com 6 ou 7
 * caracteres continuam entrando (S-ACS-2).
 */
export const PasswordSchema = z.string().min(1, 'Digite sua senha.');

/**
 * Perfil salvo em `/users/{uid}`. Na leitura a verificação é mínima (BR-SEC-004):
 * perfis antigos com nome fora das regras atuais (ex.: " Ana ") continuam válidos.
 */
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

/**
 * "Senha atual" da tela Trocar senha (BR-ACS-007): só não pode estar vazia,
 * para contas antigas com 6 ou 7 caracteres poderem trocar (S-ACS-2).
 */
export const CurrentPasswordSchema = z
  .string()
  .min(1, 'Digite sua senha atual.');

export const SAME_PASSWORD_MESSAGE = 'A nova senha deve ser diferente da atual.';

/** Troca de senha (FR-ACS-003): a nova segue a BR-ACS-001 e difere da atual. */
export const ChangePasswordInputSchema = z
  .object({
    currentPassword: CurrentPasswordSchema,
    newPassword: NewPasswordSchema,
  })
  .refine(input => input.newPassword !== input.currentPassword, {
    message: SAME_PASSWORD_MESSAGE,
    path: ['newPassword'],
  });
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;

/** "Complete seu cadastro": o nome segue as regras do cadastro (BR-SEC-004). */
export const CompleteProfileInputSchema = z.object({ name: NameSchema });
export type CompleteProfileInput = z.infer<typeof CompleteProfileInputSchema>;
