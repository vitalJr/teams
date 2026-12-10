import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** `true` quando "Reduzir movimento" está ligado no aparelho (D16). */
export function useReduceMotion(): boolean {
  const [isReduced, setIsReduced] = useState(false);

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (isMounted) {
          setIsReduced(value);
        }
      })
      .catch(error => console.error(error));
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setIsReduced,
    );
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  return isReduced;
}
