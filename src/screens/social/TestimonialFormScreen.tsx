import { usePreventRemove } from '@react-navigation/native';
import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import { cancelButtonFor, submitButtonFor } from '../../components/social/ModalHeaderButtons';
import { social } from '../../components/socialTokens';
import {
  Avatar,
  Button,
  ConnectionBanner,
  ErrorState,
  FormScreen,
  InlineMessage,
  LoadingView,
  TextField,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import {
  useDeleteTestimonial,
  useSaveTestimonial,
} from '../../hooks/useTestimonialActions';
import { useMyTestimonialFor } from '../../hooks/useTestimonials';
import { useCurrentUser } from '../../hooks/useAuth';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  canSendTestimonial,
  DELETE_TESTIMONIAL_LABEL,
  EDIT_TESTIMONIAL_TITLE,
  editWarningText,
  recipientHint,
  TESTIMONIAL_MAX_LENGTH,
  testimonialRecipientTitle,
  WRITE_TESTIMONIAL_TITLE,
  type MyTestimonial,
} from '../../lib/testimonials';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'TestimonialForm'>;

/**
 * Escrever ou editar o meu depoimento (FR-SOC-005, W35, design social §5
 * SOC-03). Abre com o texto atual quando já existe um (pendente ou aprovado).
 */
export function TestimonialFormScreen({ navigation, route }: ScreenProps) {
  const { ownerUid, name } = route.params;
  const mine = useMyTestimonialFor(ownerUid);
  const close = useCallback(() => navigation.goBack(), [navigation]);

  if (mine.status === 'loading') return <LoadingView />;
  if (mine.status === 'error') {
    return <ErrorState message={mine.message} onRetry={mine.retry} />;
  }
  return (
    <TestimonialForm
      ownerUid={ownerUid}
      ownerName={name}
      current={mine.data}
      onClose={close}
      setHeader={navigation.setOptions}
    />
  );
}

type FormProps = {
  ownerUid: string;
  ownerName: string;
  current: MyTestimonial;
  onClose: () => void;
  setHeader: ScreenProps['navigation']['setOptions'];
};

function TestimonialForm({
  ownerUid,
  ownerName,
  current,
  onClose,
  setHeader,
}: FormProps) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const isOffline = useIsOffline();
  const isEdit = current.state !== 'none';
  const ownerPhoto = usePublicProfiles([ownerUid]).get(ownerUid)?.photo;
  // O texto inicial é lido uma vez: mudanças ao vivo não apagam o que se digita.
  const [text, setText] = useState(
    current.state === 'none' ? '' : current.testimonial.text,
  );
  const { save, isSaving, errorMessage } = useSaveTestimonial(ownerUid, ownerName);
  const requestDelete = useDeleteTestimonial(ownerUid, onClose);
  const isSendEnabled = canSendTestimonial(text) && !isSaving;
  const [isSaved, setIsSaved] = useState(false);

  // Salvando, nem o voltar do Android nem o gesto fecham (R-SOC-6).
  usePreventRemove(isSaving, () => undefined);

  // Fecha depois de renderizar sem o bloqueio acima.
  useEffect(() => {
    if (isSaved) onClose();
  }, [isSaved, onClose]);

  useLayoutEffect(() => {
    const submit = () => {
      save(text, isEdit)
        .then(isDone => {
          if (isDone) setIsSaved(true);
        })
        .catch(error => console.error(error));
    };
    setHeader({
      title: isEdit ? EDIT_TESTIMONIAL_TITLE : WRITE_TESTIMONIAL_TITLE,
      gestureEnabled: !isSaving,
      headerLeft: cancelButtonFor(onClose, isSaving),
      headerRight: submitButtonFor({
        title: isEdit ? 'Salvar' : 'Enviar',
        isEnabled: isSendEnabled,
        isLoading: isSaving,
        onPress: submit,
      }),
    });
  }, [setHeader, isEdit, isSendEnabled, isSaving, save, text, onClose]);

  return (
    <>
      <ConnectionBanner isVisible={isOffline} />
      <FormScreen>
        <View style={styles.form}>
          {isEdit ? (
            <InlineMessage
              tone="warning"
              icon="information-circle-outline"
              message={editWarningText(ownerName)}
            />
          ) : (
            <View style={styles.recipientRow}>
              <Avatar name={ownerName} uid={ownerUid} photo={ownerPhoto} size="md" />
              <View style={styles.recipient}>
                <Text style={styles.recipientTitle} accessibilityRole="header">
                  {testimonialRecipientTitle(ownerName)}
                </Text>
                <Text style={styles.hint}>{recipientHint(ownerName)}</Text>
              </View>
            </View>
          )}
          {errorMessage !== null && (
            <InlineMessage tone="error" message={errorMessage} />
          )}
          <TextField
            label="Depoimento"
            value={text}
            onChangeText={setText}
            maxLength={TESTIMONIAL_MAX_LENGTH}
            multiline
            visibleLines={6}
            autoFocus
            editable={!isSaving}
            showsCounter
            counterFrom={social.counterFrom}
          />
          {isEdit && (
            <Button
              title={DELETE_TESTIMONIAL_LABEL}
              icon="trash-outline"
              variant="outline"
              isDestructive
              disabled={isSaving}
              onPress={() =>
                requestDelete({ authorUid: uid, authorName: ownerName })
              }
            />
          )}
        </View>
      </FormScreen>
    </>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    form: { gap: spacing.md },
    recipientRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
    recipient: { flex: 1, gap: spacing.xs },
    recipientTitle: { ...typography.title, color: c.onSurface },
    hint: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
