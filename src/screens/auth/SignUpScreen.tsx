import React, { useCallback, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  EmailField,
  FormScreen,
  InlineMessage,
  PasswordField,
  TextField,
  type TextFieldRef,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useField } from '../../hooks/useField';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  EmailSchema,
  NameSchema,
  NewPasswordSchema,
  PASSWORD_MIN_LENGTH,
} from '../../modules/auth/auth.schema';
import { AppError } from '../../lib/errors';
import { signUp } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

// Após o cadastro o usuário já fica logado e o RootNavigator vai para a Home.
export function SignUpScreen(_props: RootScreenProps<'SignUp'>) {
  const styles = useThemedStyles(createStyles);
  const name = useField(NameSchema);
  const email = useField(EmailSchema);
  const password = useField(NewPasswordSchema);
  const emailRef = useRef<TextFieldRef>(null);
  const passwordRef = useRef<TextFieldRef>(null);
  const showSnackbar = useSnackbar();
  // Se a gravação do perfil falha, a conta já abriu (esta tela saiu) e foi
  // desfeita: o aviso vai num Snackbar, que aparece sobre o Login.
  const signUpAndReport = useCallback(
    async (input: unknown) => {
      try {
        await signUp(input);
      } catch (caught) {
        if (caught instanceof AppError && caught.code === 'sign-up-failed') {
          showSnackbar({ message: caught.message });
        }
        throw caught;
      }
    },
    [showSnackbar],
  );
  const { run, isRunning, error } = useAsyncAction(signUpAndReport);

  const handleSubmit = async () => {
    const results = [name.validate(), email.validate(), password.validate()];
    if (results.every(Boolean)) {
      await run({
        name: name.value,
        email: email.value,
        password: password.value,
      });
    }
  };

  return (
    <FormScreen>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.title}>
          Crie sua conta
        </Text>
        <Text style={styles.subtitle}>Leva menos de um minuto.</Text>
      </View>
      <TextField
        label="Nome"
        helperText="Como seus contatos vão te ver."
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        returnKeyType="next"
        submitBehavior="submit"
        value={name.value}
        onChangeText={name.setValue}
        onBlur={name.onBlur}
        errorText={name.error}
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <EmailField
        ref={emailRef}
        returnKeyType="next"
        submitBehavior="submit"
        value={email.value}
        onChangeText={email.setValue}
        onBlur={email.onBlur}
        errorText={email.error}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordField
        ref={passwordRef}
        helperText={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres.`}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        value={password.value}
        onChangeText={password.setValue}
        onBlur={password.onBlur}
        errorText={password.error}
        onSubmitEditing={handleSubmit}
      />
      <InlineMessage tone="error" message={error} />
      <Button
        title="Criar conta"
        loadingTitle="Criando conta…"
        isLoading={isRunning}
        onPress={handleSubmit}
      />
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    intro: { gap: spacing.xs, marginBottom: spacing.sm },
    title: { ...typography.display, color: c.onSurface },
    subtitle: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
