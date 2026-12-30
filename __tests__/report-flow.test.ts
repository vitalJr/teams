// Denunciar (FR-SOC-015, W48): sem conexão nada é gravado; já denunciado
// (Q-SOC-11 = A) só bloqueia de novo ou não grava nada; a negação repete sem
// o bloqueio quando ele chegou por outro aparelho.
import { sendReportWithChecks } from '../src/modules/social/report-flow';
import type { ReportTarget } from '../src/lib/reports';
import { TimeoutError } from '../src/lib/timeout';

const mockWriteReport = jest.fn();
const mockReadHasReported = jest.fn();
const mockReadHasBlocked = jest.fn();
const mockBlockUser = jest.fn();
jest.mock('../src/modules/contacts/contacts.service', () => ({
  blockUser: (...args: unknown[]) => mockBlockUser(...args),
}));
jest.mock('../src/modules/social/reports.service', () => ({
  writeReport: (...args: unknown[]) => mockWriteReport(...args),
  readHasReported: (...args: unknown[]) => mockReadHasReported(...args),
  readHasBlocked: (...args: unknown[]) => mockReadHasBlocked(...args),
}));

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
const target: ReportTarget = {
  contentType: 'scrap',
  authorUid: 'bob',
  authorName: 'Bob',
  ownerUid: 'alice',
  contentId: 's1',
  text: 'oi',
};
const blockCopy = { id: 'bob', name: 'Bob', email: 'bob@x.com' };
const send = (changes: Partial<Parameters<typeof sendReportWithChecks>[0]> = {}) =>
  sendReportWithChecks({
    isConnected: true,
    reporterUid: 'carol',
    target,
    reason: 'harassment',
    blockCopy,
    isAuthorBlocked: false,
    ...changes,
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockWriteReport.mockResolvedValue(undefined);
  mockReadHasReported.mockResolvedValue(false);
  mockReadHasBlocked.mockResolvedValue(false);
  mockBlockUser.mockResolvedValue(undefined);
});

it('should report and block in one write', async () => {
  await expect(send()).resolves.toEqual({ status: 'sent', didBlock: true });
  expect(mockWriteReport).toHaveBeenCalledWith({
    reporterUid: 'carol',
    target,
    reason: 'harassment',
    blockCopy,
  });
});

it('should report without blocking again when the author is already blocked', async () => {
  await expect(send({ isAuthorBlocked: true })).resolves.toEqual({ status: 'sent', didBlock: false });
  expect(mockWriteReport).toHaveBeenCalledWith(expect.objectContaining({ blockCopy: null }));
});

it('should write nothing and say there is no connection when offline', async () => {
  await expect(send({ isConnected: false })).resolves.toEqual({
    status: 'failed',
    message: 'Sem conexão com a internet.',
  });
  expect(mockWriteReport).not.toHaveBeenCalled();
});

it('should fail with the retry message after 15 s without an answer', async () => {
  mockWriteReport.mockRejectedValue(new TimeoutError());
  await expect(send()).resolves.toEqual({
    status: 'failed',
    message: 'Não foi possível enviar a denúncia. Tente de novo.',
  });
  // Só a leitura de antes; depois do tempo esgotado não há conferência.
  expect(mockReadHasReported).toHaveBeenCalledTimes(1);
});

it('should only block again, with no new report, when I already reported it and unblocked the author', async () => {
  mockReadHasReported.mockResolvedValue(true);
  await expect(send()).resolves.toEqual({ status: 'alreadyReported', didBlock: true });
  expect(mockWriteReport).not.toHaveBeenCalled();
  expect(mockBlockUser).toHaveBeenCalledWith(blockCopy);
});

it('should write nothing when I already reported it and the author is still blocked', async () => {
  mockReadHasReported.mockResolvedValue(true);
  mockReadHasBlocked.mockResolvedValue(true);
  await expect(send()).resolves.toEqual({ status: 'alreadyReported', didBlock: false });
  expect(mockWriteReport).not.toHaveBeenCalled();
  expect(mockBlockUser).not.toHaveBeenCalled();
});

it('should take the already-reported path when the full write is denied because the entry exists', async () => {
  mockReadHasReported.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  mockWriteReport.mockRejectedValue(denied());
  await expect(send()).resolves.toEqual({ status: 'alreadyReported', didBlock: true });
  expect(mockWriteReport).toHaveBeenCalledTimes(1);
  expect(mockBlockUser).toHaveBeenCalledTimes(1);
});

it('should fail when blocking again does not reach the server', async () => {
  mockReadHasReported.mockResolvedValue(true);
  mockBlockUser.mockRejectedValue(new TimeoutError());
  await expect(send()).resolves.toMatchObject({ status: 'failed' });
});

it('should write again without the block when it arrived from another device', async () => {
  mockWriteReport.mockRejectedValueOnce(denied());
  mockReadHasBlocked.mockResolvedValue(true);
  await expect(send()).resolves.toEqual({ status: 'sent', didBlock: false });
  expect(mockWriteReport).toHaveBeenLastCalledWith(expect.objectContaining({ blockCopy: null }));
});

it('should fail when the rules deny for another reason (content gone or access lost)', async () => {
  mockWriteReport.mockRejectedValue(denied());
  await expect(send()).resolves.toEqual({
    status: 'failed',
    message: 'Não foi possível enviar a denúncia. Tente de novo.',
  });
  expect(mockWriteReport).toHaveBeenCalledTimes(1);
});

it('should not retry when the author was already known as blocked and the write is denied', async () => {
  mockWriteReport.mockRejectedValue(denied());
  await expect(send({ isAuthorBlocked: true })).resolves.toMatchObject({ status: 'failed' });
  expect(mockReadHasBlocked).not.toHaveBeenCalled();
});

it('should fail when the check after a denial fails', async () => {
  mockWriteReport.mockRejectedValue(denied());
  mockReadHasReported.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('offline'));
  await expect(send()).resolves.toMatchObject({ status: 'failed' });
});
