import { CommonActions } from '@react-navigation/native';
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../../components/theme';
import {
  Avatar,
  Button,
  FormScreen,
  InlineMessage,
  TextField,
  type TextFieldRef,
} from '../../components/ui';
import { useCreateGroup } from '../../hooks/useCreateGroup';
import { useNewGroupDraft } from '../../hooks/useNewGroupDraft';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useThemedStyles } from '../../hooks/useTheme';
import { fieldError } from '../../lib/validation';
import { membersLine, nameCounter } from '../../lib/new-group';
import {
  GROUP_NAME_MAX_LENGTH,
  GroupNameSchema,
} from '../../modules/groups/group.schema';
import { newGroupId } from '../../modules/groups/group.service';
import type { RootScreenProps } from '../../navigation/types';

/** Avatares empilhados na linha "Membros" (screens.md §26.3). */
const STACKED_AVATARS = 5;

/** Novo grupo, passo 2: nome e "Criar grupo" (screens.md §26.3, FR-GRP-001). */
export function NewGroupNameScreen({
  navigation,
  route,
}: RootScreenProps<'NewGroupName'>) {
  const styles = useThemedStyles(createStyles);
  const { members } = route.params;
  // Gerado ao entrar: o avatar já tem a cor final (BR-DSG-002).
  const [groupId] = useState(() => route.params.groupId ?? newGroupId());
  const [name, setName] = useState(route.params.draftName ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const nameRef = useRef<TextFieldRef>(null);
  const people = usePublicProfiles(members.map(member => member.uid));

  const openChat = useCallback(
    (createdName: string) => {
      // Troca os dois passos pelo chat: voltar leva a Conversas (D49).
      navigation.dispatch(state => {
        const routes = [
          ...state.routes.filter(
            stackRoute =>
              stackRoute.name !== 'NewGroup' &&
              stackRoute.name !== 'NewGroupName',
          ),
          { name: 'GroupChat', params: { groupId, name: createdName } },
        ];
        return CommonActions.reset({
          ...state,
          routes,
          index: routes.length - 1,
        });
      });
    },
    [navigation, groupId],
  );
  const creation = useCreateGroup(groupId, openChat);
  useNewGroupDraft({ draftName: name, groupId, isLocked: creation.isCreating });
  // Gravando: voltar fica bloqueado (§26.3), também pelo gesto do iOS.
  useLayoutEffect(() => {
    navigation.setOptions({
      gestureEnabled: !creation.isCreating,
      headerBackVisible: !creation.isCreating,
    });
  }, [navigation, creation.isCreating]);

  const handleChangeText = (value: string) => {
    setName(value);
    setNameError(null);
    creation.clearError();
  };

  const handleCreate = () => {
    const error = fieldError(GroupNameSchema, name);
    if (error !== null) {
      setNameError(error);
      nameRef.current?.focus();
      return;
    }
    creation.create(
      GroupNameSchema.parse(name),
      // A cópia do nome só com o do perfil público, que é igual a `users` (BR-PRF-006).
      members.map(member => ({
        uid: member.uid,
        name: people.get(member.uid)?.name,
      })),
    );
  };

  return (
    <FormScreen>
      <InlineMessage tone="error" message={creation.error} />
      <View style={styles.avatar}>
        <Avatar
          name={name}
          uid={groupId}
          size="xl"
          emptyIcon="people-outline"
        />
      </View>
      <TextField
        ref={nameRef}
        label="Nome do grupo"
        placeholder="Ex.: Equipe do projeto"
        autoFocus
        autoCapitalize="sentences"
        returnKeyType="done"
        maxLength={GROUP_NAME_MAX_LENGTH}
        editable={!creation.isCreating}
        value={name}
        onChangeText={handleChangeText}
        onSubmitEditing={handleCreate}
        helperText={nameCounter(name)}
        errorText={nameError}
      />
      <View
        accessible
        accessibilityLabel={membersLine(members.length)}
        style={styles.membersRow}
      >
        <Text style={styles.membersText}>{membersLine(members.length)}</Text>
        <View style={styles.stack}>
          {members.slice(0, STACKED_AVATARS).map((member, memberIndex) => {
            const person = people.get(member.uid);
            return (
              <View
                key={member.uid}
                style={[styles.stacked, memberIndex > 0 && styles.overlap]}
              >
                <Avatar
                  name={person?.name ?? member.name}
                  uid={member.uid}
                  photo={person?.photo}
                  size="xs"
                />
              </View>
            );
          })}
        </View>
      </View>
      <Button
        title="Criar grupo"
        loadingTitle="Criando grupo…"
        isLoading={creation.isCreating}
        onPress={handleCreate}
      />
    </FormScreen>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    avatar: { alignItems: 'center' },
    membersRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    membersText: { ...typography.bodySmall, color: c.onSurfaceVariant },
    stack: { flexDirection: 'row' },
    stacked: {
      borderRadius: sizes.avatar.xs,
      borderWidth: 2,
      borderColor: c.background,
    },
    overlap: { marginLeft: -spacing.sm },
  });
