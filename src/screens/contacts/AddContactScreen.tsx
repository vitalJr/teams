import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text } from 'react-native';
import { images } from '../../components/images';
import type { ColorTokens } from '../../components/theme';
import { Button, EmailField, ErrorText, FormScreen } from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { sendContactRequest } from '../../modules/contacts/contacts.service';
import type { RootScreenProps } from '../../navigation/types';
import { useThemedStyles } from '../../hooks/useTheme';

const SUCCESS_MESSAGE_MS = 8000;

export function AddContactScreen(_props: RootScreenProps<'AddContact'>) {
  const styles = useThemedStyles(createStyles);
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const { run, isRunning, error } = useAsyncAction(sendContactRequest);

  // A mensagem de sucesso some sozinha depois de alguns segundos.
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
    <FormScreen>
      <EmailField
        placeholder="E-mail do usuário"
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
        <Image source={images.sendingRequest} style={styles.gif} />
      ) : (
        <Text style={styles.message}>Envie um pedido para um amigo!</Text>
      )}

      <ErrorText message={error} />
      {isSent && (
        <Text style={styles.message}>
          Pedido enviado com sucesso! Aguarde até o usuário aceitar.
        </Text>
      )}
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    gif: { width: 100, height: 100, alignSelf: 'center' },
    message: {
      color: c.onPrimary,
      fontSize: 18,
      fontWeight: 'bold',
      textAlign: 'center',
    },
  });
