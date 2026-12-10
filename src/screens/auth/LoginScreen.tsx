import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, ErrorText, TextField } from '../../components/ui';
import { colors, radius, spacing } from '../../components/theme';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { signIn } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

export function LoginScreen({ navigation }: RootScreenProps<'Login'>) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { run, isRunning, error } = useAsyncAction(signIn);

  // Ao autenticar, o RootNavigator troca para a pilha logada sozinho.
  const handleSubmit = async () => {
    const isSuccess = await run({ email, password });
    if (!isSuccess) {
      setPassword('');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Image
            source={require('../../../img/teams.png')}
            style={styles.logo}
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
            placeholder="Senha"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handleSubmit}
          />
          <ErrorText message={error} />
          <Button title="Entrar" onPress={handleSubmit} isLoading={isRunning} />
        </View>

        <Pressable
          onPress={() => navigation.navigate('SignUp')}
          style={styles.link}
        >
          <Text style={styles.linkText}>
            Ainda não tem uma conta? Registre-se
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('ForgotPassword')}
          style={styles.link}
        >
          <Text style={styles.linkText}>Esqueceu a senha?</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.md * 2,
    padding: spacing.lg,
    gap: spacing.md,
    elevation: 5,
  },
  logo: { width: 56, height: 56, alignSelf: 'center' },
  link: { alignSelf: 'center', marginTop: spacing.md },
  linkText: { color: colors.textOnPrimary, fontWeight: '800' },
});
