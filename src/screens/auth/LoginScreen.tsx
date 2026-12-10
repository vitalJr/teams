import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { images } from '../../components/images';
import { radius, spacing } from '../../components/theme';
import type { ColorTokens } from '../../components/theme';
import {
  Button,
  EmailField,
  ErrorText,
  FormScreen,
  TextField,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { signIn } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';
import { useThemedStyles } from '../../hooks/useTheme';

// Ao autenticar, o RootNavigator troca para a pilha logada sozinho.
export function LoginScreen({ navigation }: RootScreenProps<'Login'>) {
  const styles = useThemedStyles(createStyles);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { run, isRunning, error } = useAsyncAction(signIn);

  const handleSubmit = async () => {
    if (!(await run({ email, password }))) {
      setPassword('');
    }
  };

  return (
    <FormScreen isCentered>
      <View style={styles.card}>
        <Image source={images.logo} style={styles.logo} />
        <EmailField value={email} onChangeText={setEmail} />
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

      <TextLink
        label="Ainda não tem uma conta? Registre-se"
        onPress={() => navigation.navigate('SignUp')}
      />
      <TextLink
        label="Esqueceu a senha?"
        onPress={() => navigation.navigate('ForgotPassword')}
      />
    </FormScreen>
  );
}

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.background,
      borderRadius: radius.md * 2,
      padding: spacing.lg,
      gap: spacing.md,
      elevation: 5,
    },
    logo: { width: 56, height: 56, alignSelf: 'center' },
    link: { alignSelf: 'center' },
    linkText: { color: c.onPrimary, fontWeight: '800' },
    pressed: { opacity: 0.6 },
  });
