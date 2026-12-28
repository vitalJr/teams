import React, { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AuthBrand } from '../../components/auth/AuthBrand';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  EmailField,
  FormScreen,
  InlineMessage,
  PasswordField,
  type TextFieldRef,
} from '../../components/ui';
import { useAccountDeletionState } from '../../hooks/useAccountDeletion';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useField } from '../../hooks/useField';
import { useThemedStyles } from '../../hooks/useTheme';
import { EmailSchema, PasswordSchema } from '../../modules/auth/auth.schema';
import { ACCOUNT_DELETED_NOTICE } from '../../lib/account-deletion';
import { dismissDeletedNotice } from '../../modules/account/account-deletion.service';
import { signIn } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

// Ao autenticar, o RootNavigator troca para a pilha logada sozinho.
export function LoginScreen({ navigation }: RootScreenProps<'Login'>) {
  const styles = useThemedStyles(createStyles);
  const email = useField(EmailSchema);
  const password = useField(PasswordSchema);
  const passwordRef = useRef<TextFieldRef>(null);
  const { run, isRunning, error } = useAsyncAction(signIn);
  // "Sua conta foi excluída." (FR-DEL-001, BR-DEL-012): some ao tocar em
  // "Entrar" ou ao sair do Login; não some ao digitar.
  const { hasDeletedNotice } = useAccountDeletionState();
  const leaveTo = (screen: 'SignUp' | 'ForgotPassword') => {
    dismissDeletedNotice();
    navigation.navigate(screen);
  };

  const handleSubmit = async () => {
    dismissDeletedNotice();
    const isEmailValid = email.validate();
    const isPasswordValid = password.validate();
    if (!isEmailValid || !isPasswordValid) {
      return;
    }
    const isSignedIn = await run({
      email: email.value,
      password: password.value,
    });
    if (!isSignedIn) {
      // CUR-02: limpa a senha e devolve o foco para ela.
      password.reset();
      passwordRef.current?.focus();
    }
  };

  return (
    <FormScreen isCentered>
      <AuthBrand />
      <InlineMessage
        tone="info"
        message={hasDeletedNotice ? ACCOUNT_DELETED_NOTICE : null}
      />
      <InlineMessage tone="error" message={error} />
      <EmailField
        value={email.value}
        onChangeText={email.setValue}
        onBlur={email.onBlur}
        errorText={email.error}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordField
        ref={passwordRef}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        value={password.value}
        onChangeText={password.setValue}
        onBlur={password.onBlur}
        errorText={password.error}
        onSubmitEditing={handleSubmit}
      />
      <View style={styles.forgot}>
        <Button
          title="Esqueceu a senha?"
          variant="text"
          size="sm"
          onPress={() => leaveTo('ForgotPassword')}
        />
      </View>
      <Button
        title="Entrar"
        loadingTitle="Entrando…"
        isLoading={isRunning}
        onPress={handleSubmit}
      />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Ainda não tem conta?</Text>
        <Button
          title="Criar conta"
          variant="text"
          size="sm"
          onPress={() => leaveTo('SignUp')}
        />
      </View>
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    forgot: { alignItems: 'flex-end', marginTop: -spacing.sm },
    footer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.sm,
    },
    footerText: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
