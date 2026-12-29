import { useCallback, useState } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  DELETE_OWN_TESTIMONIAL_MESSAGE,
  deleteByOwnerMessage,
  TESTIMONIAL_APPROVED_MESSAGE,
  TESTIMONIAL_DELETE_FAILED_MESSAGE,
  TESTIMONIAL_DELETED_MESSAGE,
  testimonialSentMessage,
  type PendingTestimonial,
} from '../lib/testimonials';
import {
  approveTestimonialWithChecks,
  saveTestimonialWithChecks,
} from '../modules/social/testimonial-flows';
import { deleteTestimonial } from '../modules/social/testimonials.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

export const DELETE_TESTIMONIAL_TITLE = 'Apagar depoimento?';

const offlineSnackbar = {
  message: OFFLINE_MESSAGE,
  icon: 'cloud-offline-outline',
} as const;

/** "Aprovar" (FR-SOC-006, W36): Snackbar no sucesso e nas recusas. */
export function useApproveTestimonial() {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const approve = useCallback(
    async (pending: PendingTestimonial) => {
      setApprovingId(pending.authorUid);
      const result = await approveTestimonialWithChecks({
        isConnected,
        ownerUid: uid,
        pending,
      });
      setApprovingId(null);
      if (result.status === 'failed') {
        showSnackbar(
          result.message === OFFLINE_MESSAGE
            ? offlineSnackbar
            : { message: result.message },
        );
        return;
      }
      showSnackbar({ message: TESTIMONIAL_APPROVED_MESSAGE });
    },
    [isConnected, uid, showSnackbar],
  );

  return { approve, approvingId };
}

/**
 * "Apagar" (W37) com a confirmação destrutiva: o dono vê "O depoimento some
 * e {nome} poderá escrever outro."; o autor, o texto padrão do design social.
 * `onDeleted` roda depois de gravar (ex.: fechar o formulário).
 */
export function useDeleteTestimonial(
  ownerUid: string,
  onDeleted?: () => void,
) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();

  const remove = useCallback(
    async (authorUid: string) => {
      if (!isConnected) {
        showSnackbar(offlineSnackbar);
        return;
      }
      try {
        await deleteTestimonial({ myUid: uid, ownerUid, authorUid });
      } catch {
        showSnackbar({ message: TESTIMONIAL_DELETE_FAILED_MESSAGE });
        return;
      }
      showSnackbar({ message: TESTIMONIAL_DELETED_MESSAGE });
      onDeleted?.();
    },
    [isConnected, showSnackbar, uid, ownerUid, onDeleted],
  );

  return useCallback(
    (testimonial: { authorUid: string; authorName: string }) =>
      confirmDestructive({
        title: DELETE_TESTIMONIAL_TITLE,
        message:
          testimonial.authorUid === uid
            ? DELETE_OWN_TESTIMONIAL_MESSAGE
            : deleteByOwnerMessage(testimonial.authorName),
        confirmLabel: 'Apagar',
        onConfirm: () => {
          remove(testimonial.authorUid).catch(error => console.error(error));
        },
      }),
    [remove, uid],
  );
}

/**
 * "Enviar" / "Salvar" do formulário (FR-SOC-005, W35). Recusas ficam no
 * `InlineMessage` acima do campo (telas de formulário, design social §4) e o
 * texto fica; no sucesso, o Snackbar e `true` para a tela fechar.
 */
export function useSaveTestimonial(ownerUid: string, ownerName: string) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const save = useCallback(
    async (text: string, isEdit: boolean): Promise<boolean> => {
      setIsSaving(true);
      setErrorMessage(null);
      const result = await saveTestimonialWithChecks({
        isConnected,
        isEdit,
        authorUid: uid,
        ownerUid,
        text,
      });
      setIsSaving(false);
      if (result.status === 'failed') {
        setErrorMessage(result.message);
        return false;
      }
      showSnackbar({ message: testimonialSentMessage(ownerName) });
      return true;
    },
    [isConnected, uid, ownerUid, ownerName, showSnackbar],
  );

  return { save, isSaving, errorMessage };
}
