// Leituras com limite de simultâneas (W30 com muitas curtidas, revisão do SOC-05).
import { mapWithConcurrency } from '../src/lib/concurrency';

const nextTick = () => new Promise<void>(resolve => setImmediate(() => resolve()));

describe('mapWithConcurrency', () => {
  it('should keep at most the limit in flight and finish a list of 5,000', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const items = Array.from({ length: 5000 }, (_unused, itemIndex) => itemIndex);

    const results = await mapWithConcurrency(items, 50, async item => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await nextTick();
      inFlight -= 1;
      return item * 2;
    });

    expect(maxInFlight).toBe(50);
    expect(results).toHaveLength(5000);
    expect(results[4999]).toBe(9998);
  });

  it('should keep the order of the items even when they finish out of order', async () => {
    const results = await mapWithConcurrency([30, 10, 20], 3, async delay => {
      await new Promise(resolve => setTimeout(resolve, delay));
      return delay;
    });

    expect(results).toEqual([30, 10, 20]);
  });

  it('should return an empty list for no items', async () => {
    await expect(mapWithConcurrency([], 50, async item => item)).resolves.toEqual([]);
  });

  it('should reject with the first error and start nothing new after it', async () => {
    const started: number[] = [];

    await expect(
      mapWithConcurrency([1, 2, 3, 4], 1, async item => {
        started.push(item);
        if (item === 2) throw new Error('falhou');
        return item;
      }),
    ).rejects.toThrow('falhou');
    expect(started).toEqual([1, 2]);
  });
});
