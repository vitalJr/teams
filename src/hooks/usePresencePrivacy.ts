import { useCallback, useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { DEFAULT_PRIVACY_SETTINGS } from '../lib/presence';
import {
  changeShowPresence,
  PRIVACY_SAVE_FAILED_MESSAGE,
} from '../modules/presence/presence-privacy';
import { savePrivacySettings } from '../modules/presence/presence.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useMyPrivacySettings } from './usePrivacySettings';
import { useSnackbar } from './useSnackbar';

/**
 * Chave "Mostrar online e visto por último" da aba Conta (FR-PRS-004,
 * screens.md §23.2). A chave só muda quando o servidor confirma (BR-PRS-010).
 */
export function usePresencePrivacy() {
  const { uid } = useCurrentUser();
  const settings = useMyPrivacySettings();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  // Enquanto a gravação não termina de fato, a chave fica desabilitada no valor
  // anterior: o SDK já aplicou a mudança no aparelho e a mantém na fila mesmo
  // depois do limite de 10 s, então só o fim real da gravação mostra o banco.
  const [isSaving, setIsSaving] = useState(false);
  const isSavingNow = useRef(false);
  const [pinnedValue, setPinnedValue] = useState<boolean | null>(null);
  const current = settings.status === 'ready' ? settings.data : null;

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const savedValue = (current ?? DEFAULT_PRIVACY_SETTINGS).showPresence;
  const value = pinnedValue ?? savedValue;

  const onValueChange = useCallback(
    async (showPresence: boolean) => {
      if (current === null || isSavingNow.current) {
        return;
      }
      isSavingNow.current = true;
      setIsSaving(true);
      setPinnedValue(current.showPresence);
      const result = await changeShowPresence({
        isConnected: isConnectedNow.current,
        current,
        showPresence,
        save: newSettings => savePrivacySettings(uid, newSettings),
        // Confirmada: o valor novo. Negada: o SDK desfaz e volta o anterior.
        onSettled: () => {
          isSavingNow.current = false;
          if (isMounted.current) {
            setIsSaving(false);
            setPinnedValue(null);
          }
        },
      });
      if (!isMounted.current || result === 'saved') {
        return;
      }
      if (result === 'offline') {
        showSnackbar({
          message: OFFLINE_MESSAGE,
          icon: 'cloud-offline-outline',
        });
      } else {
        showSnackbar({ message: PRIVACY_SAVE_FAILED_MESSAGE });
      }
    },
    [current, uid, showSnackbar],
  );

  return {
    status: settings.status,
    value,
    isDisabled: current === null || isSaving,
    onValueChange,
    retry: settings.retry,
  };
}
