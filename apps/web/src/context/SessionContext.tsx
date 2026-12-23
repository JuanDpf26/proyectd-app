import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import {
  cancelPendingChallenge as apiCancelChallenge,
  getCurrentSessionSync,
  signOut as apiSignOut,
  startSignIn as apiStartSignIn,
  switchDemoRole as apiSwitchDemoRole,
  verifyMfaCode as apiVerifyMfaCode,
  SignInPayload,
} from '../api/auth';
import { getSimulationMode, setSimulationMode as setStoreSimulationMode } from '../api/store';
import { PendingMfaChallenge, Role, SessionData, SimulationMode } from '../types';

interface SessionContextValue {
  session: SessionData | null;
  simulationMode: SimulationMode;
  roleSwitching: boolean;
  startSignIn: (payload: SignInPayload) => Promise<PendingMfaChallenge>;
  verifyMfaCode: (challengeId: string, code: string) => Promise<SessionData>;
  cancelPendingChallenge: () => void;
  signOut: () => Promise<void>;
  switchRole: (role: Role) => Promise<SessionData>;
  setSimulationMode: (mode: SimulationMode) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionData | null>(() => getCurrentSessionSync());
  const [simulationMode, setSimModeState] = useState<SimulationMode>(() => getSimulationMode());
  const [roleSwitching, setRoleSwitching] = useState(false);

  const startSignIn = useCallback(async (payload: SignInPayload) => {
    return apiStartSignIn(payload);
  }, []);

  const verifyMfaCode = useCallback(async (challengeId: string, code: string) => {
    const nextSession = await apiVerifyMfaCode(challengeId, code);
    setSession(nextSession);
    return nextSession;
  }, []);

  const cancelPendingChallenge = useCallback(() => {
    apiCancelChallenge();
  }, []);

  const signOut = useCallback(async () => {
    await apiSignOut();
    setSession(null);
  }, []);

  const switchRole = useCallback(async (role: Role) => {
    setRoleSwitching(true);
    try {
      const nextSession = await apiSwitchDemoRole(role);
      setSession(nextSession);
      return nextSession;
    } finally {
      setRoleSwitching(false);
    }
  }, []);

  const setSimulationMode = useCallback((mode: SimulationMode) => {
    setStoreSimulationMode(mode);
    setSimModeState(mode);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      simulationMode,
      roleSwitching,
      startSignIn,
      verifyMfaCode,
      cancelPendingChallenge,
      signOut,
      switchRole,
      setSimulationMode,
    }),
    [
      session,
      simulationMode,
      roleSwitching,
      startSignIn,
      verifyMfaCode,
      cancelPendingChallenge,
      signOut,
      switchRole,
      setSimulationMode,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession debe usarse dentro de SessionProvider.');
  }
  return ctx;
}
