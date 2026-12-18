import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** `true` enquanto o leitor de tela (VoiceOver / TalkBack) está ligado. */
export function useScreenReaderEnabled(): boolean {
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then(value => {
        if (isMounted) {
          setIsEnabled(value);
        }
      })
      .catch(error => console.error(error));
    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setIsEnabled,
    );
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  return isEnabled;
}
