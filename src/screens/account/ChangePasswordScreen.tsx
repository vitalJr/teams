import { usePreventRemove } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native';
import { typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  FormScreen,
  InlineMessage,
  PasswordField,
  type TextFieldRef,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useChangePasswordForm } from '../../hooks/useChangePasswordForm';
import { useIsConnected } from '../../hooks/useConnection';
import { useThemedStyles } from '../../hooks/useTheme';
import { OFFLINE_MESSAGE } from '../../lib/errors';
import { PASSWORD_MIN_LENGTH } from '../../modules/auth/auth.schema';
import { changePassword } from '../../modules/auth/auth.service';
import {
  serverErrorField,
  type ChangePasswordField,
} from '../../modules/auth/change-password-form';
import type { RootScreenProps } from '../../navigation/types';

// iOS: a senha forte sugerida respeita a BR-ACS-001 (screens.md §14.3).
const NEW_PASSWORD_RULES = 'minlength: 8; maxlength: 128;';

const keepScreen = () => undefined;

/** Trocar senha (FR-ACS-003, screens.md §14). */
export function ChangePasswordScreen({
  navigation,
}: RootScreenProps<'ChangePassword'>) {
  const styles = useThemedStyles(createStyles);
  const form = useChangePasswordForm();
  const isConnected = useIsConnected();
  const change = useAsyncAction(changePassword);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [isChanged, setIsChanged] = useState(false);
  // Guarda síncrona: `change.isRunning` só muda no próximo render, e "go" no
  // teclado + toque no botão no mesmo quadro enviariam duas vezes.
  const isSubmitting = useRef(false);
  const currentPasswordRef = useRef<TextFieldRef>(null);
  const newPasswordRef = useRef<TextFieldRef>(null);
  const confirmationRef = useRef<TextFieldRef>(null);
  const fieldRefs = {
    currentPassword: currentPasswordRef,
    newPassword: newPasswordRef,
    confirmation: confirmationRef,
  };
  const errorField = serverErrorField(change.errorCode);
  const { setValue } = form;

  // Voltar fica bloqueado durante o envio, para o resultado não se perder.
  usePreventRemove(change.isRunning, keepScreen);

  // Depois de renderizar sem o bloqueio acima: volta para Conta com o aviso.
  useEffect(() => {
    if (isChanged) {
      navigation.popTo('Home', {
        screen: 'Account',
        params: { passwordChanged: true },
      });
    }
  }, [isChanged, navigation]);

  // Erro do servidor no campo (D32): senha atual errada limpa o campo e devolve o foco.
  useEffect(() => {
    if (errorField === null || change.error === null) {
      return;
    }
    if (errorField === 'currentPassword') {
      setValue('currentPassword', '');
    }
    const ref =
      errorField === 'currentPassword' ? currentPasswordRef : newPasswordRef;
    focusWithError(ref.current, change.error);
  }, [errorField, change.error, setValue]);

  const fieldError = (field: ChangePasswordField) =>
    errorField === field ? change.error : form.visibleError(field);

  const fieldProps = (field: ChangePasswordField) => ({
    ref: fieldRefs[field],
    value: form.values[field],
    errorText: fieldError(field),
    onBlur: () => form.markTouched(field),
    onChangeText: (value: string) => {
      setValue(field, value);
      if (errorField === field) {
        change.clearError();
      }
    },
  });

  const handleSubmit = async () => {
    if (isSubmitting.current) {
      return;
    }
    setOfflineError(null);
    change.clearError();
    const invalidField = form.validateAll();
    if (invalidField !== null) {
      focusWithError(
        fieldRefs[invalidField].current,
        form.errors[invalidField],
      );
      return;
    }
    if (!isConnected) {
      setOfflineError(OFFLINE_MESSAGE);
      return;
    }
    isSubmitting.current = true;
    const isSuccess = await change.run({
      currentPassword: form.values.currentPassword,
      newPassword: form.values.newPassword,
    });
    // Depois do sucesso continua travado até sair da tela: a senha atual já mudou.
    isSubmitting.current = isSuccess;
    if (isSuccess) {
      setIsChanged(true);
    }
  };

  return (
    <FormScreen>
      <Text style={styles.intro}>
        Por segurança, confirme sua senha atual antes de criar a nova.
      </Text>
      <PasswordField
        {...fieldProps('currentPassword')}
        label="Senha atual"
        visibilityLabel="senha atual"
        autoFocus
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => newPasswordRef.current?.focus()}
      />
      <PasswordField
        {...fieldProps('newPassword')}
        label="Nova senha"
        visibilityLabel="nova senha"
        helperText={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres.`}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules={NEW_PASSWORD_RULES}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmationRef.current?.focus()}
      />
      <PasswordField
        {...fieldProps('confirmation')}
        label="Confirmar nova senha"
        visibilityLabel="confirmação da senha"
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules={NEW_PASSWORD_RULES}
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />
      <InlineMessage
        tone="error"
        message={offlineError ?? (errorField === null ? change.error : null)}
      />
      <Button
        title="Alterar senha"
        loadingTitle="Alterando senha…"
        isLoading={change.isRunning}
        onPress={handleSubmit}
      />
    </FormScreen>
  );
}

/** Foco no campo com erro; no iOS o erro também é anunciado (screens.md §14.7). */
function focusWithError(field: TextFieldRef | null, message: string | null) {
  field?.focus();
  if (Platform.OS === 'ios' && message !== null) {
    AccessibilityInfo.announceForAccessibility(message);
  }
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    intro: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
