import { onValue, type Query } from 'firebase/database';
import type { z } from 'zod';

export type Unsubscribe = () => void;

export type WithId<T> = T & { id: string };

/**
 * Escuta um nó `{ [id]: item }` e entrega a lista validada pelo schema Zod.
 * Itens que não batem com o schema são descartados (e avisados em dev).
 * Retorna a função que cancela o listener — chame no cleanup do useEffect.
 */
export function subscribeList<S extends z.ZodType<Record<string, unknown>>>(
  query: Query,
  schema: S,
  onData: (items: WithId<z.infer<S>>[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query,
    snapshot => {
      const items: WithId<z.infer<S>>[] = [];
      snapshot.forEach(child => {
        const parsed = schema.safeParse(child.val());
        if (parsed.success && child.key !== null) {
          items.push({ ...parsed.data, id: child.key });
        } else if (__DEV__) {
          console.warn(`Registro inválido ignorado em ${child.ref.toString()}`);
        }
        return false; // continua iterando
      });
      onData(items);
    },
    onError,
  );
}
