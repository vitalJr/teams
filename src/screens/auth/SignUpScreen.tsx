import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { spacing } from '../../components/theme';
import type { ColorTokens } from '../../components/theme';
import {
  Button,
  EmailField,
  ErrorText,
  FormScreen,
  TextField,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { signUp } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';
import { useThemedStyles } from '../../hooks/useTheme';

// Após o cadastro o usuário já fica logado e o RootNavigator vai para a Home.
export function SignUpScreen(_props: RootScreenProps<'SignUp'>) {
  const styles = useThemedStyles(createStyles);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { run, isRunning, error } = useAsyncAction(signUp);

  return (
    <FormScreen>
      <Text style={styles.title}>Tenha conversas incríveis!</Text>
      <TextField
        placeholder="Nome"
        autoComplete="name"
        textContentType="name"
        value={name}
        onChangeText={setName}
      />
      <EmailField value={email} onChangeText={setEmail} />
      <TextField
        placeholder="Senha (mínimo 6 caracteres)"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={password}
        onChangeText={setPassword}
      />
      <ErrorText message={error} />
      <Button
        title="Cadastrar"
        variant="light"
        isLoading={isRunning}
        onPress={() => run({ name, email, password })}
      />
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    title: {
      color: c.onPrimary,
      fontSize: 28,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
  });
