import type { z } from 'zod';
import { AppError } from './errors';

/** Valida entrada com Zod; o primeiro problema vira AppError com mensagem amigável. */
export function parseInput<S extends z.ZodType>(
  schema: S,
  input: unknown,
): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }
  throw new AppError(
    'validation',
    result.error.issues[0]?.message ?? 'Dados inválidos.',
  );
}

/** Mensagem do primeiro problema do valor, ou `null` se ele for válido (erro de campo). */
export function fieldError(schema: z.ZodType, value: unknown): string | null {
  const result = schema.safeParse(value);
  return result.success
    ? null
    : result.error.issues[0]?.message ?? 'Valor inválido.';
}
