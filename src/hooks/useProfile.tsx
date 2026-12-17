import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isPermissionDenied } from '../lib/errors';
import { checkProfile } from '../modules/auth/auth.service';
import { ensurePublicProfile } from '../modules/profile/profile.service';
import { useAuthState } from './useAuth';

/**
 * Situação do perfil da conta logada (BR-SEC-004 / BR-SEC-004a):
 * `incomplete` = perfil ausente ou inválido; `error` = a leitura falhou.
 */
export type ProfileStatus = 'loading' | 'complete' | 'incomplete' | 'error';

type ProfileContextValue = {
  status: ProfileStatus;
  /** Lê o perfil de novo (tela de erro). */
  retry: () => void;
  /** O perfil acabou de ser gravado ("Complete seu cadastro"). */
  markComplete: () => void;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

type CheckedStatus = { uid: string; status: Exclude<ProfileStatus, 'loading'> };

/** Verifica o perfil a cada login. Deve ficar dentro do `AuthProvider`. */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const uid = useAuthState()?.uid;
  // Guarda o uid junto: logo após trocar de conta ainda vale "loading",
  // e nada da conta anterior aparece por um instante.
  const [checked, setChecked] = useState<CheckedStatus | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (uid === undefined) {
      // Saiu: o resultado não vale para o próximo login, nem da mesma conta.
      setChecked(null);
      return undefined;
    }
    let isActive = true;
    const check = async () => {
      try {
        const result = await checkProfile(uid);
        const status = result.status === 'valid' ? 'complete' : 'incomplete';
        if (isActive) {
          setChecked({ uid, status });
          if (result.status === 'valid') {
            createLatePublicProfile(uid, result.profile.name);
          }
        }
      } catch (error) {
        // Sem conexão é esperado; leitura negada pode ser regressão nas regras.
        if (isPermissionDenied(error)) {
          console.error(error);
        }
        if (isActive) {
          setChecked({ uid, status: 'error' });
        }
      }
    };
    // `check` trata os próprios erros; o catch só evita uma promise solta.
    check().catch(error => console.error(error));
    return () => {
      isActive = false;
    };
  }, [uid, attempt]);

  const retry = useCallback(() => {
    setChecked(null);
    setAttempt(current => current + 1);
  }, []);

  const markComplete = useCallback(() => {
    if (uid !== undefined) {
      setChecked({ uid, status: 'complete' });
    }
  }, [uid]);

  const status: ProfileStatus =
    uid !== undefined && checked?.uid === uid ? checked.status : 'loading';

  const value = useMemo(
    () => ({ status, retry, markComplete }),
    [status, retry, markComplete],
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}

/**
 * W1b: conta que nunca abriu esta versão ganha o perfil público ao entrar.
 * Sem esperar; uma falha fica para a próxima entrada (as telas usam as cópias).
 */
function createLatePublicProfile(uid: string, storedName: string) {
  ensurePublicProfile(uid, storedName).catch(error => {
    // Sem conexão é esperado; negação pode ser regressão nas regras.
    if (isPermissionDenied(error)) {
      console.error(error);
    }
  });
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (value === null) {
    throw new Error('useProfile usado fora do ProfileProvider.');
  }
  return value;
}
