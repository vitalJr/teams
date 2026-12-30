import { useCallback, useEffect, useRef, useState } from 'react';
import { confirmAction, confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  SHARE_VISITS_CONFIRM_LABEL,
  SHARE_VISITS_CONFIRM_MESSAGE,
  SHARE_VISITS_CONFIRM_TITLE,
  STOP_SHARING_LABEL,
  STOP_SHARING_MESSAGE,
  STOP_SHARING_TITLE,
  VISITS_DELETED_MESSAGE,
} from '../lib/visits';
import { PRIVACY_SAVE_FAILED_MESSAGE } from '../modules/presence/presence-privacy';
import { changeVisitSharing } from '../modules/social/visit-sharing';
import {
  shareVisits,
  stopSharingVisits,
} from '../modules/social/visits.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useShareVisits } from './useShareVisits';
import { useSnackbar } from './useSnackbar';

/**
 * Chave "Compartilhar minhas visitas" em Conta → Privacidade (FR-SOC-014,
 * design social SOC-08): desligada por padrão, pede confirmação nos dois
 * sentidos e só muda quando o servidor confirma; desabilitada enquanto grava.
 */
export function useVisitSharingSwitch() {
  const { uid } = useCurrentUser();
  const setting = useShareVisits();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);
  const [isSaving, setIsSaving] = useState(false);
  // Enquanto grava, a chave fica no valor anterior: o SDK já aplicou a
  // mudança no aparelho, e só o fim real da gravação mostra o banco.
  const [pinned, setPinned] = useState<boolean | null>(null);
  const isSavingNow = useRef(false);
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const current = setting.status === 'ready' ? setting.data : null;

  const save = useCallback(
    async (turnOn: boolean) => {
      if (isSavingNow.current) {
        return;
      }
      isSavingNow.current = true;
      setIsSaving(true);
      setPinned(!turnOn);
      const result = await changeVisitSharing({
        isConnected: isConnectedNow.current,
        save: () => (turnOn ? shareVisits(uid) : stopSharingVisits(uid)),
        onSettled: () => {
          isSavingNow.current = false;
          if (isMounted.current) {
            setIsSaving(false);
            setPinned(null);
          }
        },
      });
      if (!isMounted.current) {
        return;
      }
      if (result === 'offline') {
        showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
      } else if (result === 'failed') {
        showSnackbar({ message: PRIVACY_SAVE_FAILED_MESSAGE });
      } else if (!turnOn) {
        showSnackbar({
          message: VISITS_DELETED_MESSAGE,
          icon: 'checkmark-circle-outline',
        });
      }
    },
    [uid, showSnackbar],
  );

  const onValueChange = useCallback(
    (turnOn: boolean) => {
      if (current === null || isSavingNow.current) {
        return;
      }
      if (turnOn) {
        confirmAction({
          title: SHARE_VISITS_CONFIRM_TITLE,
          message: SHARE_VISITS_CONFIRM_MESSAGE,
          confirmLabel: SHARE_VISITS_CONFIRM_LABEL,
          onConfirm: () => save(true),
        });
      } else {
        confirmDestructive({
          title: STOP_SHARING_TITLE,
          message: STOP_SHARING_MESSAGE,
          confirmLabel: STOP_SHARING_LABEL,
          onConfirm: () => save(false),
        });
      }
    },
    [current, save],
  );

  return {
    status: setting.status,
    retry: setting.retry,
    value: pinned ?? current ?? false,
    isDisabled: current === null || isSaving,
    onValueChange,
  };
}
