// Envio de recado (STEP-SOC-02, FR-SOC-003, BR-SOC-003): conferências e
// textos das recusas.
import { TimeoutError } from '../src/lib/timeout';
import {
  forgetScrapSendsForTests,
  sendScrapWithChecks,
} from '../src/modules/social/scrap-send-flow';

const mockSendScrap = jest.fn();
const mockReadMyLastScrapAt = jest.fn();
jest.mock('../src/modules/social/scraps.service', () => ({
  sendScrap: (...args: unknown[]) => mockSendScrap(...args),
  readMyLastScrapAt: (...args: unknown[]) => mockReadMyLastScrapAt(...args),
}));

const mockGetMyProfile = jest.fn();
const mockRetryIfMyNameWasStale = jest.fn();
jest.mock('../src/modules/auth/auth.service', () => ({
  getMyProfile: () => mockGetMyProfile(),
  retryIfMyNameWasStale: (...args: unknown[]) => mockRetryIfMyNameWasStale(...args),
}));

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

let serverTime = 100000;
const send = (overrides: { isConnected?: boolean } = {}) =>
  sendScrapWithChecks({
    isConnected: overrides.isConnected ?? true,
    serverNow: () => serverTime,
    authorUid: 'bruno',
    ownerUid: 'ana',
    text: 'Feliz aniversário!',
  });

beforeEach(() => {
  jest.clearAllMocks();
  forgetScrapSendsForTests();
  serverTime = 100000;
  mockGetMyProfile.mockResolvedValue({ name: 'Bruno', email: 'b@x.com' });
  mockSendScrap.mockResolvedValue(undefined);
  mockReadMyLastScrapAt.mockResolvedValue(null);
  // Sem nome novo: devolve o erro original, como o serviço real.
  mockRetryIfMyNameWasStale.mockImplementation((error: unknown) => Promise.reject(error));
});

describe('sendScrapWithChecks', () => {
  it('should send with my name from users/me', async () => {
    await expect(send()).resolves.toEqual({ status: 'sent' });
    expect(mockSendScrap).toHaveBeenCalledWith({
      authorUid: 'bruno',
      authorName: 'Bruno',
      ownerUid: 'ana',
      text: 'Feliz aniversário!',
    });
  });

  it('should not write anything without connection', async () => {
    await expect(send({ isConnected: false })).resolves.toEqual({
      status: 'failed',
      message: 'Sem conexão com a internet.',
    });
    expect(mockSendScrap).not.toHaveBeenCalled();
  });

  it('should refuse a second scrap within 10 s of this session without writing', async () => {
    await send();
    serverTime += 9999;
    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Aguarde alguns segundos para enviar outro recado.',
    });
    expect(mockSendScrap).toHaveBeenCalledTimes(1);
  });

  it('should accept a second scrap 10 s later', async () => {
    await send();
    serverTime += 10000;
    await expect(send()).resolves.toEqual({ status: 'sent' });
  });

  it('should show the interval message when the rules deny within 10 s of the server mark', async () => {
    mockSendScrap.mockRejectedValue(denied());
    mockReadMyLastScrapAt.mockResolvedValue(serverTime - 3000);
    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Aguarde alguns segundos para enviar outro recado.',
    });
    expect(mockRetryIfMyNameWasStale).not.toHaveBeenCalled();
  });

  it('should show "Não foi possível enviar o recado." when blocked in the middle', async () => {
    mockSendScrap.mockRejectedValue(denied());
    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível enviar o recado.',
    });
  });

  it('should try again once with the fresh name when mine was stale', async () => {
    mockSendScrap.mockRejectedValueOnce(denied()).mockResolvedValueOnce(undefined);
    mockRetryIfMyNameWasStale.mockImplementation(
      (_error: unknown, _used: unknown, write: (profile: { name: string }) => Promise<void>) =>
        write({ name: 'Bruno Novo' }),
    );
    await expect(send()).resolves.toEqual({ status: 'sent' });
    expect(mockSendScrap).toHaveBeenLastCalledWith(
      expect.objectContaining({ authorName: 'Bruno Novo' }),
    );
  });

  it('should ask to try again after 15 s without an answer', async () => {
    mockSendScrap.mockRejectedValue(new TimeoutError());
    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível enviar o recado. Tente de novo.',
    });
  });

  it('should treat a failure reading the interval mark as a failed send', async () => {
    mockSendScrap.mockRejectedValue(denied());
    mockReadMyLastScrapAt.mockRejectedValue(new TimeoutError());
    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível enviar o recado.',
    });
  });

  it('should not start the session interval after a failed send', async () => {
    mockSendScrap.mockRejectedValueOnce(new TimeoutError());
    await send();
    await expect(send()).resolves.toEqual({ status: 'sent' });
  });
});
