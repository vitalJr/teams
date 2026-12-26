import { usePreventRemove } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { typography, type ColorTokens } from '../../components/theme';
import {
  Avatar,
  Button,
  FormScreen,
  InlineMessage,
  TextField,
  type TextFieldRef,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useGroup } from '../../hooks/useGroup';
import { useGroupAdminForm } from '../../hooks/useGroupAdminWrite';
import { useSnackbar } from '../../hooks/useSnackbar';
import { useThemedStyles } from '../../hooks/useTheme';
import { confirmDestructive } from '../../lib/confirm';
import {
  adminNotice,
  GROUP_RENAMED_MESSAGE,
  hasGroupNameChange,
  RENAME_GROUP_FAILED_MESSAGE,
  UNCHANGED_NAME_HINT,
  type AdminActionOutcome,
} from '../../lib/group-admin';
import { nameCounter } from '../../lib/new-group';
import { fieldError } from '../../lib/validation';
import { renameGroup } from '../../modules/groups/group-admin.service';
import {
  GROUP_NAME_MAX_LENGTH,
  GroupNameSchema,
} from '../../modules/groups/group.schema';
import type { RootScreenProps } from '../../navigation/types';

/** Renomear grupo (screens.md §29.4, FR-GRP-006, BR-GRP-008, W24). */
export function RenameGroupScreen({
  navigation,
  route,
}: RootScreenProps<'RenameGroup'>) {
  const { groupId } = route.params;
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const group = useGroup(groupId);
  // O nome atual é o ao vivo; o campo não é sobrescrito por ele.
  const currentName =
    group.status === 'ready' && group.data !== null
      ? group.data.name
      : route.params.name;
  const [draft, setDraft] = useState(route.params.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  const nameRef = useRef<TextFieldRef>(null);
  const saving = useGroupAdminForm();
  const isChanged = hasGroupNameChange(draft, currentName);

  // Gravando: voltar bloqueado sem diálogo; com alteração, "Descartar alterações?".
  usePreventRemove(
    saving.isRunning || (isChanged && !isDone),
    ({ data }) => {
      if (saving.isRunning) {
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

  // Depois de renderizar sem o bloqueio acima.
  useEffect(() => {
    if (isDone) {
      navigation.goBack();
    }
  }, [isDone, navigation]);

  const handleChangeText = (value: string) => {
    setDraft(value);
    setNameError(null);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!isChanged) {
      return;
    }
    const error = fieldError(GroupNameSchema, draft);
    if (error !== null) {
      setNameError(error);
      nameRef.current?.focus();
      return;
    }
    setSaveError(null);
    const outcome = await saving.run(
      () => renameGroup(uid, groupId, GroupNameSchema.parse(draft)),
      (lateOutcome, isOpen) => handleOutcome(lateOutcome, isOpen),
    );
    if (outcome !== null) {
      handleOutcome(outcome, true);
    }
  };

  // Falha: erro na tela, texto mantido. Sem conexão ou 10 s: fica na tela;
  // o resultado tardio decide depois. Os outros casos voltam a Dados do grupo.
  const handleOutcome = (outcome: AdminActionOutcome, isOpen: boolean) => {
    if (outcome.kind === 'failed') {
      if (isOpen) {
        setSaveError(outcome.message ?? RENAME_GROUP_FAILED_MESSAGE);
      } else {
        showSnackbar({
          message: RENAME_GROUP_FAILED_MESSAGE,
          icon: 'alert-circle-outline',
        });
      }
      return;
    }
    const notice = adminNotice(outcome, {
      success: () => GROUP_RENAMED_MESSAGE,
      failure: RENAME_GROUP_FAILED_MESSAGE,
    });
    if (notice !== null) {
      showSnackbar(notice);
    }
    if (isOpen && outcome.kind !== 'offline' && outcome.kind !== 'timeout') {
      setIsDone(true);
    }
  };

  return (
    <FormScreen>
      <View style={styles.avatar}>
        <Avatar
          name={draft}
          uid={groupId}
          size="xl"
          emptyIcon="people-outline"
        />
      </View>
      <TextField
        ref={nameRef}
        label="Nome do grupo"
        autoFocus
        autoCapitalize="sentences"
        returnKeyType="done"
        maxLength={GROUP_NAME_MAX_LENGTH}
        editable={!saving.isRunning}
        value={draft}
        onChangeText={handleChangeText}
        onSubmitEditing={handleSave}
        helperText={nameCounter(draft)}
        errorText={nameError}
      />
      <InlineMessage tone="error" message={saveError} />
      <Button
        title="Salvar"
        loadingTitle="Salvando…"
        isLoading={saving.isRunning}
        disabled={!isChanged}
        accessibilityHint={isChanged ? undefined : UNCHANGED_NAME_HINT}
        onPress={handleSave}
      />
      {!isChanged && <Text style={styles.unchanged}>{UNCHANGED_NAME_HINT}</Text>}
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
