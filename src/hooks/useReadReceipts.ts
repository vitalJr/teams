import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  combineReaders,
  isReadByAll,
  type ReaderMember,
  type ReaderResult,
} from '../lib/read-receipts';
import { subscribeChatRead } from '../modules/chat/chat.service';
import { useIsAppActive } from './useIsAppActive';
import { useMyPrivacySettings } from './usePrivacySettings';

const NOT_READ = () => false;

/**
 * Lida no app (A24, FR-PRS-003): um listener de `chatReads/c/{u}` por leitor
 * (1:1: o outro; grupo: cada outro membro ativo). Devolve se a minha mensagem
 * de `createdAt` foi lida por todos que contam. Sem listeners (só ✓) quando:
 * as minhas confirmações estão desligadas ou ainda carregam (recíproco,
 * BR-PRS-005), o chat é somente leitura (`isEnabled` falso, BR-PRS-011) ou o
 * app está em segundo plano. Ao voltar ao primeiro plano ou reabrir o chat,
 * os listeners reabrem e uma confirmação religada volta (S-PRS-9).
 * `readers`: `undefined` enquanto os membros carregam. `reopenKey`: muda
 * quando a preferência do outro muda (1:1, "Lida no app"); os listeners
 * negados reabrem sem precisar reabrir o chat.
 */
export function useReadReceipts(
  chatId: string,
  readers: readonly ReaderMember[] | undefined,
  isEnabled: boolean,
  reopenKey?: number | null,
): (createdAt: number) => boolean {
  const privacy = useMyPrivacySettings();
  const isAppActive = useIsAppActive();
  const isMineOn =
    privacy.status === 'ready' && privacy.data.showReadReceipts !== false;
  const isListening = isEnabled && isMineOn && isAppActive;
  // Os listeners mudam só quando muda quem lê (a entrada conta só no cálculo).
  const readerUidsKey = readers?.map(reader => reader.uid).join(',');
  const [results, setResults] = useState<ReadonlyMap<string, ReaderResult>>(
    () => new Map(),
  );

  useEffect(() => {
    setResults(new Map());
    if (!isListening || readerUidsKey === undefined || readerUidsKey === '') {
      return undefined;
    }
    const readerUids = readerUidsKey.split(',');
    const setResult = (readerUid: string, result: ReaderResult) =>
      setResults(current => new Map(current).set(readerUid, result));
    const unsubscribes = readerUids.map(readerUid =>
      subscribeChatRead(
        chatId,
        readerUid,
        lastReadAt => setResult(readerUid, { status: 'ready', lastReadAt }),
        // Negado (ou erro): só ✓, sem nada na tela (§31.2).
        () => setResult(readerUid, { status: 'denied' }),
      ),
    );
    return () => unsubscribes.forEach(unsubscribe => unsubscribe());
  }, [chatId, isListening, readerUidsKey, reopenKey]);

  const combined = useMemo(
    () =>
      isListening && readers !== undefined
        ? combineReaders(readers, results)
        : null,
    [isListening, readers, results],
  );
  const isRead = useCallback(
    (createdAt: number) => isReadByAll(createdAt, combined),
    [combined],
  );
  return combined === null ? NOT_READ : isRead;
}
