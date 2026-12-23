import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../auth/middleware.js';
import type { Store } from '../domain/store.js';
import { ROLES, type User } from '../domain/types.js';
import { HttpError } from '../errors.js';

const createSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(ROLES),
});
const updateSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(ROLES),
});
const statusSchema = z.object({ status: z.enum(['activo', 'inactivo']) });
const roleSchema = z.object({ role: z.enum(ROLES) });
const resetSchema = z.object({ option: z.enum(['password_link', 'reset_mfa']) });

const ROLE_LABELS: Record<User['role'], string> = {
  SUPER_ADMIN: 'Super Admin',
  SUPPORT: 'Soporte',
  HEAD: 'Jefa de área',
  ENGINEER: 'Ingeniero',
};
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function usersRoutes(store: Store, allowedDomains: string[]) {
  const r = new Hono<AppEnv>();
  const audit = (
    c: { get: (k: 'user' | 'requestId') => never },
    action: string,
    category: string,
    target: User,
    detail: string,
  ) => {
    const actor = c.get('user') as User;
    store.appendAudit({ actorId: actor.id, actorName: actor.fullName, action, category, target: target.fullName, detail, outcome: 'ok', requestId: c.get('requestId') as string });
  };
  const activeAdmins = () => store.listUsers().filter((u) => u.role === 'SUPER_ADMIN' && u.status === 'activo');
  const find = (id: string) => {
    const u = store.getUser(id);
    if (!u) throw new HttpError(404, 'No se encontró la cuenta solicitada.', undefined, 'USUARIO_NO_ENCONTRADO');
    return u;
  };

  r.get('/', (c) => c.json({ data: store.listUsers() }));

  r.post('/', async (c) => {
    const input = createSchema.parse(await c.req.json());
    const domain = input.email.split('@')[1] ?? '';
    if (!allowedDomains.includes(domain)) throw new HttpError(422, 'El correo no pertenece a un dominio permitido.');
    if (store.getUserByEmail(input.email)) throw new HttpError(409, 'No fue posible registrar la cuenta con los datos proporcionados. Revisa el correo e inténtalo de nuevo.', 'correo duplicado', 'CORREO_DUPLICADO');
    const user: User = {
      id: crypto.randomUUID(),
      fullName: input.fullName,
      email: input.email,
      ...(input.phone ? { phone: input.phone } : {}),
      role: input.role,
      status: 'invitado',
      mfaEnabled: false,
      locked: false,
      activeSessionsCount: 0,
      invitationExpiresAt: new Date(Date.now() + WEEK_MS).toISOString(),
      lastAccessAt: null,
      createdAt: new Date().toISOString(),
    };
    store.saveUser(user);
    audit(c as never, 'Creó usuario', 'creo_usuario', user, `Alta como Invitado con rol ${ROLE_LABELS[user.role]} (${user.email}). Invitación enviada.`);
    return c.json({ data: user }, 201);
  });

  // Edición de perfil y rol.
  r.patch('/:id', async (c) => {
    const actor = c.get('user');
    const target = find(c.req.param('id'));
    const input = updateSchema.parse(await c.req.json());
    const roleChanged = input.role !== target.role;
    if (roleChanged && target.id === actor.id) throw new HttpError(409, 'No puedes cambiar tu propio rol.', undefined, 'REGLA_AUTO_ROL');
    if (roleChanged && target.role === 'SUPER_ADMIN' && target.status === 'activo' && activeAdmins().length <= 2) {
      throw new HttpError(409, 'Debe haber al menos dos Super Admin activos.', undefined, 'ULTIMO_SUPER_ADMIN');
    }
    const { phone: _drop, ...rest } = target;
    const updated: User = { ...rest, fullName: input.fullName, role: input.role, ...(input.phone ? { phone: input.phone } : {}) };
    store.saveUser(updated);
    audit(
      c as never,
      roleChanged ? 'Cambió rol' : 'Cambió configuración',
      roleChanged ? 'cambio_rol' : 'cambio_configuracion',
      updated,
      roleChanged ? `Rol actualizado de ${ROLE_LABELS[target.role]} a ${ROLE_LABELS[input.role]}.` : `Datos de perfil actualizados para ${updated.fullName}.`,
    );
    return c.json({ data: updated });
  });

  r.patch('/:id/status', async (c) => {
    const actor = c.get('user');
    const target = find(c.req.param('id'));
    const { status } = statusSchema.parse(await c.req.json());
    if (target.id === actor.id) throw new HttpError(409, 'No puedes cambiar el estado de tu propia cuenta.', undefined, 'REGLA_AUTO_DESACTIVACION');
    if (status === 'inactivo' && target.role === 'SUPER_ADMIN' && activeAdmins().length <= 2) {
      throw new HttpError(409, 'Debe haber al menos dos Super Admin activos.', undefined, 'ULTIMO_SUPER_ADMIN');
    }
    // "Eliminar" un usuario es desactivarlo: sus registros se conservan.
    const updated: User = status === 'inactivo' ? { ...target, status, activeSessionsCount: 0, locked: false } : { ...target, status };
    store.saveUser(updated);
    audit(
      c as never,
      status === 'activo' ? 'Activó' : 'Desactivó',
      status === 'activo' ? 'activo' : 'desactivo',
      updated,
      status === 'activo' ? `Cuenta reactivada con rol ${ROLE_LABELS[updated.role]}.` : 'Cuenta desactivada conservando todos sus registros históricos.',
    );
    return c.json({ data: updated });
  });

  r.patch('/:id/role', async (c) => {
    const actor = c.get('user');
    const target = find(c.req.param('id'));
    const { role } = roleSchema.parse(await c.req.json());
    if (target.id === actor.id) throw new HttpError(409, 'No puedes cambiar tu propio rol.', undefined, 'REGLA_AUTO_ROL');
    if (target.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN' && target.status === 'activo' && activeAdmins().length <= 2) {
      throw new HttpError(409, 'Debe haber al menos dos Super Admin activos.', undefined, 'ULTIMO_SUPER_ADMIN');
    }
    const updated = { ...target, role };
    store.saveUser(updated);
    audit(c as never, 'Cambió rol', 'cambio_rol', updated, `Rol actualizado de ${ROLE_LABELS[target.role]} a ${ROLE_LABELS[role]}.`);
    return c.json({ data: updated });
  });

  r.post('/:id/reset-access', async (c) => {
    const target = find(c.req.param('id'));
    const { option } = resetSchema.parse(await c.req.json());
    const updated = option === 'reset_mfa' ? { ...target, mfaEnabled: false } : target;
    store.saveUser(updated);
    audit(c as never, 'Restableció acceso', 'restablecio_acceso', updated, option === 'password_link' ? `Enlace enviado para cambiar contraseña (${updated.email}).` : `Verificación en dos pasos reiniciada (${updated.email}).`);
    return c.json({ data: updated });
  });

  r.post('/:id/resend-invitation', (c) => {
    const target = find(c.req.param('id'));
    if (target.status !== 'invitado') throw new HttpError(409, 'La invitación solo puede reenviarse a cuentas en estado Invitado.', undefined, 'ESTADO_INVALIDO');
    const updated: User = { ...target, invitationExpiresAt: new Date(Date.now() + WEEK_MS).toISOString() };
    store.saveUser(updated);
    audit(c as never, 'Restableció acceso', 'restablecio_acceso', updated, `Invitación reenviada con nueva vigencia de 7 días (${updated.email}).`);
    return c.json({ data: updated });
  });

  r.post('/:id/revoke-invitation', (c) => {
    const target = find(c.req.param('id'));
    if (target.status !== 'invitado') throw new HttpError(409, 'No se encontró una invitación pendiente para revocar.', undefined, 'ESTADO_INVALIDO');
    const updated: User = { ...target, status: 'inactivo', invitationExpiresAt: null };
    store.saveUser(updated);
    audit(c as never, 'Desactivó', 'desactivo', updated, 'Invitación revocada; la cuenta pasa a estado Inactivo sin eliminarse.');
    return c.json({ data: updated });
  });

  r.post('/:id/close-sessions', (c) => {
    const actor = c.get('user');
    const target = find(c.req.param('id'));
    if (target.id === actor.id || target.status !== 'activo') throw new HttpError(409, 'No es posible cerrar las sesiones de esta cuenta.', undefined, 'OPERACION_NO_PERMITIDA');
    const closed = target.activeSessionsCount ?? 0;
    const updated: User = { ...target, activeSessionsCount: 0 };
    store.saveUser(updated);
    audit(c as never, 'Restableció acceso', 'restablecio_acceso', updated, `Se cerraron ${closed} sesión(es) activa(s).`);
    return c.json({ data: updated });
  });

  r.post('/:id/unlock', (c) => {
    const target = find(c.req.param('id'));
    if (!target.locked) throw new HttpError(409, 'La cuenta no se encuentra bloqueada.', undefined, 'ESTADO_INVALIDO');
    const updated: User = { ...target, locked: false };
    store.saveUser(updated);
    audit(c as never, 'Restableció acceso', 'restablecio_acceso', updated, 'Cuenta desbloqueada manualmente por Super Admin.');
    return c.json({ data: updated });
  });

  return r;
}
