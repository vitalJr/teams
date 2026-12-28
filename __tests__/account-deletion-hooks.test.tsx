// Hooks da exclusão da conta (STEP-DEL-02): senha das telas, conferência do
// resultado incerto, o próprio marcador e o reforço dos listeners negados.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import {
  useOwnDeletionWatch,
  useUncertainDeletionCheck,
} from '../src/hooks/useAccountDeletion';
import { useDeletionPasswordForm } from '../src/hooks/useDeletionPasswordForm';
import { useSubscription, type Subscribe } from '../src/hooks/useSubscription';
import { AppError } from '../src/lib/errors';
import { onListenerDenied } from '../src/lib/listener-denials';

let mockIsConnected = true;
jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
}));

const mockWatchOwnDeletion = jest.fn((_uid: string) => () => undefined);
const mockRecheckOwnDeletion = jest.fn(async (_uid: string) => undefined);
const mockCheckUncertain = jest.fn(async (_uid: string) => undefined);
const mockStopUncertainCheck = jest.fn();
jest.mock('../src/modules/account/account-deletion.service', () => ({
  watchOwnDeletion: (uid: string) => mockWatchOwnDeletion(uid),
  recheckOwnDeletion: (uid: string) => mockRecheckOwnDeletion(uid),
  checkUncertainDeletion: (uid: string) => mockCheckUncertain(uid),
  stopUncertainCheck: () => mockStopUncertainCheck(),
  subscribeAccountDeletion: () => () => undefined,
  getAccountDeletionState: () => ({ phase: 'none' }),
}));

type PasswordForm = ReturnType<typeof useDeletionPasswordForm>;

let root: Root;
let form: PasswordForm;

async function render(element: React.ReactElement) {
  await act(async () => {
    root.render(element);
  });
}

beforeEach(() => {
  root = createRoot();
  mockIsConnected = true;
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

function PasswordFormProbe({
  action,
  initialError,
}: {
  action: (password: string) => Promise<void>;
  initialError?: string | null;
}) {
  form = useDeletionPasswordForm(action, initialError);
  return null;
}

const typePassword = async (password: string) =>
  act(async () => form.onChangeText(password));
const submit = async () => act(async () => form.submit());

describe('useDeletionPasswordForm', () => {
  it('should show "Digite sua senha." on the field and not call the action when empty', async () => {
    const action = jest.fn(async () => undefined);
    await render(<PasswordFormProbe action={action} />);

    await submit();

    expect(form.fieldError).toBe('Digite sua senha.');
    expect(action).not.toHaveBeenCalled();
  });

  it('should show the offline message without calling the action', async () => {
    mockIsConnected = false;
    const action = jest.fn(async () => undefined);
    await render(<PasswordFormProbe action={action} />);
    await typePassword('secret');

    await submit();

    expect(form.message).toBe('Sem conexão com a internet.');
    expect(action).not.toHaveBeenCalled();
  });

  it('should show "Senha incorreta." on the field and keep the typed value', async () => {
    const action = jest.fn(async () => {
      throw new AppError('wrong-current-password', 'Senha incorreta.');
    });
    await render(<PasswordFormProbe action={action} />);
    await typePassword('wrong');

    await submit();

    expect(form.fieldError).toBe('Senha incorreta.');
    expect(form.message).toBeNull();
    expect(form.value).toBe('wrong');
  });

  it('should clear the wrong password error when the user types again', async () => {
    const action = jest.fn(async () => {
      throw new AppError('wrong-current-password', 'Senha incorreta.');
    });
    await render(<PasswordFormProbe action={action} />);
    await typePassword('wrong');
    await submit();

    await typePassword('wrong2');

    expect(form.fieldError).toBeNull();
  });

  it('should show the deletion failure above the button and clear the field', async () => {
    const action = jest.fn(async () => {
      throw new AppError(
        'account-deletion-failed',
        'Não foi possível excluir sua conta. Tente novamente.',
      );
    });
    await render(<PasswordFormProbe action={action} />);
    await typePassword('secret');

    await submit();

    expect(form.message).toBe(
      'Não foi possível excluir sua conta. Tente novamente.',
    );
    expect(form.value).toBe('');
  });

  it('should show the too-many-requests message above the button', async () => {
    const action = jest.fn(async () => {
      throw Object.assign(new Error('blocked'), {
        code: 'auth/too-many-requests',
      });
    });
    await render(<PasswordFormProbe action={action} />);
    await typePassword('secret');

    await submit();

    expect(form.message).toBe(
      'Muitas tentativas. Tente novamente em alguns minutos.',
    );
  });

  it('should ignore a second tap while the deletion is running', async () => {
    const action = jest.fn(() => new Promise<void>(() => undefined));
    await render(<PasswordFormProbe action={action} />);
    await typePassword('secret');

    await act(async () => {
      form.submit();
      form.submit();
    });

    expect(action).toHaveBeenCalledTimes(1);
    expect(form.isRunning).toBe(true);
  });

  it('should start with the error of the return from the uncertain result', async () => {
    await render(
      <PasswordFormProbe
        action={async () => undefined}
        initialError="Não foi possível excluir sua conta. Tente novamente."
      />,
    );

    expect(form.message).toBe(
      'Não foi possível excluir sua conta. Tente novamente.',
    );
    expect(form.value).toBe('');
  });
});

function UncertainProbe() {
  useUncertainDeletionCheck('alice');
  return null;
}

describe('useUncertainDeletionCheck', () => {
  it('should check right away when the screen opens connected', async () => {
    await render(<UncertainProbe />);

    expect(mockCheckUncertain).toHaveBeenCalledWith('alice');
  });

  it('should hide "Verificando…" while offline and check again when the connection returns', async () => {
    mockIsConnected = false;
    await render(<UncertainProbe />);
    expect(mockStopUncertainCheck).toHaveBeenCalled();
    expect(mockCheckUncertain).not.toHaveBeenCalled();

    mockIsConnected = true;
    await render(<UncertainProbe />);

    expect(mockCheckUncertain).toHaveBeenCalledTimes(1);
  });
});

function OwnDeletionProbe() {
  useOwnDeletionWatch('alice');
  return null;
}

const deniedError = () =>
  Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

function DeniedSubscriptionProbe({
  subscribe,
}: {
  subscribe: Subscribe<string>;
}) {
  useSubscription(subscribe);
  return null;
}

describe('useOwnDeletionWatch', () => {
  it('should listen to my own marker during the session', async () => {
    await render(<OwnDeletionProbe />);

    expect(mockWatchOwnDeletion).toHaveBeenCalledWith('alice');
  });

  it('should check my marker when a listener is denied', async () => {
    const subscribe: Subscribe<string> = (_onData, onError) => {
      onError(deniedError());
      return () => undefined;
    };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await render(
      <>
        <OwnDeletionProbe />
        <DeniedSubscriptionProbe subscribe={subscribe} />
      </>,
    );

    expect(mockRecheckOwnDeletion).toHaveBeenCalledWith('alice');
    jest.mocked(console.error).mockRestore();
  });
});

describe('useSubscription', () => {
  it('should report a listener cancelled by the rules', async () => {
    const onDenied = jest.fn();
    const stopListening = onListenerDenied(onDenied);
    const subscribe: Subscribe<string> = (_onData, onError) => {
      onError(deniedError());
      return () => undefined;
    };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await render(<DeniedSubscriptionProbe subscribe={subscribe} />);

    expect(onDenied).toHaveBeenCalledTimes(1);
    stopListening();
    jest.mocked(console.error).mockRestore();
  });

  it('should not report other listener errors', async () => {
    const onDenied = jest.fn();
    const stopListening = onListenerDenied(onDenied);
    const subscribe: Subscribe<string> = (_onData, onError) => {
      onError(new Error('network'));
      return () => undefined;
    };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await render(<DeniedSubscriptionProbe subscribe={subscribe} />);

    expect(onDenied).not.toHaveBeenCalled();
    stopListening();
    jest.mocked(console.error).mockRestore();
  });
});
