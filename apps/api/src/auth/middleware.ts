import type { MiddlewareHandler } from 'hono';
import type { Store } from '../domain/store.js';
import type { Role, User } from '../domain/types.js';
import { HttpError } from '../errors.js';
import type { TokenService } from './tokens.js';

export type AppEnv = { Variables: { requestId: string; user: User } };

const GENERIC_401 = 'No pudimos verificar tu sesión. Ingresa de nuevo.';

/** El rol y el estado se leen del servidor en cada petición, nunca del token. */
export function authenticate(tokens: TokenService, store: Store): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const header = c.req.header('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new HttpError(401, GENERIC_401, 'sin token');
    let sub: string;
    try {
      sub = await tokens.verify(token);
    } catch {
      throw new HttpError(401, GENERIC_401, 'token inválido');
    }
    const user = store.getUser(sub);
    if (!user || user.status !== 'activo') throw new HttpError(401, GENERIC_401, 'usuario inexistente o no activo');
    c.set('user', user);
    c.header('Cache-Control', 'no-store');
    await next();
  };
}

export function requireRole(store: Store, ...roles: Role[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get('user');
    if (!roles.includes(user.role)) {
      store.appendAudit({
        actorId: user.id,
        actorName: user.fullName,
        action: 'Acceso denegado por rol',
        target: c.req.path,
        outcome: 'denegado',
        requestId: c.get('requestId'),
      });
      throw new HttpError(403, 'No tienes permiso para esta acción.');
    }
    await next();
  };
}
