import { Alert } from 'react-native';

type ConfirmOptions = {
  title: string;
  message?: string;
  /** Rótulo do botão destrutivo (ex.: "Sair", "Recusar"). */
  confirmLabel: string;
  /** Rótulo do botão que desiste. Padrão: "Cancelar". */
  cancelLabel?: string;
  onConfirm: () => void;
};

/** BR-DSG-004: ações destrutivas pedem confirmação no `Alert` nativo (D10). */
export function confirmDestructive({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  onConfirm,
}: ConfirmOptions): void {
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
