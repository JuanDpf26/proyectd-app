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
const statusSchema = z.object({ status: z.enum(['activo', 'inactivo']) });
const roleSchema = z.object({ role: z.enum(ROLES) });

export function usersRoutes(store: Store, allowedDomains: string[]) {
  const r = new Hono<AppEnv>();
  const audit = (c: { get: (k: 'user' | 'requestId') => never }, action: string, target: string) => {
    const actor = c.get('user') as User;
    store.appendAudit({ actorId: actor.id, actorName: actor.fullName, action, target, outcome: 'ok', requestId: c.get('requestId') as string });
  };
  const activeAdmins = () => store.listUsers().filter((u) => u.role === 'SUPER_ADMIN' && u.status === 'activo');

  r.get('/', (c) => c.json({ data: store.listUsers() }));

  r.post('/', async (c) => {
    const input = createSchema.parse(await c.req.json());
    const domain = input.email.split('@')[1] ?? '';
    if (!allowedDomains.includes(domain)) throw new HttpError(422, 'El correo no pertenece a un dominio permitido.');
    if (store.getUserByEmail(input.email)) throw new HttpError(409, 'No se pudo crear el usuario con esos datos.');
    const user: User = {
      id: crypto.randomUUID(),
      fullName: input.fullName,
      email: input.email,
      ...(input.phone ? { phone: input.phone } : {}),
      role: input.role,
      status: 'invitado',
      mfaEnabled: false,
      lastAccessAt: null,
      createdAt: new Date().toISOString(),
    };
    store.saveUser(user);
    audit(c as never, 'Creó usuario (invitado)', user.email);
    return c.json({ data: user }, 201);
  });

  r.patch('/:id/status', async (c) => {
    const actor = c.get('user');
    const target = store.getUser(c.req.param('id'));
    if (!target) throw new HttpError(404, 'No encontrado.');
    const { status } = statusSchema.parse(await c.req.json());
    if (target.id === actor.id) throw new HttpError(409, 'No puedes cambiar el estado de tu propia cuenta.');
    if (status === 'inactivo' && target.role === 'SUPER_ADMIN' && activeAdmins().length <= 2) {
      throw new HttpError(409, 'Debe haber al menos dos Super Admin activos.');
    }
    // "Eliminar" un usuario es desactivarlo: sus registros se conservan.
    const updated = { ...target, status };
    store.saveUser(updated);
    audit(c as never, status === 'activo' ? 'Activó usuario' : 'Desactivó usuario', target.email);
    return c.json({ data: updated });
  });

  r.patch('/:id/role', async (c) => {
    const actor = c.get('user');
    const target = store.getUser(c.req.param('id'));
    if (!target) throw new HttpError(404, 'No encontrado.');
    const { role } = roleSchema.parse(await c.req.json());
    if (target.id === actor.id) throw new HttpError(409, 'No puedes cambiar tu propio rol.');
    if (target.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN' && target.status === 'activo' && activeAdmins().length <= 2) {
      throw new HttpError(409, 'Debe haber al menos dos Super Admin activos.');
    }
    const updated = { ...target, role };
    store.saveUser(updated);
    audit(c as never, `Cambió rol a ${role}`, target.email);
    return c.json({ data: updated });
  });

  return r;
}
