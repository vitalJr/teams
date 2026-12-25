import { createGroupDirectory } from '../../lib/group-directory';
import { getCurrentUid, subscribeAuthState } from '../auth/auth.service';
import { readGroupMembers, readGroupMessage } from './group.service';

/**
 * Entradas de membros e mensagens de grupo lidas por id nesta sessão (aba
 * Conversas, chat de quem saiu, avisos). Uma leitura por grupo e por id.
 */
const directory = createGroupDirectory({
  readMembers: readGroupMembers,
  readMessage: readGroupMessage,
});

let isWatchingSession = false;
let sessionUid: string | null = null;

/** Ao sair (ou trocar de conta), o cache é de quem estava logado: esquece. */
function clearWhenSessionChanges() {
  if (isWatchingSession) {
    return;
  }
  isWatchingSession = true;
  // A sessão de agora: o primeiro aviso do Auth (o mesmo usuário) não apaga nada.
  sessionUid = getCurrentUid();
  subscribeAuthState(user => {
    const currentUid = user?.uid ?? null;
    if (currentUid !== sessionUid) {
      sessionUid = currentUid;
      directory.clear();
    }
  });
}

export function requestGroupMembers(
  groupId: string,
  memberUids: readonly string[],
): void {
  clearWhenSessionChanges();
  directory.requestMembers(groupId, memberUids);
}

export function requestGroupMessage(groupId: string, messageId: string): void {
  clearWhenSessionChanges();
  directory.requestMessage(groupId, messageId);
}

export const subscribeGroupDirectory = directory.subscribe;
export const getGroupDirectorySnapshot = directory.getSnapshot;
