import { usePreventRemove } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Linking,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import { AccountEmail } from '../../components/auth/AccountEmail';
import { typography, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  Button,
  EditableProfileAvatar,
  ErrorState,
  FormScreen,
  InlineMessage,
  LoadingView,
  TextField,
  type ActionSheetItem,
  type TextFieldRef,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useField } from '../../hooks/useField';
import { useMyProfile } from '../../hooks/useMyProfile';
import {
  useProfilePhotoChoice,
  type PhotoNotice,
} from '../../hooks/useProfilePhotoChoice';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useSaveProfile } from '../../hooks/useSaveProfile';
import { useThemedStyles } from '../../hooks/useTheme';
import { confirmDestructive } from '../../lib/confirm';
import { fieldError } from '../../lib/validation';
import { NameSchema } from '../../modules/auth/auth.schema';
import { hasNameChange } from '../../modules/profile/edit-profile';
import { discardMessage, shownPhoto } from '../../modules/profile/profile-save';
import type { RootScreenProps } from '../../navigation/types';

const UNCHANGED_HINT = 'Altere o nome ou a foto para salvar.';

/** Editar perfil (FR-PRF-001, FR-PRF-002, screens.md §13): nome e foto. */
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
  // A foto salva vem do meu perfil público. Ainda não carregado não quer dizer
  // ausente: o "Salvar" confere no banco (write-sets W2f e W2f-c).
  const myPublicProfile = usePublicProfiles([uid]).get(uid);
  const photo = useProfilePhotoChoice(myPublicProfile?.photo);
  // O nome salvo: o de quando a tela abriu, ou o último confirmado. O RTDB
  // aplica a gravação no aparelho antes da confirmação, e o nome ao vivo
  // esconderia a alteração ainda não salva.
  const [savedName, setSavedName] = useState(initialName);
  // Depois de aberto, o banco não sobrescreve o campo.
  const name = useField(NameSchema, initialName);
  const nameRef = useRef<TextFieldRef>(null);
  const saving = useSaveProfile();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const isNameChanged = hasNameChange(name.value, savedName);
  const isChanged = isNameChanged || photo.pending !== null;
  const avatarPhoto = shownPhoto(myPublicProfile?.photo, photo.pending);

  // Durante a gravação, voltar fica bloqueado sem diálogo; com alteração
  // pendente, pergunta antes de descartar (screens.md §13.6, §13.11.4).
  usePreventRemove(
    saving.isRunning || (isChanged && !saving.isDone),
    ({ data }) => {
      if (saving.isRunning) {
        return;
      }
      confirmDestructive({
        title: 'Descartar alterações?',
        message: discardMessage(isNameChanged, photo.pending),
        confirmLabel: 'Descartar',
        cancelLabel: 'Continuar editando',
        onConfirm: () => navigation.dispatch(data.action),
      });
    },
  );

  // Depois de renderizar sem o bloqueio acima: volta para Conta com o aviso.
  useEffect(() => {
    if (saving.isDone) {
      navigation.popTo('Home', {
        screen: 'Account',
        params: { profileUpdated: true },
      });
    }
  }, [saving.isDone, navigation]);

  const handleSubmit = async () => {
    if (!isChanged || photo.isPreparing) {
      return;
    }
    // A mensagem anterior some a cada toque, também com o nome inválido.
    saving.clearMessage();
    if (isNameChanged && !name.validate()) {
      nameRef.current?.focus();
      const message = fieldError(NameSchema, name.value);
      if (Platform.OS === 'ios' && message !== null) {
        AccessibilityInfo.announceForAccessibility(message);
      }
      return;
    }
    // Grava os valores do momento do toque; o nome sem os espaços das pontas.
    const sentName = isNameChanged ? name.value.trim() : undefined;
    const remaining = await saving.save(
      { name: sentName, photo: photo.pending ?? undefined },
      myPublicProfile !== undefined, // falso também enquanto carrega
    );
    if (remaining === null) {
      return;
    }
    if (sentName !== undefined && remaining.name === undefined) {
      setSavedName(sentName);
    }
    if (photo.pending !== null && remaining.photo === undefined) {
      photo.markSaved();
    }
  };

  const sheetItems: ActionSheetItem[] = [
    {
      label: 'Tirar foto',
      icon: 'camera-outline',
      onPress: () => photo.choose('camera'),
    },
    {
      label: 'Escolher da galeria',
      icon: 'images-outline',
      onPress: () => photo.choose('library'),
    },
    // Só com foto na tela, sem confirmação (BR-PRF-012).
    ...(avatarPhoto === undefined
      ? []
      : [
          {
            label: 'Remover foto',
            icon: 'trash-outline' as const,
            isDestructive: true,
            onPress: photo.remove,
          },
        ]),
  ];

  return (
    <FormScreen>
      <EditableProfileAvatar
        name={name.value}
        uid={uid}
        photo={avatarPhoto}
        isPreparingPhoto={photo.isPreparing}
        isDisabled={saving.isRunning}
        onEditPhoto={() => setIsSheetOpen(true)}
      />
      <PhotoNoticeMessage notice={photo.notice} />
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
      <InlineMessage tone="error" message={saving.message} />
      <Button
        title="Salvar"
        loadingTitle="Salvando…"
        isLoading={saving.isRunning}
        disabled={!isChanged || photo.isPreparing}
        accessibilityHint={isChanged ? undefined : UNCHANGED_HINT}
        onPress={handleSubmit}
      />
      {!isChanged && <Text style={styles.unchanged}>{UNCHANGED_HINT}</Text>}
      <ActionSheet
        isVisible={isSheetOpen}
        title="Foto do perfil"
        items={sheetItems}
        onClose={() => setIsSheetOpen(false)}
      />
    </FormScreen>
  );
}

/** Erro da foto (imagem inutilizável, seletor que não abriu) ou permissão negada. */
function PhotoNoticeMessage({ notice }: { notice: PhotoNotice | null }) {
  if (notice === null) {
    return null;
  }
  if (notice.kind === 'error') {
    return <InlineMessage tone="error" message={notice.message} />;
  }
  return (
    <InlineMessage
      tone="warning"
      icon="lock-closed-outline"
      message={notice.message}
      action={{
        label: 'Abrir ajustes',
        onPress: () => {
          Linking.openSettings().catch(error => console.error(error));
        },
      }}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    unchanged: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
  });
