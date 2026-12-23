import { ApiError, PendingMfaChallenge, Role, SessionData } from '../types';
import { ApiUser, http, toUserAccount } from './http';
import {
  generateSupportCode,
  getMemorySession,
  setMemorySession,
  setPendingChallenge,
} from './store';

/**
 * Credenciales ficticias que solo se muestran como ayuda en desarrollo.
 * La verificación real la hace la API (en producción, Cognito con TOTP).
 */
const DEMO_PASSWORD = 'Demo-1234';
const DEMO_MFA_CODE = '123456';

export interface SignInPayload {
  email: string;
  password: string;
}

export interface RecoveryResponse {
  message: string;
  supportCode: string;
}

export function getCurrentSessionSync(): SessionData | null {
  return getMemorySession();
}

export function getDemoHints(): { email: string; password: string; mfaCode: string; accounts: { name: string; email: string; roleLabel: string }[] } {
  return {
    email: 'carla.ruiz@ejemplo.test',
    password: DEMO_PASSWORD,
    mfaCode: DEMO_MFA_CODE,
    accounts: [
      { name: 'Carla Ruiz', email: 'carla.ruiz@ejemplo.test', roleLabel: 'Super Admin (/admin)' },
      { name: 'Mateo Gil', email: 'mateo.gil@ejemplo.test', roleLabel: 'Soporte (/admin)' },
      { name: 'Helena Rojas', email: 'helena.rojas@ejemplo.test', roleLabel: 'Jefa (/app)' },
      { name: 'Esteban Mora', email: 'esteban.mora@ejemplo.test', roleLabel: 'Ingeniero (/app)' },
    ],
  };
}

interface ApiSession {
  token: string;
  user: ApiUser;
  issuedAt: string;
  expiresAt: string;
}

const DEMO_EMAIL_BY_ROLE: Record<Role, string> = {
  SUPER_ADMIN: 'carla.ruiz@ejemplo.test',
  SUPPORT: 'mateo.gil@ejemplo.test',
  HEAD: 'helena.rojas@ejemplo.test',
  ENGINEER: 'esteban.mora@ejemplo.test',
};

/**
 * Paso 1: la API verifica correo y contraseña.
 * Nunca revela si el correo existe, está inactivo o pendiente de invitación.
 */
export async function startSignIn(payload: SignInPayload): Promise<PendingMfaChallenge> {
  const challenge = await http<PendingMfaChallenge>('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: payload.email.trim(), password: payload.password },
  });
  setPendingChallenge(challenge);
  return challenge;
}

/**
 * Paso 2: la API verifica el código de 6 dígitos y entrega el token (solo en memoria).
 */
export async function verifyMfaCode(challengeId: string, code: string): Promise<SessionData> {
  const result = await http<ApiSession>('/auth/mfa', {
    method: 'POST',
    auth: false,
    body: { challengeId, code: code.trim() },
  });
  setPendingChallenge(null);
  const session: SessionData = { ...result, user: toUserAccount(result.user) };
  setMemorySession(session);
  return session;
}

export function cancelPendingChallenge(): void {
  setPendingChallenge(null);
}

/**
 * Recuperación de acceso: mensaje idéntico sin revelar si el correo existe.
 */
export async function requestAccessRecovery(email: string): Promise<RecoveryResponse> {
  const result = await http<{ message: string }>('/auth/recovery', {
    method: 'POST',
    auth: false,
    body: { email: email.trim() },
  });
  return { message: result.message, supportCode: generateSupportCode() };
}

/** Solo desarrollo: ingresa directo con la cuenta ficticia del rol elegido. */
export async function switchDemoRole(role: Role): Promise<SessionData> {
  const result = await http<{ token: string; user: ApiUser }>('/auth/dev-login', {
    method: 'POST',
    auth: false,
    body: { email: DEMO_EMAIL_BY_ROLE[role] },
  }).catch(() => null);
  if (!result) {
    throw new ApiError(
      'No fue posible cambiar el rol de demostración en este momento.',
      generateSupportCode(),
      'ROL_NO_DISPONIBLE',
    );
  }
  const now = new Date();
  const session: SessionData = {
    token: result.token,
    user: toUserAccount(result.user),
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 30 * 60 * 1000).toISOString(),
  };
  setMemorySession(session);
  return session;
}

export async function signOut(): Promise<void> {
  if (getMemorySession()) {
    await http('/auth/logout', { method: 'POST' }).catch(() => undefined);
  }
  setPendingChallenge(null);
  setMemorySession(null);
}
