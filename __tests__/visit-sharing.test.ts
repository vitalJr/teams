// Ligar/desligar as visitas (STEP-SOC-08, W45/W46): sem conexão não grava,
// 10 s sem resposta é falha e a chave só volta quando a gravação termina.
import { changeVisitSharing } from '../src/modules/social/visit-sharing';
import { VISIT_SETTING_TIMEOUT_MS } from '../src/lib/visits';

afterEach(() => {
  jest.useRealTimers();
});

it('should write nothing without connection', async () => {
  const save = jest.fn(async () => undefined);
  const onSettled = jest.fn();
  await expect(changeVisitSharing({ isConnected: false, save, onSettled })).resolves.toBe('offline');
  expect(save).not.toHaveBeenCalled();
  expect(onSettled).toHaveBeenCalled();
});

it('should report saved when the server confirms', async () => {
  const onSettled = jest.fn();
  await expect(
    changeVisitSharing({ isConnected: true, save: async () => undefined, onSettled }),
  ).resolves.toBe('saved');
  expect(onSettled).toHaveBeenCalled();
});

it('should report failed when the server refuses', async () => {
  await expect(
    changeVisitSharing({
      isConnected: true,
      save: () => Promise.reject(new Error('denied')),
      onSettled: jest.fn(),
    }),
  ).resolves.toBe('failed');
});

it('should report failed after 10 s and settle only when the write really ends', async () => {
  jest.useFakeTimers();
  let finishWrite: () => void = () => undefined;
  const onSettled = jest.fn();
  const result = changeVisitSharing({
    isConnected: true,
    save: () => new Promise<void>(resolve => (finishWrite = resolve)),
    onSettled,
  });
  jest.advanceTimersByTime(VISIT_SETTING_TIMEOUT_MS);
  await expect(result).resolves.toBe('failed');
  expect(onSettled).not.toHaveBeenCalled();
  finishWrite();
  await Promise.resolve();
  expect(onSettled).toHaveBeenCalled();
});
