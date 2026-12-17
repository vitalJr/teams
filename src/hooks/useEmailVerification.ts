import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useSyncExternalStore,
} from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import {
  emailVerificationReducer,
  initialEmailVerificationState,
  isResendOutcomeUnknown,
  isSameSession,
  NOT_YET_CONFIRMED_MESSAGE,
  RESEND_UNCONFIRMED_MESSAGE,
  RESEND_WAIT_MS,
  resendWaitSeconds,
  shouldCheckOnForeground,
  type EmailVerificationEvent,
  type EmailVerificationState,
} from '../lib/email-verification';
import { OFFLINE_MESSAGE, toUserMessage } from '../lib/errors';
import {
  getCurrentUid,
  isEmailVerifiedLocally,
  reloadEmailVerified,
  resendVerificationEmail,
} from '../modules/auth/auth.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

// Um só estado para as abas Conversas e Conta (screens.md §11.1), só na
// memória (BR-ACS-003, 1A). Trocar de conta começa do zero; os resultados
// de chamadas de outra sessão são descartados (`checkEmailVerified`).
let store: { uid: string; state: EmailVerificationState } | null = null;
const listeners = new Set<() => void>();

function stateFor(uid: string): EmailVerificationState {
  return store?.uid === uid ? store.state : initialEmailVerificationState;
}

function dispatch(uid: string, event: EmailVerificationEvent) {
  const previous = stateFor(uid);
  const next = emailVerificationReducer(previous, event);
  store = { uid, state: next };
  // O aviso visível sumiu ("Já confirmei" ou volta para a frente): só o
  // anúncio, sem Snackbar (§11.3).
  if (previous.status === 'unverified' && next.status === 'verified') {
    AccessibilityInfo.announceForAccessibility('E-mail confirmado.');
  }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Conferências feitas uma vez pela Home: na abertura (o aviso só aparece
 * depois dela, §11.7) e, com o aviso visível, sempre que o app volta para a
 * frente, em silêncio (BR-ACS-006, 3B).
 */
export function useEmailVerificationChecks() {
  const { uid } = useCurrentUser();

  useEffect(() => {
    let isMounted = true;
    // A cada abertura da Home (login ou app reaberto) o aviso espera a
    // conferência; só a espera do reenvio continua (§11.7, BR-ACS-003).
    dispatch(uid, { type: 'homeOpened' });
    if (stateFor(uid).status === 'verified') {
      return;
    }
    checkEmailVerified(uid)
      .then(isVerified => {
        if (isMounted && isVerified !== null) {
          dispatch(uid, { type: 'opened', isVerified });
        }
      })
      // Sem internet, vale o valor guardado na sessão.
      .catch(() => {
        if (isMounted && isSameSession(uid, getCurrentUid())) {
          dispatch(uid, {
            type: 'opened',
            isVerified: isEmailVerifiedLocally(uid),
          });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [uid]);

  useEffect(() => {
    let isMounted = true;
    const subscription = AppState.addEventListener('change', appState => {
      if (appState !== 'active' || !shouldCheckOnForeground(stateFor(uid))) {
        return;
      }
      checkEmailVerified(uid)
        .then(isVerified => {
          if (isMounted && isVerified !== null) {
            dispatch(uid, { type: 'foregroundChecked', isVerified });
          }
        })
        // Erros e falta de internet são ignorados nesta conferência.
        .catch(() => undefined);
    });
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [uid]);
}

/**
 * Recarrega a conta `uid`. `null` quando outra conta entrou nesse meio-tempo:
 * o resultado não vale para o aviso desta (troca rápida de conta).
 */
async function checkEmailVerified(uid: string): Promise<boolean | null> {
  if (!isSameSession(uid, getCurrentUid())) {
    return null;
  }
  const isVerified = await reloadEmailVerified();
  return isSameSession(uid, getCurrentUid()) ? isVerified : null;
}

/** Segundos até liberar o reenvio, atualizados a cada segundo durante a espera. */
function useResendWaitSeconds(resentAt: number | null): number {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  // Calculada pelo horário do envio: continua certa ao trocar de aba (§11.4).
  const waitSeconds = resendWaitSeconds(resentAt, Date.now());
  const isWaiting = waitSeconds > 0;

  useEffect(() => {
    if (!isWaiting) {
      return undefined;
    }
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

  return waitSeconds;
}

/** Estado e ações do aviso "Confirme seu e-mail" (FR-ACS-002, screens.md §11). */
export function useEmailVerification() {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // A conexão é conferida no toque (como nos outros fluxos).
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const state = useSyncExternalStore(subscribe, () => stateFor(uid));
  const waitSeconds = useResendWaitSeconds(state.resentAt);

  const confirm = useCallback(async () => {
    if (!isConnectedNow.current) {
      showSnackbar({ message: OFFLINE_MESSAGE });
      return;
    }
    dispatch(uid, { type: 'checkStarted' });
    try {
      const isVerified = await checkEmailVerified(uid);
      if (isVerified === null) {
        return;
      }
      dispatch(uid, { type: 'checkFinished', isVerified });
      // No iOS, a região "polite" do banner não anuncia a troca do texto.
      if (!isVerified && Platform.OS === 'ios') {
        AccessibilityInfo.announceForAccessibility(NOT_YET_CONFIRMED_MESSAGE);
      }
    } catch (error) {
      if (isSameSession(uid, getCurrentUid())) {
        dispatch(uid, { type: 'checkFailed' });
        showSnackbar({ message: toUserMessage(error) });
      }
    }
  }, [uid, showSnackbar]);

  const resend = useCallback(async () => {
    if (!isConnectedNow.current) {
      showSnackbar({ message: OFFLINE_MESSAGE });
      return;
    }
    if (!isSameSession(uid, getCurrentUid())) {
      return;
    }
    dispatch(uid, { type: 'resendStarted' });
    try {
      await resendVerificationEmail();
    } catch (error) {
      if (!isSameSession(uid, getCurrentUid())) {
        return;
      }
      if (isResendOutcomeUnknown(error)) {
        // Pode ter saído: a espera começa, para não duplicar o e-mail.
        startResendWait(uid, 'resendUnconfirmed');
        showSnackbar({ message: RESEND_UNCONFIRMED_MESSAGE });
        return;
      }
      // Inclui "Muitas tentativas…": a espera não começa (§11.4).
      dispatch(uid, { type: 'resendFailed' });
      showSnackbar({ message: toUserMessage(error) });
      return;
    }
    if (!isSameSession(uid, getCurrentUid())) {
      return;
    }
    startResendWait(uid, 'resendSucceeded');
    showSnackbar({ message: 'E-mail reenviado.' });
  }, [uid, showSnackbar]);

  return { state, waitSeconds, confirm, resend };
}

/**
 * Começa a espera de 60 s e, no fim, faz um único anúncio, mesmo com o aviso
 * nas duas abas (§11.4).
 */
function startResendWait(
  uid: string,
  type: 'resendSucceeded' | 'resendUnconfirmed',
) {
  const resentAt = Date.now();
  dispatch(uid, { type, at: resentAt });
  setTimeout(() => {
    const current = stateFor(uid);
    if (current.resentAt === resentAt && current.status === 'unverified') {
      AccessibilityInfo.announceForAccessibility(
        'Você já pode reenviar o e-mail.',
      );
    }
  }, RESEND_WAIT_MS);
}
