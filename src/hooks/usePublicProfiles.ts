import { useEffect, useRef, useState } from 'react';
import {
  createPublicProfilesTracker,
  type PublicPeople,
} from '../lib/public-profiles';
import { subscribePublicPerson } from '../modules/profile/profile.service';

const NOBODY: PublicPeople = new Map();

/**
 * Nome e foto do perfil público das pessoas `uids`, em tempo real
 * (BR-PRF-003). Quem ainda não chegou, não pode ser lido ou não tem perfil
 * fica de fora: a tela mostra a cópia do nome e as iniciais, sem erro nem
 * skeleton. A foto só é baixada de novo quando o perfil muda (BR-PRF-014).
 */
export function usePublicProfiles(uids: readonly string[]): PublicPeople {
  const [people, setPeople] = useState(NOBODY);
  const trackerRef = useRef<ReturnType<
    typeof createPublicProfilesTracker
  > | null>(null);
  // A lista muda de identidade a cada atualização; a chave só com os uids.
  const uidsKey = [...uids].sort().join(',');

  useEffect(() => {
    const tracker = createPublicProfilesTracker(
      subscribePublicPerson,
      setPeople,
    );
    trackerRef.current = tracker;
    return () => {
      trackerRef.current = null;
      tracker.stop();
    };
  }, []);

  useEffect(() => {
    trackerRef.current?.track(uidsKey === '' ? [] : uidsKey.split(','));
  }, [uidsKey]);

  return people;
}
