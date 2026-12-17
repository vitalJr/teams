import { FirebaseError } from 'firebase/app';
import {
  confirmButton,
  emailNoticeMessage,
  emailVerificationReducer,
  initialEmailVerificationState,
  isEmailNoticeVisible,
  isResendOutcomeUnknown,
  isSameSession,
  RESEND_WAIT_MS,
  resendButton,
  resendWaitSeconds,
  shouldCheckOnForeground,
  type EmailVerificationEvent,
  type EmailVerificationState,
} from '../src/lib/email-verification';
import { OFFLINE_MESSAGE, toUserMessage } from '../src/lib/errors';
import { TimeoutError } from '../src/lib/timeout';

const unverified: EmailVerificationState = {
  ...initialEmailVerificationState,
  status: 'unverified',
};

function afterEvents(
  state: EmailVerificationState,
  ...events: EmailVerificationEvent[]
) {
  return events.reduce(emailVerificationReducer, state);
}

describe('banner visibility (BR-ACS-006, screens.md §11.7)', () => {
  it('should hide the banner until the opening check arrives', () => {
    expect(isEmailNoticeVisible(initialEmailVerificationState)).toBe(false);
  });

  it('should show the banner when the email is not verified at opening', () => {
    const state = afterEvents(initialEmailVerificationState, {
      type: 'opened',
      isVerified: false,
    });
    expect(isEmailNoticeVisible(state)).toBe(true);
  });

  it('should never show the banner for a verified account', () => {
    const state = afterEvents(initialEmailVerificationState, {
      type: 'opened',
      isVerified: true,
    });
    expect(isEmailNoticeVisible(state)).toBe(false);
  });

  it('should not bring the banner back after the email is confirmed', () => {
    const state = afterEvents(
      unverified,
      { type: 'foregroundChecked', isVerified: true },
      { type: 'opened', isVerified: false },
    );
    expect(isEmailNoticeVisible(state)).toBe(false);
  });
});

describe('"Já confirmei" (screens.md §11.3)', () => {
  it('should show the spinner while checking', () => {
    const state = afterEvents(unverified, { type: 'checkStarted' });
    expect(confirmButton(state)).toMatchObject({
      isLoading: true,
      accessibilityLabel: 'Verificando confirmação',
    });
  });

  it('should disable "Reenviar e-mail" while checking', () => {
    const state = afterEvents(unverified, { type: 'checkStarted' });
    expect(resendButton(state, 0).disabled).toBe(true);
  });

  it('should hide the banner when the email is confirmed', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkStarted' },
      { type: 'checkFinished', isVerified: true },
    );
    expect(isEmailNoticeVisible(state)).toBe(false);
  });

  it('should show the "not yet" text when the email is not confirmed', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkStarted' },
      { type: 'checkFinished', isVerified: false },
    );
    expect(isEmailNoticeVisible(state)).toBe(true);
    expect(emailNoticeMessage(state, 'ana@x.com')).toBe(
      'Ainda não identificamos a confirmação. Abra o link enviado para seu e-mail.',
    );
  });

  it('should keep the banner and the text when the check fails', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkStarted' },
      { type: 'checkFailed' },
    );
    expect(state).toEqual(unverified);
  });
});

describe('banner text', () => {
  it('should show the email the link was sent to', () => {
    expect(emailNoticeMessage(unverified, 'ana@x.com')).toBe(
      'Enviamos um link para ana@x.com.',
    );
  });

  it('should go back to the sent text after a successful resend', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkFinished', isVerified: false },
      { type: 'resendStarted' },
      { type: 'resendSucceeded', at: 1000 },
    );
    expect(emailNoticeMessage(state, 'ana@x.com')).toBe(
      'Enviamos um link para ana@x.com.',
    );
  });
});

describe('foreground re-check (BR-ACS-006, 3B)', () => {
  it('should check when the banner is visible', () => {
    expect(shouldCheckOnForeground(unverified)).toBe(true);
  });

  it('should not check while the status is unknown', () => {
    expect(shouldCheckOnForeground(initialEmailVerificationState)).toBe(false);
  });

  it('should not check for a verified account', () => {
    expect(shouldCheckOnForeground({ ...unverified, status: 'verified' })).toBe(
      false,
    );
  });

  it('should not repeat a "Já confirmei" in progress', () => {
    expect(shouldCheckOnForeground({ ...unverified, isChecking: true })).toBe(
      false,
    );
  });

  it('should hide the banner silently when confirmed', () => {
    const state = afterEvents(unverified, {
      type: 'foregroundChecked',
      isVerified: true,
    });
    expect(isEmailNoticeVisible(state)).toBe(false);
  });

  it('should change nothing when not confirmed', () => {
    const state = afterEvents(unverified, {
      type: 'foregroundChecked',
      isVerified: false,
    });
    expect(state).toBe(unverified);
  });

  it('should not stop the spinner of a "Já confirmei" in progress', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkStarted' },
      { type: 'foregroundChecked', isVerified: false },
    );
    expect(state.isChecking).toBe(true);
  });
});

describe('resend wait (BR-ACS-003)', () => {
  it('should allow resending right after sign up', () => {
    expect(resendWaitSeconds(null, 5000)).toBe(0);
    expect(resendButton(unverified, 0)).toEqual({
      title: 'Reenviar e-mail',
      accessibilityLabel: 'Reenviar e-mail',
      isLoading: false,
      disabled: false,
    });
  });

  it('should wait 60 seconds right after a resend', () => {
    expect(resendWaitSeconds(10_000, 10_000)).toBe(60);
  });

  it('should count down by whole seconds', () => {
    expect(resendWaitSeconds(10_000, 10_001)).toBe(60);
    expect(resendWaitSeconds(10_000, 11_000)).toBe(59);
    expect(resendWaitSeconds(10_000, 10_000 + RESEND_WAIT_MS - 1)).toBe(1);
  });

  it('should allow resending again after 60 seconds', () => {
    expect(resendWaitSeconds(10_000, 10_000 + RESEND_WAIT_MS)).toBe(0);
  });

  it('should never wait more than 60 seconds if the clock goes back', () => {
    expect(resendWaitSeconds(10_000, 0)).toBe(60);
  });

  it('should start the wait only after a successful resend', () => {
    const state = afterEvents(
      unverified,
      { type: 'resendStarted' },
      { type: 'resendSucceeded', at: 10_000 },
    );
    expect(state.resentAt).toBe(10_000);
  });

  it('should not start the wait when the resend fails', () => {
    const state = afterEvents(
      unverified,
      { type: 'resendStarted' },
      { type: 'resendFailed' },
    );
    expect(state.resentAt).toBeNull();
    expect(resendButton(state, 0).disabled).toBe(false);
  });

  it('should show the countdown on a disabled button', () => {
    expect(resendButton(unverified, 42)).toEqual({
      title: 'Reenviar em 42 s',
      accessibilityLabel: 'Reenviar e-mail, disponível em 42 segundos',
      isLoading: false,
      disabled: true,
    });
  });

  it('should show the spinner while resending', () => {
    const state = afterEvents(unverified, { type: 'resendStarted' });
    expect(resendButton(state, 0)).toMatchObject({
      isLoading: true,
      accessibilityLabel: 'Reenviando e-mail',
    });
  });

  it('should keep "Já confirmei" enabled while resending', () => {
    const state = afterEvents(unverified, { type: 'resendStarted' });
    expect(confirmButton(state)).toMatchObject({
      isLoading: false,
      disabled: false,
    });
  });
});

describe('error messages (§9)', () => {
  it('should map too many requests', () => {
    expect(
      toUserMessage(new FirebaseError('auth/too-many-requests', 'x')),
    ).toBe('Muitas tentativas. Tente novamente em alguns minutos.');
  });

  it('should map a network failure to the offline message', () => {
    expect(
      toUserMessage(new FirebaseError('auth/network-request-failed', 'x')),
    ).toBe(OFFLINE_MESSAGE);
  });

  it('should map a timeout to the offline message', () => {
    expect(toUserMessage(new TimeoutError())).toBe(OFFLINE_MESSAGE);
  });
});

describe('opening the Home again (screens.md §11.7)', () => {
  it('should hide the notice until the new opening check arrives', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkFinished', isVerified: false },
      { type: 'homeOpened' },
    );
    expect(isEmailNoticeVisible(state)).toBe(false);
  });

  it('should drop the "not yet" text from the previous session', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkFinished', isVerified: false },
      { type: 'homeOpened' },
      { type: 'opened', isVerified: false },
    );
    expect(emailNoticeMessage(state, 'ana@x.com')).toBe(
      'Enviamos um link para ana@x.com.',
    );
  });

  it('should keep the resend wait (BR-ACS-003, in memory)', () => {
    const state = afterEvents(
      unverified,
      { type: 'resendSucceeded', at: 10_000 },
      { type: 'homeOpened' },
    );
    expect(state.resentAt).toBe(10_000);
  });

  it('should clear a check left in progress', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkStarted' },
      { type: 'homeOpened' },
    );
    expect(state.isChecking).toBe(false);
  });

  it('should keep a confirmed account confirmed', () => {
    const verified = afterEvents(unverified, {
      type: 'checkFinished',
      isVerified: true,
    });
    expect(afterEvents(verified, { type: 'homeOpened' })).toBe(verified);
  });
});

describe('resend with unknown outcome (timeout)', () => {
  it('should treat a timeout as an unknown outcome', () => {
    expect(isResendOutcomeUnknown(new TimeoutError())).toBe(true);
  });

  it('should treat too many requests as a failure', () => {
    expect(
      isResendOutcomeUnknown(new FirebaseError('auth/too-many-requests', 'x')),
    ).toBe(false);
  });

  it('should treat a network failure as a failure', () => {
    expect(
      isResendOutcomeUnknown(
        new FirebaseError('auth/network-request-failed', 'x'),
      ),
    ).toBe(false);
  });

  it('should start the wait so the email is not sent twice', () => {
    const state = afterEvents(
      unverified,
      { type: 'resendStarted' },
      { type: 'resendUnconfirmed', at: 10_000 },
    );
    expect(state.isResending).toBe(false);
    expect(
      resendButton(state, resendWaitSeconds(10_000, 10_000)),
    ).toMatchObject({ disabled: true, title: 'Reenviar em 60 s' });
  });

  it('should keep the "not yet" text when the outcome is unknown', () => {
    const state = afterEvents(
      unverified,
      { type: 'checkFinished', isVerified: false },
      { type: 'resendUnconfirmed', at: 10_000 },
    );
    expect(state.isNotYetConfirmed).toBe(true);
  });
});

describe('isSameSession (quick account switch)', () => {
  it('should accept a result for the signed in account', () => {
    expect(isSameSession('ana', 'ana')).toBe(true);
  });

  it('should drop a result after another account signed in', () => {
    expect(isSameSession('ana', 'bia')).toBe(false);
  });

  it('should drop a result after sign out', () => {
    expect(isSameSession('ana', null)).toBe(false);
  });
});
