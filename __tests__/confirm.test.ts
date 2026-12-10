import { Alert, type AlertButton } from 'react-native';
import { confirmDestructive } from '../src/lib/confirm';

describe('confirmDestructive', () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  beforeEach(() => alertSpy.mockClear());

  function shownButtons(): AlertButton[] {
    return alertSpy.mock.calls[0]?.[2] ?? [];
  }

  it('should ask for confirmation with a cancel and a destructive button', () => {
    confirmDestructive({
      title: 'Sair da conta?',
      message: 'Você precisará entrar de novo com seu e-mail e senha.',
      confirmLabel: 'Sair',
      onConfirm: jest.fn(),
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Sair da conta?',
      'Você precisará entrar de novo com seu e-mail e senha.',
      expect.any(Array),
    );
    expect(shownButtons().map(({ text, style }) => ({ text, style }))).toEqual([
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive' },
    ]);
  });

  it('should run the action only when the destructive button is pressed', () => {
    const onConfirm = jest.fn();
    confirmDestructive({ title: 'Sair?', confirmLabel: 'Sair', onConfirm });

    expect(onConfirm).not.toHaveBeenCalled();
    shownButtons()[1]?.onPress?.();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('should use a custom label for the cancel button', () => {
    confirmDestructive({
      title: 'Cancelar pedido?',
      confirmLabel: 'Cancelar pedido',
      cancelLabel: 'Voltar',
      onConfirm: jest.fn(),
    });

    expect(shownButtons()[0]?.text).toBe('Voltar');
  });
});
