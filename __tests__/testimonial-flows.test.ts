// Escrever, editar e aprovar depoimentos (STEP-SOC-03, FR-SOC-005, FR-SOC-006):
// conferências antes de gravar e os textos das recusas.
import type { PendingTestimonial } from '../src/lib/testimonials';
import { TimeoutError } from '../src/lib/timeout';
import {
  approveTestimonialWithChecks,
  saveTestimonialWithChecks,
} from '../src/modules/social/testimonial-flows';

const mockWriteTestimonial = jest.fn();
const mockApproveTestimonial = jest.fn();
const mockReadPendingTestimonial = jest.fn();
jest.mock('../src/modules/social/testimonials.service', () => ({
  writeTestimonial: (...args: unknown[]) => mockWriteTestimonial(...args),
  approveTestimonial: (...args: unknown[]) => mockApproveTestimonial(...args),
  readPendingTestimonial: (...args: unknown[]) => mockReadPendingTestimonial(...args),
}));

const mockGetMyProfile = jest.fn();
const mockRetryIfMyNameWasStale = jest.fn();
jest.mock('../src/modules/auth/auth.service', () => ({
  getMyProfile: () => mockGetMyProfile(),
  retryIfMyNameWasStale: (...args: unknown[]) => mockRetryIfMyNameWasStale(...args),
}));

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

const shownPending: PendingTestimonial = {
  authorUid: 'bruno',
  authorName: 'Bruno',
  text: 'Ótima pessoa',
  createdAt: 100,
  updatedAt: 200,
  wasApproved: false,
};

const save = (overrides: { isConnected?: boolean; isEdit?: boolean } = {}) =>
  saveTestimonialWithChecks({
    isConnected: overrides.isConnected ?? true,
    isEdit: overrides.isEdit ?? false,
    authorUid: 'bruno',
    ownerUid: 'ana',
    text: 'Ótima pessoa',
  });

const approve = (isConnected = true) =>
  approveTestimonialWithChecks({ isConnected, ownerUid: 'ana', pending: shownPending });

beforeEach(() => {
  jest.clearAllMocks();
  mockGetMyProfile.mockResolvedValue({ name: 'Bruno', email: 'b@x.com' });
  mockWriteTestimonial.mockResolvedValue(undefined);
  mockApproveTestimonial.mockResolvedValue(undefined);
  // Sem nome novo: devolve o erro original, como o serviço real.
  mockRetryIfMyNameWasStale.mockImplementation((error: unknown) => Promise.reject(error));
});

describe('saveTestimonialWithChecks (W35)', () => {
  it('should write with my name from users/me', async () => {
    await expect(save()).resolves.toEqual({ status: 'done' });
    expect(mockWriteTestimonial).toHaveBeenCalledWith({
      authorUid: 'bruno',
      authorName: 'Bruno',
      ownerUid: 'ana',
      text: 'Ótima pessoa',
    });
  });

  it('should not write anything without connection', async () => {
    await expect(save({ isConnected: false })).resolves.toEqual({
      status: 'failed',
      message: 'Sem conexão com a internet.',
    });
    expect(mockWriteTestimonial).not.toHaveBeenCalled();
  });

  it('should retry once with my fresh name when the first write is denied', async () => {
    mockWriteTestimonial.mockRejectedValueOnce(denied());
    mockRetryIfMyNameWasStale.mockImplementation(
      (_error: unknown, _profile: unknown, write: (fresh: { name: string }) => Promise<void>) =>
        write({ name: 'Bruno Lima' }),
    );

    await expect(save()).resolves.toEqual({ status: 'done' });
    expect(mockWriteTestimonial).toHaveBeenLastCalledWith(
      expect.objectContaining({ authorName: 'Bruno Lima' }),
    );
  });

  it('should re-read and write again when the state changed in the middle (approved while editing)', async () => {
    mockWriteTestimonial.mockRejectedValueOnce(denied());

    await expect(save({ isEdit: true })).resolves.toEqual({ status: 'done' });
    expect(mockWriteTestimonial).toHaveBeenCalledTimes(2);
  });

  it('should say it could not send when the write is denied again (access lost)', async () => {
    mockWriteTestimonial.mockRejectedValue(denied());

    await expect(save()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível enviar o depoimento.',
    });
  });

  it('should explain a send timeout', async () => {
    mockWriteTestimonial.mockRejectedValue(new TimeoutError());

    await expect(save()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível enviar o depoimento. Tente de novo.',
    });
  });

  it('should explain a save timeout when editing', async () => {
    mockWriteTestimonial.mockRejectedValue(new TimeoutError());

    await expect(save({ isEdit: true })).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível salvar o depoimento. Tente de novo.',
    });
  });
});

describe('approveTestimonialWithChecks (W36)', () => {
  it('should approve the shown pending testimonial', async () => {
    await expect(approve()).resolves.toEqual({ status: 'done' });
    expect(mockApproveTestimonial).toHaveBeenCalledWith('ana', shownPending);
  });

  it('should not write anything without connection', async () => {
    await expect(approve(false)).resolves.toEqual({
      status: 'failed',
      message: 'Sem conexão com a internet.',
    });
    expect(mockApproveTestimonial).not.toHaveBeenCalled();
  });

  it('should say it no longer exists when the author deleted it in the middle', async () => {
    mockApproveTestimonial.mockRejectedValue(denied());
    mockReadPendingTestimonial.mockResolvedValue(null);

    await expect(approve()).resolves.toEqual({
      status: 'failed',
      message: 'Este depoimento não existe mais.',
    });
  });

  it('should say it changed when the author edited it in the middle', async () => {
    mockApproveTestimonial.mockRejectedValue(denied());
    mockReadPendingTestimonial.mockResolvedValue({
      ...shownPending,
      text: 'Texto novo',
      updatedAt: 300,
    });

    await expect(approve()).resolves.toEqual({
      status: 'failed',
      message: 'Este depoimento foi alterado. Confira de novo.',
    });
  });

  it('should give the generic failure when it is denied for another reason', async () => {
    mockApproveTestimonial.mockRejectedValue(denied());
    mockReadPendingTestimonial.mockResolvedValue(shownPending);

    await expect(approve()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível aprovar o depoimento. Tente de novo.',
    });
  });

  it('should give the generic failure when the re-read also fails', async () => {
    mockApproveTestimonial.mockRejectedValue(denied());
    mockReadPendingTestimonial.mockRejectedValue(new Error('offline'));

    await expect(approve()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível aprovar o depoimento. Tente de novo.',
    });
  });
});
