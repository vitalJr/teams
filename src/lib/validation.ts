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
