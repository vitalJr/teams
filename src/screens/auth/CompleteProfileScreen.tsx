import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AccountEmail } from '../../components/auth/AccountEmail';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  FormScreen,
  InlineMessage,
  TextField,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useCurrentUser } from '../../hooks/useAuth';
import { useCompleteProfile } from '../../hooks/useCompleteProfile';
import { useField } from '../../hooks/useField';
import { useThemedStyles } from '../../hooks/useTheme';
import { NameSchema } from '../../modules/auth/auth.schema';
import { signOut } from '../../modules/auth/auth.service';
import type { RootScreenProps } from '../../navigation/types';

// FR-SEC-004. Ao salvar ou sair, o RootNavigator troca a pilha sozinho.
export function CompleteProfileScreen(
  _props: RootScreenProps<'CompleteProfile'>,
) {
  const styles = useThemedStyles(createStyles);
  const { email } = useCurrentUser();
  const name = useField(NameSchema);
  const save = useCompleteProfile();
  const exit = useAsyncAction(signOut);

  const handleSubmit = async () => {
    if (name.validate()) {
      await save.submit(name.value);
    }
  };

  return (
    <FormScreen>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.title}>
          Complete seu cadastro
        </Text>
        <Text style={styles.subtitle}>
          Falta só o seu nome para começar a conversar.
        </Text>
      </View>
      {email !== null && <AccountEmail email={email} />}
      <TextField
        label="Nome"
        accessibilityLabel="Nome"
        helperText="Como seus contatos vão te ver."
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        returnKeyType="go"
        autoFocus
        value={name.value}
        onChangeText={name.setValue}
        onBlur={name.onBlur}
        errorText={name.error}
        onSubmitEditing={handleSubmit}
      />
      <InlineMessage tone="error" message={exit.error ?? save.error} />
      <Button
        title="Continuar"
        loadingTitle="Salvando…"
        isLoading={save.isRunning}
        onPress={handleSubmit}
      />
      <View style={styles.spacer} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Quer usar outra conta?</Text>
        <Button
          title="Sair"
          variant="text"
          size="sm"
          disabled={exit.isRunning}
          onPress={exit.run}
        />
      </View>
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    intro: { gap: spacing.xs, marginBottom: spacing.sm },
    title: { ...typography.display, color: c.onSurface },
    subtitle: { ...typography.bodySmall, color: c.onSurfaceVariant },
    spacer: { flex: 1 },
    footer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.sm,
    },
    footerText: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
