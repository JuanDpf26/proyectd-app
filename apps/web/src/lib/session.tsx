import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setToken, setUnauthorizedHandler } from './api';
import type { User } from './roles';

interface SessionValue {
  user: User | null;
  expired: boolean;
  signIn: (email: string) => Promise<void>;
  signOut: () => void;
}

const Ctx = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [expired, setExpired] = useState(false);

  const signOut = useCallback(() => { setToken(null); setUser(null); }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { signOut(); setExpired(true); });
  }, [signOut]);

  const signIn = useCallback(async (email: string) => {
    const r = await api<{ token: string; user: User }>('/auth/dev-login', { method: 'POST', body: { email } });
    setToken(r.token);
    setUser(r.user);
    setExpired(false);
  }, []);

  const value = useMemo(() => ({ user, expired, signIn, signOut }), [user, expired, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession fuera del proveedor');
  return v;
}
