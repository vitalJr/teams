import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IMAGE_LOAD_FAILED_SHORT_TEXT } from '../../lib/image-message';
import { iconSize, media, sizes, spacing, typography } from '../theme';
import { IconButton } from '../ui';

type ViewerTopBarProps = {
  onClose: () => void;
  /** Sem `onSave` (imagem que não pôde ser exibida), a direita fica vazia. */
  onSave?: () => void;
  isSaving?: boolean;
};

/** Barra de cima: "Fechar" à esquerda e "Salvar no aparelho" à direita. */
export function ViewerTopBar({
  onClose,
  onSave,
  isSaving = false,
}: ViewerTopBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.top, { paddingTop: insets.top }]}>
      <IconButton
        icon="close"
        label="Fechar"
        color={media.onBackground}
        onPress={onClose}
      />
      {onSave !== undefined && (
        <IconButton
          icon="download-outline"
          label="Salvar no aparelho"
          color={media.onBackground}
          disabled={isSaving}
          onPress={onSave}
        />
      )}
    </View>
  );
}

type ViewerBottomBarProps = {
  caption: string;
  /** "Ana Souza · Hoje, 13:41". */
  metaLine: string;
  /** Um elemento só para o leitor de tela: "{legenda}. {autor}, {dia}, {hora}". */
  spokenDetails: string;
  /** Altura da barra, para o aviso de "Salvar" aparecer acima dela. */
  onLayout?: (event: LayoutChangeEvent) => void;
};

/** Barra de baixo: legenda (até 4 linhas) e autor com a data. */
export function ViewerBottomBar({
  caption,
  metaLine,
  spokenDetails,
  onLayout,
}: ViewerBottomBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessible
      accessibilityLabel={spokenDetails}
      onLayout={onLayout}
      style={[styles.bottom, { paddingBottom: spacing.ms + insets.bottom }]}
    >
      {caption !== '' && (
        <Text numberOfLines={4} style={styles.caption}>
          {caption}
        </Text>
      )}
      <Text style={styles.meta}>{metaLine}</Text>
    </View>
  );
}

/** Centro da tela quando a imagem não pode ser exibida. */
export function ViewerError() {
  return (
    <View style={styles.error} accessible accessibilityRole="alert">
      <Ionicons
        name="alert-circle-outline"
        size={iconSize.xl}
        color={media.onBackground}
      />
      <Text style={styles.errorText}>{IMAGE_LOAD_FAILED_SHORT_TEXT}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.xs,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.xs,
    paddingTop: spacing.ms,
    paddingHorizontal: spacing.md,
    backgroundColor: media.controlScrim,
  },
  caption: { ...typography.body, color: media.onBackground },
  meta: { ...typography.bodySmall, color: media.onBackground },
  error: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  errorText: {
    ...typography.body,
    color: media.onBackground,
    textAlign: 'center',
  },
});
