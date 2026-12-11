import { onValue, type DataSnapshot, type Query } from 'firebase/database';
import type { z } from 'zod';

export type Unsubscribe = () => void;

export type WithId<T> = T & { id: string };

/**
 * Lê um nó `{ [id]: item }` como lista validada pelo schema Zod, na ordem da
 * consulta. Itens que não batem com o schema são descartados (e avisados em dev).
 */
export function parseList<S extends z.ZodType<Record<string, unknown>>>(
  snapshot: DataSnapshot,
  schema: S,
): WithId<z.infer<S>>[] {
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
  return items;
}

/**
 * Escuta um nó `{ [id]: item }` e entrega a lista validada (ver `parseList`).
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
    snapshot => onData(parseList(snapshot, schema)),
    onError,
  );
}
