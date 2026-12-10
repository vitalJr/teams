import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  subscribeAuthState,
  type AuthUser,
} from '../modules/auth/auth.service';

/** `undefined` = ainda verificando a sessão salva; `null` = deslogado. */
type AuthState = AuthUser | null | undefined;

const AuthContext = createContext<AuthState>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthState>(undefined);

  useEffect(() => subscribeAuthState(setUser), []);

  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export const useAuthState = (): AuthState => useContext(AuthContext);

/** Para telas que só existem com usuário logado (a navegação garante isso). */
export function useCurrentUser(): AuthUser {
  const user = useContext(AuthContext);
  if (!user) {
    throw new Error('useCurrentUser usado fora de uma tela autenticada.');
  }
  return user;
}
