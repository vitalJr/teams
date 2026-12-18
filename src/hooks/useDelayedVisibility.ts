import { useEffect, useState } from 'react';

/** `true` só depois de `delayMs` montado: evita piscar em esperas curtas (D15). */
export function useDelayedVisibility(delayMs: number): boolean {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return isVisible;
}
