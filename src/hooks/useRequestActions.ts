import { useCallback, useEffect, useRef, useState } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { toUserMessage } from '../lib/errors';
import type {
  ContactRequest,
  SentRequest,
} from '../modules/contacts/contacts.schema';
import {
  acceptContactRequest,
  cancelSentRequest,
  declineContactRequest,
  sentRequestDisplayName,
} from '../modules/contacts/contacts.service';
import { useOpenChat } from './useOpenChat';
import { useSnackbar } from './useSnackbar';

export type RequestAction = 'accept' | 'decline' | 'cancel';

/**
 * Aceitar e recusar pedidos recebidos e cancelar enviados (screens.md §6). Cada pedido tem o próprio
 * estado: enquanto um está ocupado, os outros continuam livres.
 */
export function useRequestActions() {
  const showSnackbar = useSnackbar();
  const openChat = useOpenChat();
  const [pending, setPending] = useState<Record<string, RequestAction>>({});
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const track = useCallback(
    async (id: string, action: RequestAction, work: () => Promise<void>) => {
      setPending(current => ({ ...current, [id]: action }));
      try {
        await work();
      } catch (error) {
        showSnackbar({ message: toUserMessage(error) });
      } finally {
        if (isMounted.current) {
          setPending(({ [id]: _done, ...rest }) => rest);
        }
      }
    },
    [showSnackbar],
  );

  const accept = useCallback(
    (request: ContactRequest) => {
      track(request.id, 'accept', async () => {
        await acceptContactRequest(request);
        showSnackbar({
          message: `Agora você e ${request.name} são contatos.`,
          action: { label: 'Conversar', onPress: () => openChat(request) },
        });
      }).catch(error => console.error(error));
    },
    [track, showSnackbar, openChat],
  );

  const decline = useCallback(
    (request: ContactRequest) =>
      confirmDestructive({
        title: `Recusar pedido de ${request.name}?`,
        confirmLabel: 'Recusar',
        onConfirm: () => {
          track(request.id, 'decline', async () => {
            await declineContactRequest(request.id);
            showSnackbar({ message: 'Pedido recusado.' });
          }).catch(error => console.error(error));
        },
      }),
    [track, showSnackbar],
  );

  const cancel = useCallback(
    (request: SentRequest) =>
      confirmDestructive({
        title: `Cancelar pedido para ${sentRequestDisplayName(request)}?`,
        cancelLabel: 'Voltar',
        confirmLabel: 'Cancelar pedido',
        onConfirm: () => {
          track(request.id, 'cancel', async () => {
            await cancelSentRequest(request.id);
            showSnackbar({ message: 'Pedido cancelado.' });
          }).catch(error => console.error(error));
        },
      }),
    [track, showSnackbar],
  );

  const pendingAction = useCallback(
    (id: string): RequestAction | undefined => pending[id],
    [pending],
  );

  return { accept, decline, cancel, pendingAction };
}
