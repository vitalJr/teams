import React, { useLayoutEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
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
import { useThemedStyles } from '../../hooks/useTheme';
import {
  canSendTestimonial,
  DELETE_TESTIMONIAL_LABEL,
  EDIT_TESTIMONIAL_TITLE,
  editWarningText,
  recipientHint,
  TESTIMONIAL_MAX_LENGTH,
  testimonialCounterText,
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

  if (mine.status === 'loading') return <LoadingView />;
  if (mine.status === 'error') {
    return <ErrorState message={mine.message} onRetry={mine.retry} />;
  }
  return (
    <TestimonialForm
      ownerUid={ownerUid}
      ownerName={name}
      current={mine.data}
      onClose={() => navigation.goBack()}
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
  // O texto inicial é lido uma vez: mudanças ao vivo não apagam o que se digita.
  const [text, setText] = useState(
    current.state === 'none' ? '' : current.testimonial.text,
  );
  const { save, isSaving, errorMessage } = useSaveTestimonial(ownerUid, ownerName);
  const requestDelete = useDeleteTestimonial(ownerUid, onClose);
  const isSendEnabled = canSendTestimonial(text) && !isSaving;

  useLayoutEffect(() => {
    const submit = () => {
      save(text, isEdit)
        .then(isSaved => {
          if (isSaved) onClose();
        })
        .catch(error => console.error(error));
    };
    setHeader({
      title: isEdit ? EDIT_TESTIMONIAL_TITLE : WRITE_TESTIMONIAL_TITLE,
      headerLeft: cancelButtonFor(onClose),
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
            <InlineMessage tone="info" message={editWarningText(ownerName)} />
          ) : (
            <View style={styles.recipient}>
              <Text style={styles.recipientTitle} accessibilityRole="header">
                {testimonialRecipientTitle(ownerName)}
              </Text>
              <Text style={styles.hint}>{recipientHint(ownerName)}</Text>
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
            helperText={testimonialCounterText(text) ?? undefined}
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

/** "Cancelar" no cabeçalho do modal. */
function cancelButtonFor(onPress: () => void) {
  return () => (
    <Button title="Cancelar" variant="text" size="sm" onPress={onPress} />
  );
}

/** "Enviar" / "Salvar" (`filled sm`); desabilitado com o campo vazio. */
function submitButtonFor({
  title,
  isEnabled,
  isLoading,
  onPress,
}: {
  title: string;
  isEnabled: boolean;
  isLoading: boolean;
  onPress: () => void;
}) {
  return () => (
    <Button
      title={title}
      size="sm"
      disabled={!isEnabled}
      isLoading={isLoading}
      onPress={onPress}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    form: { gap: spacing.md },
    recipient: { gap: spacing.xs },
    recipientTitle: { ...typography.title, color: c.onSurface },
    hint: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
