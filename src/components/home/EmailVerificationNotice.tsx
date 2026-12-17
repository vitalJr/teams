import React from 'react';
import { useCurrentUser } from '../../hooks/useAuth';
import { useEmailVerification } from '../../hooks/useEmailVerification';
import {
  confirmButton,
  emailNoticeMessage,
  isEmailNoticeVisible,
  resendButton,
} from '../../lib/email-verification';
import { Collapsible, NoticeBanner } from '../ui';

/**
 * Aviso "Confirme seu e-mail" no cabeçalho das abas Conversas e Conta, enquanto
 * o e-mail não for confirmado (FR-ACS-002, screens.md §11). Não bloqueia nada.
 */
export function EmailVerificationNotice() {
  const user = useCurrentUser();
  const { state, waitSeconds, confirm, resend } = useEmailVerification();
  const confirmAction = confirmButton(state);
  const resendAction = resendButton(state, waitSeconds);

  return (
    <Collapsible isVisible={isEmailNoticeVisible(state)}>
      <NoticeBanner
        icon="mail-unread-outline"
        title="Confirme seu e-mail"
        message={emailNoticeMessage(state, user.email ?? '')}
        actions={[
          { ...confirmAction, onPress: confirm },
          { ...resendAction, onPress: resend },
        ]}
      />
    </Collapsible>
  );
}
