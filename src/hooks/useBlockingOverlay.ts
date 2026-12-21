import { useEffect } from 'react';
import { openBlockingOverlay } from '../lib/blocking-overlays';

/** Enquanto `isOpen`, nenhum aviso dentro do app aparece (BR-PSH-007). */
export function useBlockingOverlay(isOpen: boolean): void {
  useEffect(() => (isOpen ? openBlockingOverlay() : undefined), [isOpen]);
}
