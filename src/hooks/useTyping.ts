import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  createTypingSender,
  nextHideAt,
  nextTypingSightings,
  visibleTypers,
  type TypingSender,
  type TypingSightings,
} from '../lib/typing';
import { subscribeServerTimeOffset } from '../modules/connection/connection.service';
import {
  subscribeTyping,
  typingWrites,
} from '../modules/presence/typing.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useIsAppActive } from './useIsAppActive';

/**
 * Envia o meu "digitando" (W27) enquanto o texto do campo muda. `canSend`:
 * conversa em que posso enviar (e não editando uma mensagem, P-PRS-D3 = A).
 * Para sozinho sem conexão (nada vai para a fila), no segundo plano e ao sair
 * do chat.
 */
export function useTypingSender(
  chatId: string,
  canSend: boolean,
  text: string,
): void {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const isAppActive = useIsAppActive();
  const isEnabled = canSend && isConnected && isAppActive;
  const senderRef = useRef<TypingSender | null>(null);
  const previousText = useRef(text);

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }
    const sender = createTypingSender(typingWrites(chatId, uid));
    senderRef.current = sender;
    return () => {
      senderRef.current = null;
      sender.stop();
    };
  }, [chatId, uid, isEnabled]);

  // Só mudanças do texto contam; abrir o chat com texto não é digitar.
  useEffect(() => {
    if (previousText.current === text) {
      return;
    }
    previousText.current = text;
    senderRef.current?.onTextChange(text);
  }, [text]);
}

/** Diferença entre o relógio do servidor e o do aparelho (sem listener de rede). */
function useServerTimeOffset() {
  const offset = useRef(0);
  useEffect(
    () =>
      subscribeServerTimeOffset(offsetMs => {
        offset.current = offsetMs;
      }),
    [],
  );
  return offset;
}

/**
 * Quem digita no chat agora (FR-PRS-002), sem mim, em ordem de início
 * (S-PRS-3). `canRead`: só onde a regra deixa ler e o dado é confiável
 * (conectado, conversa aberta, membro ativo). `isAllowed`: no grupo, só os
 * membros ativos. Leitura negada ou com erro: ninguém digitando.
 */
export function useChatTypers(
  chatId: string,
  canRead: boolean,
  isAllowed?: (typerUid: string) => boolean,
): string[] {
  const { uid } = useCurrentUser();
  const serverOffset = useServerTimeOffset();
  const [sightings, setSightings] = useState<TypingSightings | null>(null);
  const [expiryTick, refreshAtExpiry] = useReducer(
    (count: number) => count + 1,
    0,
  );

  useEffect(() => {
    setSightings(null);
    if (!canRead) {
      return undefined;
    }
    let latest: TypingSightings | null = null;
    return subscribeTyping(
      chatId,
      entries => {
        latest = nextTypingSightings(
          latest,
          entries,
          Date.now(),
          serverOffset.current,
        );
        setSightings(latest);
      },
      () => setSightings(null),
    );
  }, [chatId, canRead, serverOffset]);

  // Some 5 s depois da última atualização, sem precisar de novo evento.
  useEffect(() => {
    if (sightings === null) {
      return undefined;
    }
    const hideAt = nextHideAt(sightings, Date.now());
    if (hideAt === null) {
      return undefined;
    }
    const timer = setTimeout(refreshAtExpiry, hideAt - Date.now());
    return () => clearTimeout(timer);
  }, [sightings, expiryTick]);

  const typers =
    sightings === null || !canRead
      ? []
      : visibleTypers(sightings, Date.now(), uid, isAllowed);
  // Mesma lista, mesma identidade: quem usa não renderiza à toa.
  const typersKey = typers.join(',');
  return useMemo(
    () => (typersKey === '' ? [] : typersKey.split(',')),
    [typersKey],
  );
}
