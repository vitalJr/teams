import { onValue, ref, serverTimestamp, set } from 'firebase/database';
import { db } from '../../config/firebase';
import {
  RICH_PROFILE_SAVE_TIMEOUT_MS,
  richProfileFields,
  type RichProfile,
  type RichProfileDraft,
} from '../../lib/rich-profile';
import type { Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { parseSocialProfile } from './social-profile.schema';

const socialProfilePath = (uid: string) => `socialProfiles/${uid}`;

/**
 * A31: perfil rico de `uid`, ao vivo, com a tela aberta. As regras cancelam o
 * listener com `permission_denied` quando o acesso acaba (remoção, bloqueio
 * ou exclusão, FR-SOC-002).
 */
export function subscribeSocialProfile(
  uid: string,
  onData: (profile: RichProfile | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, socialProfilePath(uid)),
    snapshot => onData(parseSocialProfile(snapshot.val())),
    onError,
  );
}

/**
 * W32: grava o nó inteiro (`set`), sem os campos vazios. Quem chama confere a
 * conexão antes (BR-SOC-002); passar de 15 s rejeita com `TimeoutError`.
 */
export function saveMyRichProfile(
  uid: string,
  draft: RichProfileDraft,
): Promise<void> {
  return withTimeout(
    set(ref(db, socialProfilePath(uid)), {
      ...richProfileFields(draft),
      updatedAt: serverTimestamp(),
    }),
    RICH_PROFILE_SAVE_TIMEOUT_MS,
  );
}
