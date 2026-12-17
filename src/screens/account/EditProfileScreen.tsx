import { usePreventRemove } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AccountEmail } from '../../components/auth/AccountEmail';
import { typography, type ColorTokens } from '../../components/theme';
import {
  Avatar,
  Button,
  ErrorState,
  FormScreen,
  InlineMessage,
  LoadingView,
  TextField,
  type TextFieldRef,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useField } from '../../hooks/useField';
import { useMyProfile } from '../../hooks/useMyProfile';
import { useSaveName } from '../../hooks/useSaveName';
import { useThemedStyles } from '../../hooks/useTheme';
import { confirmDestructive } from '../../lib/confirm';
import { fieldError } from '../../lib/validation';
import { NameSchema } from '../../modules/auth/auth.schema';
import { hasNameChange } from '../../modules/profile/edit-profile';
import type { RootScreenProps } from '../../navigation/types';

const UNCHANGED_HINT = 'Altere o nome para salvar.';

/** Editar perfil (FR-PRF-001, screens.md §13): só o nome no STEP-PRF-01. */
export function EditProfileScreen({
  navigation,
}: RootScreenProps<'EditProfile'>) {
  const profile = useMyProfile();

  if (profile.status === 'loading') {
    return <LoadingView />;
  }
  if (profile.status === 'error') {
    return <ErrorState message={profile.message} onRetry={profile.retry} />;
  }
  return (
    <EditProfileForm
      initialName={profile.data.name}
      email={profile.data.email}
      navigation={navigation}
    />
  );
}

type EditProfileFormProps = {
  initialName: string;
  email: string;
  navigation: RootScreenProps<'EditProfile'>['navigation'];
};

function EditProfileForm({
  initialName,
  email,
  navigation,
}: EditProfileFormProps) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  // O nome de quando a tela abriu: o RTDB aplica a gravação no aparelho antes
  // da confirmação, e o nome ao vivo esconderia a alteração ainda não salva.
  const [savedName] = useState(initialName);
  // Depois de aberto, o banco não sobrescreve o campo.
  const name = useField(NameSchema, initialName);
  const nameRef = useRef<TextFieldRef>(null);
  const saveName = useSaveName();
  const isChanged = hasNameChange(name.value, savedName);

  // Durante a gravação, voltar fica bloqueado sem diálogo; com alteração não
  // salva, pergunta antes de descartar (screens.md §13.6).
  usePreventRemove(
    saveName.isRunning || (isChanged && !saveName.isSaved),
    ({ data }) => {
      if (saveName.isRunning) {
        return;
      }
      confirmDestructive({
        title: 'Descartar alterações?',
        message: 'O novo nome não será salvo.',
        confirmLabel: 'Descartar',
        cancelLabel: 'Continuar editando',
        onConfirm: () => navigation.dispatch(data.action),
      });
    },
  );

  // Depois de renderizar sem o bloqueio acima: volta para Conta com o aviso.
  useEffect(() => {
    if (saveName.isSaved) {
      navigation.popTo('Home', {
        screen: 'Account',
        params: { profileUpdated: true },
      });
    }
  }, [saveName.isSaved, navigation]);

  const handleSubmit = async () => {
    if (!isChanged) {
      return;
    }
    saveName.clearMessages();
    if (!name.validate()) {
      nameRef.current?.focus();
      const message = fieldError(NameSchema, name.value);
      if (Platform.OS === 'ios' && message !== null) {
        AccessibilityInfo.announceForAccessibility(message);
      }
      return;
    }
    // Grava o valor do momento do toque, sem os espaços das pontas.
    await saveName.save(name.value.trim());
  };

  return (
    <FormScreen>
      <View style={styles.avatar}>
        <Avatar name={name.value} uid={uid} size="xl" />
      </View>
      <TextField
        ref={nameRef}
        label="Nome"
        helperText="Como seus contatos vão te ver."
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        returnKeyType="done"
        value={name.value}
        onChangeText={name.setValue}
        onBlur={name.onBlur}
        errorText={name.error}
        onSubmitEditing={handleSubmit}
      />
      <AccountEmail email={email} />
      <InlineMessage tone="error" message={saveName.error} />
      <Button
        title="Salvar"
        loadingTitle="Salvando…"
        isLoading={saveName.isRunning}
        disabled={!isChanged}
        accessibilityHint={isChanged ? undefined : UNCHANGED_HINT}
        onPress={handleSubmit}
      />
      {!isChanged && <Text style={styles.unchanged}>{UNCHANGED_HINT}</Text>}
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    avatar: { alignItems: 'center' },
    unchanged: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
  });
