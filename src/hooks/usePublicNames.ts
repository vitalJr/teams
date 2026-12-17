import { useEffect, useRef, useState } from 'react';
import {
  createPublicNamesTracker,
  type PublicNames,
} from '../lib/public-names';
import { subscribePublicName } from '../modules/profile/profile.service';

const NO_NAMES: PublicNames = new Map();

/**
 * Nomes do perfil público das pessoas `uids`, em tempo real (BR-PRF-003). Quem
 * ainda não chegou, não pode ser lido ou não tem perfil fica de fora: a tela
 * mostra a cópia, sem erro nem skeleton.
 */
export function usePublicNames(uids: readonly string[]): PublicNames {
  const [names, setNames] = useState(NO_NAMES);
  const trackerRef = useRef<ReturnType<
    typeof createPublicNamesTracker
  > | null>(null);
  // A lista muda de identidade a cada atualização; a chave só com os uids.
  const uidsKey = [...uids].sort().join(',');

  useEffect(() => {
    const tracker = createPublicNamesTracker(subscribePublicName, setNames);
    trackerRef.current = tracker;
    return () => {
      trackerRef.current = null;
      tracker.stop();
    };
  }, []);

  useEffect(() => {
    trackerRef.current?.track(uidsKey === '' ? [] : uidsKey.split(','));
  }, [uidsKey]);

  return names;
}
