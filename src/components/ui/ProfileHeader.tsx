import Ionicons from '@expo/vector-icons/Ionicons';
import React, { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useDelayedVisibility } from '../../hooks/useDelayedVisibility';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  avatarText,
  iconSize,
  motion,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import { Avatar, type AvatarSize } from './Avatar';
import { IconButton } from './IconButton';

type ProfileHeaderProps = {
  name: string;
  /** uid (ou id do grupo): define a cor do avatar. */
  uid: string;
  /**
   * Linha abaixo do nome (e-mail, ou "{n} membros" num grupo). Sem ela (ex.:
   * ex-contato sem e-mail no resumo), a linha some e só o nome é lido.
   */
  subtitle?: string;
  /** Foto compacta do perfil público (STEP-PRF-02). */
  photo?: string;
  /** Ação abaixo do e-mail (ex.: "Editar perfil"), fora do bloco lido junto. */
  action?: ReactNode;
  /** Padrão `xl`; Dados do grupo usa `lg` (screens.md §26.5). */
  avatarSize?: AvatarSize;
  /**
   * Só administradores (screens.md §29.1): nome + lápis viram um único botão
   * "Renomear grupo, {nome}". Sem a prop, igual a antes.
   */
  onRename?: () => void;
  /** Conta excluída: avatar genérico (D22, P-DEL-D1). */
  isDeleted?: boolean;
};

/** Bloco centralizado com avatar `xl`, nome e e-mail, sem limite de linhas (components.md §17). */
export function ProfileHeader({
  name,
  uid,
  subtitle,
  photo,
  action,
  avatarSize = 'xl',
  onRename,
  isDeleted = false,
}: ProfileHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const hasSubtitle = subtitle !== undefined && subtitle !== '';

  if (onRename !== undefined) {
    return (
      <View style={styles.container}>
        <View style={styles.identity}>
          <Avatar name={name} uid={uid} size={avatarSize} photo={photo} />
          <RenameButton name={name} onPress={onRename} />
          {hasSubtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        {action !== undefined && <View style={styles.action}>{action}</View>}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View
        accessible
        accessibilityLabel={hasSubtitle ? `${name}, ${subtitle}` : name}
        style={styles.identity}
      >
        <Avatar
          name={name}
          uid={uid}
          size={avatarSize}
          photo={photo}
          isDeleted={isDeleted}
        />
        <Text style={styles.name}>{name}</Text>
        {hasSubtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {action !== undefined && <View style={styles.action}>{action}</View>}
    </View>
  );
}

/** Nome + `create-outline` em `primary`, com 48 de toque (components.md §21). */
function RenameButton({
  name,
  onPress,
}: {
  name: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Renomear grupo, ${name}`}
      accessibilityHint="Abre a edição do nome."
      onPress={onPress}
      style={({ pressed }) => [styles.renameRow, pressed && styles.pressed]}
    >
      <Text style={[styles.name, styles.renameName]}>{name}</Text>
      <View style={styles.renameIcon}>
        <Ionicons
          name="create-outline"
          size={iconSize.md}
          color={colors.primary}
        />
      </View>
    </Pressable>
  );
}

type EditableAvatarProps = {
  name: string;
  uid: string;
  photo?: string;
  onEditPhoto: () => void;
  /** Preparando a foto: spinner sobre o avatar e câmera desabilitada. */
  isPreparingPhoto: boolean;
  /** Salvando: só desabilita a câmera e o toque no avatar, sem spinner. */
  isDisabled: boolean;
};

/**
 * Variante `editable` do `ProfileHeader` (Editar perfil, screens.md §13.11.1):
 * só o avatar, com o botão "Alterar foto". Tocar no avatar faz o mesmo, mas ele
 * não é focável, para o leitor de tela não ouvir dois botões iguais.
 */
export function EditableProfileAvatar({
  name,
  uid,
  photo,
  onEditPhoto,
  isPreparingPhoto,
  isDisabled,
}: EditableAvatarProps) {
  const styles = useThemedStyles(createStyles);
  const isCameraDisabled = isPreparingPhoto || isDisabled;

  return (
    <View style={styles.editable}>
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        disabled={isCameraDisabled}
        onPress={onEditPhoto}
      >
        <Avatar name={name} uid={uid} size="xl" photo={photo} />
        {isPreparingPhoto && <BusyOverlay />}
      </Pressable>
      <View style={styles.cameraButton}>
        <View style={styles.cameraRing} />
        <IconButton
          icon="camera-outline"
          label="Alterar foto"
          variant="filled"
          size="sm"
          disabled={isCameraDisabled}
          onPress={onEditPhoto}
        />
      </View>
    </View>
  );
}

/** Spinner sobre o avatar, só depois de 150 ms (D15). */
function BusyOverlay() {
  const styles = useThemedStyles(createStyles);
  const isVisible = useDelayedVisibility(motion.skeletonDelayMs);
  if (!isVisible) {
    return null;
  }
  return (
    <View style={styles.busy}>
      <ActivityIndicator color={avatarText} />
    </View>
  );
}

const CAMERA_SIZE = 36;
const CAMERA_RING = 3;
const RING_SIZE = CAMERA_SIZE + CAMERA_RING * 2;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { alignItems: 'center', padding: spacing.lg },
    identity: { alignItems: 'center', gap: spacing.xs },
    action: { marginTop: spacing.md },
    name: {
      ...typography.headline,
      color: c.onSurface,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
    renameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: sizes.touchTarget,
      marginTop: spacing.sm,
      paddingLeft: sizes.touchTarget,
      borderRadius: radius.md,
    },
    renameName: { marginTop: 0, flexShrink: 1 },
    renameIcon: {
      width: sizes.touchTarget,
      height: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { backgroundColor: c.pressedOverlay },
    subtitle: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
    editable: {
      alignSelf: 'center',
      width: sizes.avatar.xl,
      height: sizes.avatar.xl,
    },
    busy: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderRadius: radius.pill,
      backgroundColor: c.scrim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Toque de 48; o círculo de 36 fica no canto, com um anel na cor do fundo.
    cameraButton: {
      position: 'absolute',
      right: -(sizes.touchTarget - RING_SIZE) / 2,
      bottom: -(sizes.touchTarget - RING_SIZE) / 2,
    },
    cameraRing: {
      position: 'absolute',
      top: (sizes.touchTarget - RING_SIZE) / 2,
      left: (sizes.touchTarget - RING_SIZE) / 2,
      width: RING_SIZE,
      height: RING_SIZE,
      borderRadius: radius.pill,
      backgroundColor: c.background,
    },
  });
