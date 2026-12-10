import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { ColorTokens } from '../../components/theme';
import { Button, EmailField, ErrorText, FormScreen } from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { requestPasswordReset } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';
import { useThemedStyles } from '../../hooks/useTheme';

export function ForgotPasswordScreen(
  _props: RootScreenProps<'ForgotPassword'>,
) {
  const styles = useThemedStyles(createStyles);
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const { run, isRunning, error } = useAsyncAction(requestPasswordReset);

  const handleSubmit = async () => {
    setIsSent(await run(email));
  };

  return (
    <FormScreen>
      <Text style={styles.title}>
        Informe seu e-mail para receber um link de redefinição de senha.
      </Text>
      <EmailField
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={handleSubmit}
      />
      <ErrorText message={error} />
      {isSent && (
        // Mensagem neutra: não revela se o e-mail existe ou não.
        <Text style={styles.success}>
          Se este e-mail estiver cadastrado, você receberá o link em instantes.
        </Text>
      )}
      <Button
        title="Enviar"
        variant="light"
        isLoading={isRunning}
        onPress={handleSubmit}
      />
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    title: { color: c.onPrimary, fontSize: 22, fontWeight: 'bold' },
    success: {
      color: c.onPrimary,
      fontSize: 16,
      fontWeight: '600',
      textAlign: 'center',
    },
  });
