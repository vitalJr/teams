import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBlockingOverlay } from '../../hooks/useBlockingOverlay';
import { useCounterAnnouncements } from '../../hooks/useCounterAnnouncements';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { characterCounter } from '../../lib/composer';
import {
  darkColors,
  media,
  radius,
  sizes,
  spacing,
  typography,
} from '../theme';
import { IconButton } from '../ui';

type ImageSendPreviewProps = {
  /** Foto escolhida, ainda sem compressão. */
  uri: string;
  caption: string;
  onChangeCaption: (caption: string) => void;
  maxLength: number;
  /** Comprimindo e pondo na fila: sem novo envio nem cancelar. */
  isSending: boolean;
  onCancel: () => void;
  onSend: () => void;
};

/**
 * Prévia antes de enviar (components.md, ImageSendPreview): a foto em tela
 * cheia, "Cancelar" no topo e a legenda com o botão de enviar na base.
 */
export function ImageSendPreview({
  uri,
  caption,
  onChangeCaption,
  maxLength,
  isSending,
  onCancel,
  onSend,
}: ImageSendPreviewProps) {
  const insets = useSafeAreaInsets();
  useBlockingOverlay(true);
  const isKeyboardVisible = useKeyboardHeight() > 0;
  const counter = characterCounter(caption.length, maxLength);
  useCounterAnnouncements(counter?.label ?? null, counter?.isAtLimit ?? false);
  const paddingBottom = (isKeyboardVisible ? 0 : insets.bottom) + spacing.sm;

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.top, { paddingTop: insets.top }]}>
          <IconButton
            icon="close"
            label="Cancelar"
            color={media.onBackground}
            disabled={isSending}
            onPress={onCancel}
          />
        </View>
        <Image
          source={{ uri }}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Foto escolhida"
          style={styles.image}
        />
        <View style={[styles.bottom, { paddingBottom }]}>
          {counter !== null && (
            <Text
              style={[styles.counter, counter.isAtLimit && styles.counterLimit]}
            >
              {counter.label}
            </Text>
          )}
          <View style={styles.row}>
            <TextInput
              accessibilityLabel="Legenda"
              style={styles.input}
              placeholder="Adicionar legenda"
              placeholderTextColor={darkColors.onSurfaceVariant}
              selectionColor={darkColors.primary}
              keyboardAppearance="dark"
              multiline
              editable={!isSending}
              maxLength={maxLength}
              value={caption}
              onChangeText={onChangeCaption}
            />
            {isSending ? (
              <View
                accessible
                accessibilityLabel="Enviando imagem"
                accessibilityState={{ busy: true }}
                style={styles.sending}
              >
                <ActivityIndicator color={media.onBackground} />
              </View>
            ) : (
              <IconButton
                icon="send"
                label="Enviar imagem"
                variant="filled"
                onPress={onSend}
              />
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const INPUT_MIN_HEIGHT = 44;
const INPUT_MAX_HEIGHT = 120;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: media.background },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.xs,
  },
  image: { flex: 1 },
  bottom: {
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.ms,
    backgroundColor: media.controlScrim,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  counter: {
    ...typography.caption,
    color: media.onBackground,
    textAlign: 'right',
    marginBottom: spacing.xs,
  },
  // Sobre o fundo preto da mídia valem as cores do tema escuro.
  counterLimit: { color: darkColors.error },
  input: {
    flex: 1,
    minHeight: INPUT_MIN_HEIGHT,
    maxHeight: INPUT_MAX_HEIGHT,
    borderRadius: radius.xl + 2,
    borderWidth: 1,
    borderColor: darkColors.outline,
    color: media.onBackground,
    fontSize: typography.body.fontSize,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.ms,
    paddingBottom: spacing.ms,
  },
  sending: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
