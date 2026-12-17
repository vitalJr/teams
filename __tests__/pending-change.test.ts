import { changeFailureMessage } from '../src/lib/pending-change';
import { TimeoutError } from '../src/lib/timeout';
import { AppError } from '../src/lib/errors';

describe('changeFailureMessage', () => {
  it('should say the change is sent later when the connection dropped midway', () => {
    expect(changeFailureMessage('Você bloqueou Bia.', new TimeoutError())).toBe(
      'Você bloqueou Bia. A mudança será enviada quando a conexão voltar.',
    );
  });

  it('should show the friendly message of any other error', () => {
    expect(
      changeFailureMessage(
        'Você desbloqueou Bia.',
        new AppError('unexpected', 'Algo deu errado.'),
      ),
    ).toBe('Algo deu errado.');
  });

  it('should show the permission message when the rules deny the change', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const denial = Object.assign(new Error('denied'), {
      code: 'PERMISSION_DENIED',
    });

    expect(changeFailureMessage('Você bloqueou Bia.', denial)).toBe(
      'Você não tem permissão para esta operação.',
    );
    error.mockRestore();
  });
});
