import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  findNodeHandle,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  motion,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

export type ActionSheetItem = {
  label: string;
  icon: IconName;
  onPress: () => void;
  isDestructive?: boolean;
};

type ActionSheetProps = {
  isVisible: boolean;
  title?: string;
  items: readonly ActionSheetItem[];
  onClose: () => void;
};

type ViewRef = React.ComponentRef<typeof View>;

/** Distância que a folha sobe ao abrir. */
const SLIDE_DISTANCE = 48;
const ITEM_HEIGHT = 56;
const HANDLE_WIDTH = 32;
const HANDLE_HEIGHT = 4;

/**
 * Menu de opções numa folha inferior (D10), com "Cancelar" no fim. Fecha ao
 * tocar no véu, com o voltar do Android, o escape do iOS ou ao escolher um item.
 */
export function ActionSheet({
  isVisible,
  title,
  items,
  onClose,
}: ActionSheetProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar menu"
          onPress={onClose}
          style={styles.scrim}
        />
        <SheetBody
          title={title}
          items={items}
          onClose={onClose}
          bottomInset={insets.bottom}
        />
      </View>
    </Modal>
  );
}

type SheetBodyProps = Omit<ActionSheetProps, 'isVisible'> & {
  bottomInset: number;
};

function SheetBody({ title, items, onClose, bottomInset }: SheetBodyProps) {
  const styles = useThemedStyles(createStyles);
  const isReduceMotion = useReduceMotion();
  const offset = useRef(new Animated.Value(SLIDE_DISTANCE)).current;
  const firstItemRef = useRef<ViewRef>(null);

  useEffect(() => {
    const animation = Animated.timing(offset, {
      toValue: 0,
      duration: isReduceMotion ? 0 : motion.duration.normal,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [offset, isReduceMotion]);

  // O leitor de tela começa pelo primeiro item.
  useEffect(() => {
    const node = findNodeHandle(firstItemRef.current);
    if (typeof node === 'number') {
      AccessibilityInfo.setAccessibilityFocus(node);
    }
  }, []);

  const choose = (onPress: () => void) => {
    onClose();
    onPress();
  };

  return (
    <Animated.View
      accessibilityViewIsModal
      onAccessibilityEscape={onClose}
      style={[
        styles.sheet,
        { paddingBottom: bottomInset + spacing.sm },
        { transform: [{ translateY: offset }] },
      ]}
    >
      <View style={styles.handle} />
      {title !== undefined && <Text style={styles.title}>{title}</Text>}
      {items.map((item, itemIndex) => (
        <SheetRow
          key={item.label}
          ref={itemIndex === 0 ? firstItemRef : undefined}
          label={item.label}
          icon={item.icon}
          isDestructive={item.isDestructive === true}
          onPress={() => choose(item.onPress)}
        />
      ))}
      <SheetRow label="Cancelar" onPress={onClose} isDestructive={false} />
    </Animated.View>
  );
}

type SheetRowProps = {
  label: string;
  icon?: IconName;
  isDestructive: boolean;
  onPress: () => void;
  ref?: React.Ref<ViewRef>;
};

function SheetRow({ label, icon, isDestructive, onPress, ref }: SheetRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const color = isDestructive ? colors.error : colors.onSurface;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon !== undefined && (
        <Ionicons name={icon} size={iconSize.lg} color={color} />
      )}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { flex: 1, justifyContent: 'flex-end' },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: c.scrim },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
      paddingTop: spacing.sm,
    },
    handle: {
      alignSelf: 'center',
      width: HANDLE_WIDTH,
      height: HANDLE_HEIGHT,
      borderRadius: radius.pill,
      backgroundColor: c.outline,
      marginBottom: spacing.sm,
    },
    title: {
      ...typography.caption,
      color: c.onSurfaceVariant,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
    row: {
      minHeight: ITEM_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      paddingHorizontal: spacing.lg,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    label: { ...typography.body },
  });
