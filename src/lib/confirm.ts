import { showAlert } from './blocking-overlays';

type ConfirmOptions = {
  title: string;
  message?: string;
  /** Rótulo do botão que confirma (ex.: "Sair", "Recusar", "Desbloquear"). */
  confirmLabel: string;
  /** Rótulo do botão que desiste. Padrão: "Cancelar". */
  cancelLabel?: string;
  onConfirm: () => void;
};

/**
 * Confirmação no `Alert` nativo (D10) com o botão de confirmar no estilo
 * padrão: para ações que não apagam nada (ex.: desbloquear, D28).
 */
export function confirmAction(options: ConfirmOptions): void {
  showConfirm(options, 'default');
}

/** BR-DSG-004: ações destrutivas pedem confirmação no `Alert` nativo (D10). */
export function confirmDestructive(options: ConfirmOptions): void {
  showConfirm(options, 'destructive');
}

function showConfirm(
  {
    title,
    message,
    confirmLabel,
    cancelLabel = 'Cancelar',
    onConfirm,
  }: ConfirmOptions,
  confirmStyle: 'default' | 'destructive',
): void {
  showAlert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: confirmStyle, onPress: onConfirm },
  ]);
}

/**
 * BR-DSG-004 com mais de uma ação destrutiva (ex.: "Apagar para todos" e
 * "Apagar para mim", D56): as escolhas na ordem dada e "Cancelar" por último.
 */
export function chooseDestructive({
  title,
  message,
  choices,
  cancelLabel = 'Cancelar',
}: {
  title: string;
  message?: string;
  choices: readonly { label: string; onPress: () => void }[];
  cancelLabel?: string;
}): void {
  showAlert(title, message, [
    ...choices.map(choice => ({
      text: choice.label,
      style: 'destructive' as const,
      onPress: choice.onPress,
    })),
    { text: cancelLabel, style: 'cancel' },
  ]);
}
