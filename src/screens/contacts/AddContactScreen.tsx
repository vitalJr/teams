import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text } from 'react-native';
import { colors, spacing } from '../../components/theme';
import { Button, ErrorText, TextField } from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { sendContactRequest } from '../../modules/contacts/contacts.service';
import type { RootScreenProps } from '../../navigation/types';

const SUCCESS_MESSAGE_MS = 8000;

export function AddContactScreen(_props: RootScreenProps<'AddContact'>) {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const { run, isRunning, error } = useAsyncAction(sendContactRequest);

  useEffect(() => {
    if (!isSent) {
      return undefined;
    }
    const timer = setTimeout(() => setIsSent(false), SUCCESS_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [isSent]);

  const handleSubmit = async () => {
    setIsSent(false);
    if (await run(email)) {
      setEmail('');
      setIsSent(true);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <TextField
        placeholder="E-mail do usuário"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={handleSubmit}
      />
      <Button
        title="Enviar pedido"
        variant="light"
        isLoading={isRunning}
        onPress={handleSubmit}
      />

      {isRunning ? (
        <Image
          source={require('../../../img/enviando-pedido.gif')}
          style={styles.gif}
        />
      ) : (
        <Text style={styles.hint}>Envie um pedido para um amigo!</Text>
      )}

      <ErrorText message={error} />
      {isSent && (
        <Text style={styles.success}>
          Pedido enviado com sucesso! Aguarde até o usuário aceitar.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: { padding: spacing.lg, gap: spacing.md },
  gif: { width: 100, height: 100, alignSelf: 'center' },
  hint: {
    color: colors.textOnPrimary,
    fontWeight: 'bold',
    fontSize: 18,
    textAlign: 'center',
  },
  success: {
    color: colors.textOnPrimary,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
