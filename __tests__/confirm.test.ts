import { Alert, type AlertButton } from 'react-native';
import {
  chooseDestructive,
  confirmAction,
  confirmDestructive,
} from '../src/lib/confirm';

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
      expect.any(Object),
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

describe('confirmAction', () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  beforeEach(() => alertSpy.mockClear());

  it('should use the default style for the confirm button (unblock is not destructive)', () => {
    confirmAction({
      title: 'Desbloquear Bia?',
      message:
        'Esta pessoa não volta para seus contatos. Para conversar, envie um novo pedido.',
      confirmLabel: 'Desbloquear',
      onConfirm: jest.fn(),
    });

    const buttons: AlertButton[] = alertSpy.mock.calls[0]?.[2] ?? [];
    expect(buttons.map(({ text, style }) => ({ text, style }))).toEqual([
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Desbloquear', style: 'default' },
    ]);
  });

  it('should run the action only when the confirm button is pressed', () => {
    const onConfirm = jest.fn();
    confirmAction({
      title: 'Desbloquear Bia?',
      confirmLabel: 'Desbloquear',
      onConfirm,
    });

    const buttons: AlertButton[] = alertSpy.mock.calls[0]?.[2] ?? [];
    buttons[0]?.onPress?.();
    expect(onConfirm).not.toHaveBeenCalled();
    buttons[1]?.onPress?.();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('chooseDestructive', () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  beforeEach(() => alertSpy.mockClear());

  const shownButtons = (): AlertButton[] => alertSpy.mock.calls[0]?.[2] ?? [];

  it('should show the destructive choices in order and "Cancelar" last', () => {
    chooseDestructive({
      title: 'Apagar mensagem?',
      message: 'Escolha para quem apagar.',
      choices: [
        { label: 'Apagar para todos', onPress: jest.fn() },
        { label: 'Apagar para mim', onPress: jest.fn() },
      ],
    });

    expect(shownButtons().map(({ text, style }) => ({ text, style }))).toEqual([
      { text: 'Apagar para todos', style: 'destructive' },
      { text: 'Apagar para mim', style: 'destructive' },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  });

  it('should run only the chosen action', () => {
    const forEveryone = jest.fn();
    const forMe = jest.fn();
    chooseDestructive({
      title: 'Apagar mensagem?',
      choices: [
        { label: 'Apagar para todos', onPress: forEveryone },
        { label: 'Apagar para mim', onPress: forMe },
      ],
    });

    shownButtons()[1]?.onPress?.();

    expect(forMe).toHaveBeenCalledTimes(1);
    expect(forEveryone).not.toHaveBeenCalled();
  });
});
