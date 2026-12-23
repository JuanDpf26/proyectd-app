import type { Context } from 'hono';
import type { AppEnv } from '../auth/middleware.js';
import type { Store } from '../domain/store.js';

/** Registra una acción administrativa a nombre de quien la ejecuta. */
export function recordAudit(store: Store, c: Context<AppEnv>, action: string, target: string) {
  const actor = c.get('user');
  store.appendAudit({ actorId: actor.id, actorName: actor.fullName, action, target, outcome: 'ok', requestId: c.get('requestId') });
}
