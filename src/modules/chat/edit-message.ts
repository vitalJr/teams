import { ref, serverTimestamp, update } from 'firebase/database';
import { db } from '../../config/firebase';
import { isPermissionDenied } from '../../lib/errors';
import type { MessageMentions } from '../../lib/mentions';
import { buildEditMessageUpdate } from '../../lib/message-edit';
import { TimeoutError, withTimeout } from '../../lib/timeout';

/**
 * `timeout`: a conexão caiu depois da checagem; o balão já mostra o texto novo
 * (cache do SDK) e a gravação vai quando a conexão voltar (L-MSG-1). Se ela
 * for recusada depois, o SDK volta ao original e `onLateFailure` avisa (Q-DM-9 = A).
 */
export type SaveEditResult = 'offline' | 'saved' | 'failed' | 'timeout';

/** Espera máxima pela confirmação do servidor (§27). */
export const EDIT_MESSAGE_TIMEOUT_MS = 10000;

export type MessageEditInput = {
  uid: string;
  chatId: string;
  messageId: string;
  /** Texto já sem espaços nas pontas (1 a 1000). */
  text: string;
  /** A mensagem é a última do meu resumo: as prévias também mudam. */
  isLast: boolean;
  /** Os outros participantes ativos (1:1: o outro; grupo: membros sem `leftAt`). */
  recipients: readonly string[];
  /** Só grupo: o mapa recalculado pelo texto final, ou `null` sem menções (BR-MEN-008). */
  mentions?: MessageMentions | null;
};

/**
 * W14 num único `update`. Se é a última e a regra nega (outra mensagem chegou
 * antes ao resumo de alguém), grava de novo uma vez só a mensagem e a minha
 * prévia: os outros ficam com a prévia que já têm, nunca com texto falso.
 */
export async function writeMessageEdit({
  uid,
  chatId,
  messageId,
  text,
  isLast,
  recipients,
  mentions,
}: MessageEditInput): Promise<void> {
  const write = (summaryUids: readonly string[]) =>
    update(
      ref(db),
      buildEditMessageUpdate({
        chatId,
        messageId,
        text,
        summaryUids,
        serverTimestamp: serverTimestamp(),
        mentions,
      }),
    );
  if (!isLast) {
    return write([]);
  }
  try {
    await write([uid, ...recipients]);
  } catch (error) {
    if (!isPermissionDenied(error) || recipients.length === 0) {
      throw error;
    }
    await write([uid]);
  }
}

/**
 * Salvar a edição (S-MSG-3): sem conexão no toque, nada é gravado. Com
 * conexão, o resultado chega em até 10 s; uma recusa depois disso chama
 * `onLateFailure`.
 */
export async function saveEditIfConnected({
  isConnected,
  save,
  onLateFailure,
}: {
  isConnected: boolean;
  save: () => Promise<void>;
  onLateFailure: () => void;
}): Promise<SaveEditResult> {
  if (!isConnected) {
    return 'offline';
  }
  const saving = save();
  try {
    await withTimeout(saving, EDIT_MESSAGE_TIMEOUT_MS);
    return 'saved';
  } catch (error) {
    if (error instanceof TimeoutError) {
      saving.catch(onLateFailure);
      return 'timeout';
    }
    return 'failed';
  }
}
