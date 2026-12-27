import { useCallback, useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { DEFAULT_PRIVACY_SETTINGS } from '../lib/presence';
import {
  changePrivacySetting,
  PRIVACY_SAVE_FAILED_MESSAGE,
  type PrivacySwitches,
} from '../modules/presence/presence-privacy';
import { savePrivacySettings } from '../modules/presence/presence.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useMyPrivacySettings } from './usePrivacySettings';
import { useSnackbar } from './useSnackbar';

type SwitchKey = keyof PrivacySwitches;

/**
 * Chaves da Privacidade na aba Conta, "Online e visto por último" e
 * "Confirmações de leitura" (FR-PRS-004, screens.md §23.2 e §31.3). Uma chave
 * só muda quando o servidor confirma (BR-PRS-010). As duas ficam desabilitadas
 * enquanto uma grava: o W28 grava o nó inteiro, e a outra sairia com o valor
 * antigo.
 */
export function usePrivacySwitches() {
  const { uid } = useCurrentUser();
  const settings = useMyPrivacySettings();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  // Enquanto a gravação não termina de fato, as chaves ficam desabilitadas no
  // valor anterior: o SDK já aplicou a mudança no aparelho e a mantém na fila
  // mesmo depois do limite de 10 s, então só o fim real da gravação mostra o banco.
  const [isSaving, setIsSaving] = useState(false);
  const isSavingNow = useRef(false);
  const [pinned, setPinned] = useState<PrivacySwitches | null>(null);
  const current = settings.status === 'ready' ? settings.data : null;

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const shown = pinned ?? current ?? DEFAULT_PRIVACY_SETTINGS;

  const change = useCallback(
    async (key: SwitchKey, value: boolean) => {
      if (current === null || isSavingNow.current) {
        return;
      }
      isSavingNow.current = true;
      setIsSaving(true);
      setPinned({
        showPresence: current.showPresence,
        showReadReceipts: current.showReadReceipts,
      });
      const result = await changePrivacySetting({
        isConnected: isConnectedNow.current,
        current,
        change: { [key]: value },
        save: newSettings => savePrivacySettings(uid, newSettings),
        // Confirmada: o valor novo. Negada: o SDK desfaz e volta o anterior.
        onSettled: () => {
          isSavingNow.current = false;
          if (isMounted.current) {
            setIsSaving(false);
            setPinned(null);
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

  const isDisabled = current === null || isSaving;
  const switchFor = (key: SwitchKey) => ({
    value: shown[key],
    isDisabled,
    onValueChange: (value: boolean) => change(key, value),
  });

  return {
    status: settings.status,
    retry: settings.retry,
    presence: switchFor('showPresence'),
    readReceipts: switchFor('showReadReceipts'),
  };
}
