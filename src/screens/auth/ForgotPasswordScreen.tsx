import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Button, ErrorText, TextField } from '../../components/ui';
import { colors, spacing } from '../../components/theme';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { requestPasswordReset } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

export function ForgotPasswordScreen(
  _props: RootScreenProps<'ForgotPassword'>,
) {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const { run, isRunning, error } = useAsyncAction(requestPasswordReset);

  const handleSubmit = async () => {
    setIsSent(await run(email));
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>
        Informe seu e-mail para receber um link de redefinição de senha.
      </Text>
      <TextField
        placeholder="E-mail"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { color: colors.textOnPrimary, fontSize: 22, fontWeight: 'bold' },
  success: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
