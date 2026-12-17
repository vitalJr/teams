import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  iconSize,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../../components/theme';
import {
  Button,
  type ButtonRef,
  EmailField,
  FormScreen,
  InlineMessage,
  type TextFieldRef,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useField } from '../../hooks/useField';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { addContactEntry } from '../../lib/add-contact';
import type { AppErrorCode } from '../../lib/errors';
import { EmailSchema } from '../../modules/auth/auth.schema';
import { sendContactRequest } from '../../modules/contacts/contacts.service';
import type { RootScreenProps } from '../../navigation/types';

/** Erros de regra (FR-REQ-001) aparecem no campo; os demais, no banner. */
const FIELD_ERROR_CODES: ReadonlySet<AppErrorCode> = new Set([
  'validation',
  'user-not-found',
  'self-request',
  'already-contact',
  'request-already-received',
  'request-already-sent',
  'request-not-allowed',
  'request-blocked-by-me',
]);

const SUCCESS_MESSAGE =
  'Pedido enviado com sucesso! Aguarde até o usuário aceitar.';

export function AddContactScreen({
  navigation,
  route,
}: RootScreenProps<'AddContact'>) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const showSnackbar = useSnackbar();
  // Pelo atalho do chat, o e-mail vem preenchido e editável; nada é enviado
  // até o toque em "Enviar pedido" (BR-CON-006).
  const [entry] = useState(() => addContactEntry(route.params));
  const email = useField(EmailSchema, entry.initialEmail);
  const emailRef = useRef<TextFieldRef>(null);
  const sendButtonRef = useRef<ButtonRef>(null);
  const send = useAsyncAction(sendContactRequest);
  const isFieldError =
    send.errorCode !== null && FIELD_ERROR_CODES.has(send.errorCode);

  // Pelo atalho, o leitor de tela começa em "Enviar pedido" quando a tela
  // termina de aparecer (screens.md §22.3); pelo "+", o teclado abre.
  useEffect(() => {
    if (!entry.focusesSendButton) {
      return;
    }
    return navigation.addListener('transitionEnd', () => {
      const buttonTag = findNodeHandle(sendButtonRef.current);
      if (buttonTag !== null && buttonTag !== undefined) {
        AccessibilityInfo.setAccessibilityFocus(buttonTag);
      }
    });
  }, [navigation, entry.focusesSendButton]);

  // Depois de um erro de regra, o foco volta ao campo.
  useEffect(() => {
    if (isFieldError) {
      emailRef.current?.focus();
    }
  }, [isFieldError, send.error]);

  const handleChangeText = (value: string) => {
    email.setValue(value);
    send.clearError();
  };

  const handleSubmit = async () => {
    if (!email.validate()) {
      emailRef.current?.focus();
      return;
    }
    if (!(await send.run(email.value))) {
      return;
    }
    if (entry.returnsToChatOnSuccess) {
      // Volta para o chat, que já mostra "Pedido enviado" (§22.3, resposta 1A).
      showSnackbar({ message: SUCCESS_MESSAGE });
      navigation.goBack();
      return;
    }
    // O campo é limpo para um novo pedido (BR-REQ-006).
    email.reset();
    showSnackbar({
      message: SUCCESS_MESSAGE,
      action: {
        label: 'Ver enviados',
        onPress: () =>
          navigation.navigate('Home', {
            screen: 'Requests',
            params: { segment: 'sent' },
          }),
      },
    });
  };

  return (
    <FormScreen>
      <View style={styles.hero}>
        <View style={styles.circle}>
          <Ionicons
            name="person-add-outline"
            size={iconSize.hero}
            color={colors.onPrimaryContainer}
          />
        </View>
        <Text style={styles.intro}>
          Digite o e-mail da pessoa. Ela recebe seu pedido e, quando aceitar,
          vocês podem conversar.
        </Text>
      </View>
      <EmailField
        ref={emailRef}
        autoFocus={entry.autoFocus}
        returnKeyType="send"
        value={email.value}
        onChangeText={handleChangeText}
        onBlur={email.onBlur}
        errorText={email.error ?? (isFieldError ? send.error : null)}
        onSubmitEditing={handleSubmit}
      />
      <InlineMessage tone="error" message={isFieldError ? null : send.error} />
      <Button
        ref={sendButtonRef}
        title="Enviar pedido"
        loadingTitle="Enviando…"
        isLoading={send.isRunning}
        onPress={handleSubmit}
      />
    </FormScreen>
  );
}

const CIRCLE_SIZE = 96;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    hero: { alignItems: 'center', gap: spacing.md },
    circle: {
      width: CIRCLE_SIZE,
      height: CIRCLE_SIZE,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryContainer,
    },
    intro: {
      ...typography.body,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
  });
