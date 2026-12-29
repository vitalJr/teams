/**
 * `mapper` para cada item com no máximo `limit` em andamento ao mesmo tempo,
 * mantendo a ordem do resultado. Para muitas leituras por id (ex.: W30 com
 * milhares de curtidas ou comentários): cada leitura tem o próprio prazo, que
 * só começa quando ela sai da fila. O primeiro erro rejeita e nada novo começa.
 */
export async function mapWithConcurrency<Item, Result>(
  items: readonly Item[],
  limit: number,
  mapper: (item: Item) => Promise<Result>,
): Promise<Result[]> {
  const results = new Array<Result>(items.length);
  let nextIndex = 0;
  let hasFailed = false;

  async function worker() {
    while (!hasFailed && nextIndex < items.length) {
      const itemIndex = nextIndex;
      nextIndex += 1;
      try {
        results[itemIndex] = await mapper(items[itemIndex] as Item);
      } catch (error) {
        hasFailed = true;
        throw error;
      }
    }
  }

  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
