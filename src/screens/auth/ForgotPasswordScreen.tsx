import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  EmailField,
  FormScreen,
  InlineMessage,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useField } from '../../hooks/useField';
import { useThemedStyles } from '../../hooks/useTheme';
import { EmailSchema } from '../../modules/auth/auth.schema';
import { requestPasswordReset } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

// CUR-03: mensagem neutra, que não revela se o e-mail está cadastrado.
const SENT_MESSAGE =
  'Se este e-mail estiver cadastrado, você receberá o link em instantes.';

export function ForgotPasswordScreen({
  navigation,
}: RootScreenProps<'ForgotPassword'>) {
  const styles = useThemedStyles(createStyles);
  const email = useField(EmailSchema);
  const [isSent, setIsSent] = useState(false);
  const { run, isRunning, error } = useAsyncAction(requestPasswordReset);

  const handleSubmit = async () => {
    if (email.validate()) {
      setIsSent(await run(email.value));
    }
  };

  return (
    <FormScreen>
      <Text style={styles.intro}>
        Informe seu e-mail. Enviaremos um link para você criar uma nova senha.
      </Text>
      <EmailField
        returnKeyType="send"
        value={email.value}
        onChangeText={email.setValue}
        onBlur={email.onBlur}
        errorText={email.error}
        onSubmitEditing={handleSubmit}
      />
      <InlineMessage tone="error" message={error} />
      {isSent ? (
        <>
          <InlineMessage tone="success" message={SENT_MESSAGE} />
          <Button
            title="Voltar para o login"
            variant="outline"
            onPress={() => navigation.goBack()}
          />
        </>
      ) : (
        <Button
          title="Enviar link"
          loadingTitle="Enviando…"
          isLoading={isRunning}
          onPress={handleSubmit}
        />
      )}
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    intro: { ...typography.body, color: c.onSurfaceVariant },
  });
