import React, { useEffect, useRef, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCounterAnnouncements } from '../../hooks/useCounterAnnouncements';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { characterCounter, composerAction } from '../../lib/composer';
import { EDITING_ANNOUNCEMENT } from '../../lib/message-edit';
import { radius, spacing, typography, type ColorTokens } from '../theme';
import { IconButton } from '../ui';
import { EditingBar } from './EditingBar';

/** Modo de edição (STEP-MSG-02): faixa acima do campo e botão "Salvar edição". */
export type ComposerEditing = {
  originalText: string;
  onCancel: () => void;
  onSave: () => void;
};

type MessageComposerProps = {
  text: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  maxLength: number;
  autoFocus?: boolean;
  /** "Anexar imagem" (STEP-ATT-02): abre "Câmera" / "Galeria". */
  onAttach?: () => void;
  /** Editando uma mensagem: sem anexar, e o botão salva em vez de enviar. */
  editing?: ComposerEditing;
  /** Também o rótulo lido do campo (comentários: "Escreva um comentário…"). */
  placeholder?: string;
  /** Contador a partir deste número de caracteres (padrão: faltando 100). */
  counterFrom?: number;
  /** Envio em andamento (comentários): o botão fica desativado. */
  isSending?: boolean;
  /** Muda para pedir foco no campo (ex.: "Comentar" na Postagem). */
  focusRequest?: number;
};

/** Campo de mensagem + botões de anexar e enviar, no rodapé do chat. */
export function MessageComposer({
  text,
  onChangeText,
  onSend,
  maxLength,
  autoFocus = false,
  onAttach,
  editing,
  placeholder = 'Mensagem',
  counterFrom,
  isSending = false,
  focusRequest = 0,
}: MessageComposerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isKeyboardVisible = useKeyboardHeight() > 0;
  const counter = characterCounter(text.length, maxLength, counterFrom);
  // O envio é otimista: o campo nunca fica preso esperando o servidor.
  const action = composerAction(text, editing?.originalText);
  useCounterAnnouncements(counter?.label ?? null, counter?.isAtLimit ?? false);
  const inputRef = useRef<InputRef>(null);
  useEditingFocus(inputRef, editing !== undefined);
  useEffect(() => {
    if (focusRequest > 0) {
      inputRef.current?.focus();
    }
  }, [focusRequest]);

  // A área segura de baixo só vale com o teclado fechado.
  const paddingBottom = (isKeyboardVisible ? 0 : insets.bottom) + spacing.sm;

  return (
    <View style={[styles.composer, { paddingBottom }]}>
      {editing !== undefined && (
        <EditingBar
          originalText={editing.originalText}
          onCancel={editing.onCancel}
        />
      )}
      {counter !== null && (
        <Text
          style={[styles.counter, counter.isAtLimit && styles.counterLimit]}
        >
          {counter.label}
        </Text>
      )}
      <View style={styles.row}>
        {onAttach !== undefined && editing === undefined && (
          <IconButton
            icon="image-outline"
            label="Anexar imagem"
            onPress={onAttach}
          />
        )}
        <TextInput
          ref={inputRef}
          accessibilityLabel={placeholder}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.onSurfaceVariant}
          selectionColor={colors.primary}
          multiline
          autoFocus={autoFocus}
          maxLength={maxLength}
          value={text}
          onChangeText={onChangeText}
        />
        <IconButton
          icon={action.icon}
          label={action.label}
          variant="filled"
          disabled={!action.isEnabled || isSending}
          onPress={editing?.onSave ?? onSend}
        />
      </View>
    </View>
  );
}

type InputRef = ComponentRef<typeof TextInput>;

/**
 * Ao entrar na edição, o campo ganha foco (teclado aberto, cursor no fim do
 * texto) e o leitor de tela anuncia; ao sair, o foco do leitor volta ao campo.
 */
function useEditingFocus(
  inputRef: React.RefObject<InputRef | null>,
  isEditing: boolean,
) {
  const wasEditing = useRef(false);
  useEffect(() => {
    const input = inputRef.current;
    if (isEditing && !wasEditing.current) {
      input?.focus();
      AccessibilityInfo.announceForAccessibility(EDITING_ANNOUNCEMENT);
    } else if (!isEditing && wasEditing.current) {
      const node = findNodeHandle(input);
      if (node !== null && node !== undefined) {
        AccessibilityInfo.setAccessibilityFocus(node);
      }
    }
    wasEditing.current = isEditing;
  }, [inputRef, isEditing]);
}

const INPUT_MIN_HEIGHT = 44;
const INPUT_MAX_HEIGHT = 120;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    composer: {
      paddingHorizontal: spacing.ms,
      paddingTop: spacing.sm,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
    },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
    counter: {
      ...typography.caption,
      color: c.onSurfaceVariant,
      textAlign: 'right',
      marginBottom: spacing.xs,
    },
    counterLimit: { color: c.error },
    input: {
      flex: 1,
      minHeight: INPUT_MIN_HEIGHT,
      maxHeight: INPUT_MAX_HEIGHT,
      borderRadius: radius.xl + 2,
      borderWidth: 1,
      borderColor: c.outline,
      backgroundColor: c.surface,
      color: c.onSurface,
      fontSize: typography.body.fontSize,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.ms,
      paddingBottom: spacing.ms,
    },
  });
