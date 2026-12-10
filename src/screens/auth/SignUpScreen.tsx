import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import { Button, ErrorText, TextField } from '../../components/ui';
import { colors, spacing } from '../../components/theme';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { signUp } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

// Após o cadastro o usuário já fica logado e o RootNavigator vai para a Home.
export function SignUpScreen(_props: RootScreenProps<'SignUp'>) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { run, isRunning, error } = useAsyncAction(signUp);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Tenha conversas incríveis!</Text>
        <TextField
          placeholder="Nome"
          autoComplete="name"
          textContentType="name"
          value={name}
          onChangeText={setName}
        />
        <TextField
          placeholder="E-mail"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
        />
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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: { padding: spacing.lg, gap: spacing.md },
  title: {
    color: colors.textOnPrimary,
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
