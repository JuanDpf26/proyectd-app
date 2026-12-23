import { ApiError, PendingMfaChallenge, ROLE_LABELS, ROLE_SURFACE, Role, SessionData } from '../types';
import {
  DEMO_USERS,
  ROLE_TO_DEMO_USER_ID,
  appendAuditEntry,
  generateMemoryToken,
  generateSupportCode,
  getMemorySession,
  getPendingChallenge,
  setMemorySession,
  setPendingChallenge,
  waitLatency,
} from './store';

/**
 * Credenciales exclusivas de demostración en memoria.
 * No corresponden a secretos ni servicios reales.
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

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***@ejemplo.test';
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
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

/**
 * Paso 1: verifica correo y contraseña.
 * Nunca revela si el correo existe, está inactivo o pendiente de invitación.
 */
export async function startSignIn(payload: SignInPayload): Promise<PendingMfaChallenge> {
  await waitLatency(300);

  const normalizedEmail = payload.email.trim().toLowerCase();
  const user = DEMO_USERS.find((candidate) => candidate.email.toLowerCase() === normalizedEmail);
  const passwordMatches = payload.password === DEMO_PASSWORD;

  if (!user || user.status !== 'activo' || !passwordMatches) {
    const supportCode = generateSupportCode();
    if (user) {
      appendAuditEntry({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: 'Intento de acceso rechazado (paso 1)',
        target: 'Inicio de sesión',
        outcome: 'denegado',
        supportCode,
      });
    }
    throw new ApiError(
      'No pudimos verificar tus credenciales. Revisa los datos e inténtalo de nuevo.',
      supportCode,
      'CREDENCIALES_INVALIDAS',
    );
  }

  const challenge: PendingMfaChallenge = {
    challengeId: generateMemoryToken('mfa'),
    userId: user.id,
    maskedEmail: maskEmail(user.email),
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  };

  setPendingChallenge(challenge);
  return challenge;
}

/**
 * Paso 2: verifica código de 6 dígitos (2FA demo: 123456) y emite token en memoria.
 */
export async function verifyMfaCode(challengeId: string, code: string): Promise<SessionData> {
  await waitLatency(260);

  const challenge = getPendingChallenge();
  if (!challenge || challenge.challengeId !== challengeId) {
    throw new ApiError(
      'Tu solicitud de verificación venció. Vuelve a ingresar tus credenciales.',
      generateSupportCode(),
      'VERIFICACION_EXPIRADA',
    );
  }

  const user = DEMO_USERS.find((u) => u.id === challenge.userId && u.status === 'activo');
  if (!user || code.trim() !== DEMO_MFA_CODE) {
    const supportCode = generateSupportCode();
    if (user) {
      appendAuditEntry({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: 'Código de verificación incorrecto',
        target: 'Inicio de sesión',
        outcome: 'denegado',
        supportCode,
      });
    }
    throw new ApiError(
      'El código ingresado no es válido. Verifica los 6 dígitos e inténtalo de nuevo.',
      supportCode,
      'CODIGO_INVALIDO',
    );
  }

  setPendingChallenge(null);

  const now = new Date();
  const session: SessionData = {
    token: generateMemoryToken('ses'),
    user: { ...user, lastAccessAt: now.toISOString() },
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
  };

  setMemorySession(session);
  appendAuditEntry({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'Inicio de sesión con verificación en dos pasos',
    target: ROLE_SURFACE[user.role] === 'admin' ? 'BackOffice (/admin)' : 'PWA (/app)',
    outcome: 'permitido',
  });

  return session;
}

export function cancelPendingChallenge(): void {
  setPendingChallenge(null);
}

/**
 * Recuperación de acceso: mensaje idéntico sin revelar si el correo existe.
 */
export async function requestAccessRecovery(email: string): Promise<RecoveryResponse> {
  await waitLatency(280);

  const supportCode = generateSupportCode();
  const normalized = email.trim().toLowerCase();
  const matched = DEMO_USERS.find((u) => u.email.toLowerCase() === normalized);

  if (matched) {
    appendAuditEntry({
      actorId: matched.id,
      actorName: matched.fullName,
      actorRole: matched.role,
      action: 'Solicitud de recuperación de acceso',
      target: 'Inicio de sesión',
      outcome: 'permitido',
      supportCode,
    });
  }

  return {
    message:
      'Si el correo corresponde a una cuenta activa, recibirás instrucciones para restablecer tu acceso.',
    supportCode,
  };
}

export async function switchDemoRole(role: Role): Promise<SessionData> {
  await new Promise((resolve) => setTimeout(resolve, 160));

  const userId = ROLE_TO_DEMO_USER_ID[role];
  const targetUser = DEMO_USERS.find((u) => u.id === userId);
  if (!targetUser) {
    throw new ApiError(
      'No fue posible cambiar el rol de demostración en este momento.',
      generateSupportCode(),
      'ROL_NO_DISPONIBLE',
    );
  }

  const now = new Date();
  const session: SessionData = {
    token: generateMemoryToken('ses'),
    user: { ...targetUser, lastAccessAt: now.toISOString() },
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
  };

  setMemorySession(session);
  appendAuditEntry({
    actorId: targetUser.id,
    actorName: targetUser.fullName,
    actorRole: targetUser.role,
    action: `Cambio de rol en modo demostración (${ROLE_LABELS[role]})`,
    target: ROLE_SURFACE[role] === 'admin' ? 'BackOffice (/admin)' : 'PWA (/app)',
    outcome: 'permitido',
  });

  return session;
}

export async function signOut(): Promise<void> {
  const current = getMemorySession();
  await new Promise((resolve) => setTimeout(resolve, 140));

  if (current) {
    appendAuditEntry({
      actorId: current.user.id,
      actorName: current.user.fullName,
      actorRole: current.user.role,
      action: 'Cierre de sesión',
      target: ROLE_SURFACE[current.user.role] === 'admin' ? 'BackOffice (/admin)' : 'PWA (/app)',
      outcome: 'permitido',
    });
  }

  setPendingChallenge(null);
  setMemorySession(null);
}
