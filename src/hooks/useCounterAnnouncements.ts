import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Anuncia o contador ao aparecer (900) e ao chegar ao limite (1000). */
export function useCounterAnnouncements(
  label: string | null,
  isAtLimit: boolean,
) {
  const previous = useRef({ isVisible: false, isAtLimit: false });

  useEffect(() => {
    const isVisible = label !== null;
    const crossedIn = isVisible && !previous.current.isVisible;
    const reachedLimit = isAtLimit && !previous.current.isAtLimit;
    if (label !== null && (crossedIn || reachedLimit)) {
      AccessibilityInfo.announceForAccessibility(`${label} caracteres`);
    }
    previous.current = { isVisible, isAtLimit };
  }, [label, isAtLimit]);
}
