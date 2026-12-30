import { usePreventRemove } from '@react-navigation/native';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  cancelButtonFor,
  submitButtonFor,
} from '../../components/social/ModalHeaderButtons';
import { NewPostPhotoPreview } from '../../components/social/NewPostPhotoPreview';
import { social } from '../../components/socialTokens';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Avatar,
  Button,
  ConnectionBanner,
  FormScreen,
  InlineMessage,
  TextField,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useMyProfile } from '../../hooks/useMyProfile';
import { useNewPostForm } from '../../hooks/useNewPostForm';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useThemedStyles } from '../../hooks/useTheme';
import { confirmDestructive } from '../../lib/confirm';
import {
  DISCARD_LABEL,
  DISCARD_POST_MESSAGE,
  DISCARD_POST_TITLE,
  KEEP_EDITING_LABEL,
  NEW_POST_TITLE,
  POST_AUDIENCE_TEXT,
  POST_MAX_LENGTH,
  POST_PLACEHOLDER,
  PUBLISH_LABEL,
  PUBLISHING_LABEL,
} from '../../lib/posts';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'NewPost'>;

export const POST_FIELD_LABEL = 'Postagem';

/**
 * Nova postagem (FR-SOC-007, BR-SOC-005/006, design social SOC-04): texto
 * e/ou uma foto. Fecha ao publicar; com conteúdo, sair pergunta antes de
 * descartar; publicando, sair fica bloqueado.
 */
export function NewPostScreen({ navigation, route }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const isOffline = useIsOffline();
  const myProfile = useMyProfile();
  const myPublicProfile = usePublicProfiles([uid]).get(uid);
  const name =
    myPublicProfile?.name ??
    (myProfile.status === 'ready' ? myProfile.data.name : '');
  const form = useNewPostForm({
    opensLibrary: route.params?.source === 'library',
  });
  const [isPublished, setIsPublished] = useState(false);

  usePreventRemove(
    !isPublished && (form.isPublishing || form.hasContent),
    ({ data }) => {
      if (form.isPublishing) return;
      confirmDestructive({
        title: DISCARD_POST_TITLE,
        message: DISCARD_POST_MESSAGE,
        confirmLabel: DISCARD_LABEL,
        cancelLabel: KEEP_EDITING_LABEL,
        onConfirm: () => navigation.dispatch(data.action),
      });
    },
  );

  // Fecha depois de renderizar sem o bloqueio acima.
  useEffect(() => {
    if (isPublished) navigation.goBack();
  }, [isPublished, navigation]);

  const { publish, canPublish, isPublishing } = form;
  useLayoutEffect(() => {
    const submit = () => {
      publish()
        .then(isDone => {
          if (isDone) setIsPublished(true);
        })
        .catch(error => console.error(error));
    };
    navigation.setOptions({
      title: NEW_POST_TITLE,
      gestureEnabled: !isPublishing,
      headerLeft: cancelButtonFor(() => navigation.goBack(), isPublishing),
      headerRight: submitButtonFor({
        title: isPublishing ? PUBLISHING_LABEL : PUBLISH_LABEL,
        isEnabled: canPublish,
        isLoading: isPublishing,
        onPress: submit,
      }),
    });
  }, [navigation, publish, canPublish, isPublishing]);

  return (
    <>
      <ConnectionBanner isVisible={isOffline} />
      <FormScreen>
        <View style={styles.form}>
          <View style={styles.author}>
            <Avatar name={name} uid={uid} photo={myPublicProfile?.photo} size="md" />
            <View style={styles.authorText}>
              <Text style={styles.name} numberOfLines={1}>
                {name}
              </Text>
              <Text style={styles.audience}>{POST_AUDIENCE_TEXT}</Text>
            </View>
          </View>
          <TextField
            label={POST_FIELD_LABEL}
            placeholder={POST_PLACEHOLDER}
            value={form.text}
            onChangeText={form.setText}
            maxLength={POST_MAX_LENGTH}
            multiline
            visibleLines={6}
            autoFocus={route.params?.source !== 'library'}
            editable={!isPublishing}
            showsCounter
            counterFrom={social.counterFrom}
          />
          {form.photo !== null && (
            <NewPostPhotoPreview
              photo={form.photo}
              onRemove={form.removePhoto}
              disabled={isPublishing}
            />
          )}
          {form.message !== null && (
            <InlineMessage tone={form.message.tone} message={form.message.text} />
          )}
          {form.photo === null && (
            <View style={styles.photoButtons}>
              <Button
                title="Galeria"
                icon="images-outline"
                variant="outline"
                size="sm"
                disabled={isPublishing}
                onPress={() => form.choosePhoto('library')}
              />
              <Button
                title="Câmera"
                icon="camera-outline"
                variant="outline"
                size="sm"
                disabled={isPublishing}
                onPress={() => form.choosePhoto('camera')}
              />
            </View>
          )}
        </View>
      </FormScreen>
    </>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    form: { gap: spacing.md },
    author: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
    authorText: { flex: 1, gap: spacing.xxs },
    name: { ...typography.label, color: c.onSurface },
    audience: { ...typography.bodySmall, color: c.onSurfaceVariant },
    photoButtons: { flexDirection: 'row', gap: spacing.sm },
  });
