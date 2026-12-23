import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../auth/middleware.js';
import type { Config } from '../config.js';
import type { Store } from '../domain/store.js';
import type { User } from '../domain/types.js';
import { HttpError } from '../errors.js';

const MAX_ATTEMPTS = 5;
const CHALLENGE_MS = 5 * 60 * 1000;
const SESSION_MS = 30 * 60 * 1000;
const BAD_CREDENTIALS = 'No pudimos verificar tus credenciales. Revisa los datos e inténtalo de nuevo.';

const digest = (v: string) => createHash('sha256').update(v).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const mask = (email: string) => {
  const [local = '', domain = ''] = email.split('@');
  return `${local.slice(0, 2)}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
};

interface Challenge { userId: string; expiresAt: number; attempts: number }

/**
 * Ingreso de DESARROLLO en dos pasos (correo + contraseña → código de 6 dígitos).
 * Solo se registra fuera de producción; en producción lo reemplaza Cognito con TOTP.
 * Las credenciales son ficticias y vienen de la configuración.
 */
export function devAuthRoutes(store: Store, config: Config, issue: (userId: string) => Promise<string>) {
  const r = new Hono<AppEnv>();
  const challenges = new Map<string, Challenge>();
  const audit = (user: User, action: string, target: string, outcome: 'ok' | 'denegado', requestId: string, category = 'acceso') =>
    store.appendAudit({ actorId: user.id, actorName: user.fullName, action, category, target, outcome, requestId });

  r.post('/login', async (c) => {
    const { email, password } = z.object({ email: z.string().trim().toLowerCase().email().max(160), password: z.string().min(1).max(200) }).parse(await c.req.json());
    const user = store.getUserByEmail(email);
    const passwordOk = same(password, config.DEV_PASSWORD);
    if (!user || user.status !== 'activo' || user.locked || !passwordOk) {
      if (user && user.status === 'activo') audit(user, 'Intento de ingreso rechazado', 'Inicio de sesión', 'denegado', c.get('requestId'));
      throw new HttpError(401, BAD_CREDENTIALS, 'login rechazado', 'CREDENCIALES_INVALIDAS');
    }
    const challengeId = `mfa_${randomUUID()}`;
    const expiresAt = Date.now() + CHALLENGE_MS;
    challenges.set(challengeId, { userId: user.id, expiresAt, attempts: 0 });
    return c.json({ data: { challengeId, userId: user.id, maskedEmail: mask(user.email), expiresAt: new Date(expiresAt).toISOString() } });
  });

  r.post('/mfa', async (c) => {
    const { challengeId, code } = z.object({ challengeId: z.string().max(80), code: z.string().trim().max(10) }).parse(await c.req.json());
    const ch = challenges.get(challengeId);
    const expired = new HttpError(401, 'Tu solicitud de verificación venció. Vuelve a ingresar tus credenciales.', 'desafío vencido', 'VERIFICACION_EXPIRADA');
    if (!ch || ch.expiresAt < Date.now()) {
      challenges.delete(challengeId);
      throw expired;
    }
    const user = store.getUser(ch.userId);
    if (!user || user.status !== 'activo' || user.locked) {
      challenges.delete(challengeId);
      throw expired;
    }
    if (!same(code, config.DEV_MFA_CODE)) {
      ch.attempts += 1;
      audit(user, 'Código de verificación incorrecto', 'Inicio de sesión', 'denegado', c.get('requestId'));
      if (ch.attempts >= MAX_ATTEMPTS) {
        challenges.delete(challengeId);
        store.saveUser({ ...user, locked: true });
        audit(user, 'Cuenta bloqueada por intentos fallidos', 'Inicio de sesión', 'denegado', c.get('requestId'));
      }
      throw new HttpError(401, 'El código ingresado no es válido. Verifica los 6 dígitos e inténtalo de nuevo.', 'código inválido', 'CODIGO_INVALIDO');
    }
    challenges.delete(challengeId);
    const now = Date.now();
    const updated: User = { ...user, lastAccessAt: new Date(now).toISOString(), activeSessionsCount: (user.activeSessionsCount ?? 0) + 1 };
    store.saveUser(updated);
    audit(updated, 'Inicio de sesión con verificación en dos pasos', updated.role === 'SUPER_ADMIN' || updated.role === 'SUPPORT' ? 'BackOffice (/admin)' : 'PWA (/app)', 'ok', c.get('requestId'));
    return c.json({ data: { token: await issue(user.id), user: updated, issuedAt: new Date(now).toISOString(), expiresAt: new Date(now + SESSION_MS).toISOString() } });
  });

  r.post('/recovery', async (c) => {
    const { email } = z.object({ email: z.string().trim().toLowerCase().email().max(160) }).parse(await c.req.json());
    const user = store.getUserByEmail(email);
    if (user && user.status === 'activo') audit(user, 'Solicitud de recuperación de acceso', 'Inicio de sesión', 'ok', c.get('requestId'));
    // Misma respuesta exista o no la cuenta.
    return c.json({ data: { message: 'Si el correo corresponde a una cuenta activa, recibirás instrucciones para restablecer tu acceso.' } });
  });

  return r;
}
