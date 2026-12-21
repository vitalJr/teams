import { Alert, type AlertButton, type AlertOptions } from 'react-native';

// Elementos que ficam acima da camada do aviso no app (ActionSheet, prévia de
// envio de imagem, visualizador de imagem e `Alert`). Enquanto um deles está
// aberto, nenhum aviso aparece (BR-PSH-007).

let openCount = 0;

/** Marca um elemento como aberto; devolve a função que o marca como fechado (uma vez só). */
export function openBlockingOverlay(): () => void {
  openCount += 1;
  let isClosed = false;
  return () => {
    if (!isClosed) {
      isClosed = true;
      openCount -= 1;
    }
  };
}

/** Há algum ActionSheet, prévia, visualizador ou `Alert` aberto agora? */
export function isBlockingOverlayOpen(): boolean {
  return openCount > 0;
}

const DEFAULT_BUTTONS: AlertButton[] = [{ text: 'OK' }];

/**
 * `Alert.alert` que avisa quando está aberto: fecha ao tocar em qualquer botão
 * ou ao ser dispensado (toque fora, no Android). Use no lugar de `Alert.alert`.
 */
export function showAlert(
  title: string,
  message?: string,
  buttons: AlertButton[] = DEFAULT_BUTTONS,
  options?: AlertOptions,
): void {
  const close = openBlockingOverlay();
  Alert.alert(
    title,
    message,
    buttons.map(button => ({
      ...button,
      onPress: (value?: string) => {
        close();
        button.onPress?.(value);
      },
    })),
    {
      ...options,
      onDismiss: () => {
        close();
        options?.onDismiss?.();
      },
    },
  );
}
