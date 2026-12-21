import { setStringAsync } from 'expo-clipboard';

/** Copia o texto para a área de transferência (FR-MSG-001). */
export function copyToClipboard(text: string): Promise<boolean> {
  return setStringAsync(text);
}
