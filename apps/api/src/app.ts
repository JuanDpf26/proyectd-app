import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { authenticate, requireRole, type AppEnv } from './auth/middleware.js';
import type { TokenService } from './auth/tokens.js';
import type { Config } from './config.js';
import type { Store } from './domain/store.js';
import { HttpError, errorHandler } from './errors.js';
import { devAuthRoutes } from './routes/auth.js';
import { projectsRoutes } from './routes/projects.js';
import { usersRoutes } from './routes/users.js';

interface Deps {
  config: Config;
  store: Store;
  tokens: TokenService;
  allowedEmailDomains?: string[];
}

export function createApp({ config, store, tokens, allowedEmailDomains = ['ejemplo.test'] }: Deps) {
  const app = new Hono<AppEnv>();

  app.use('*', async (c, next) => {
    c.set('requestId', crypto.randomUUID());
    c.header('X-Request-Id', c.get('requestId'));
    await next();
    console.info(JSON.stringify({ requestId: c.get('requestId'), evento: 'http', metodo: c.req.method, ruta: c.req.path, estado: c.res.status }));
  });
  app.use('*', secureHeaders());
  app.use('*', cors({ origin: config.corsList, allowHeaders: ['Authorization', 'Content-Type'], maxAge: 600 }));
  app.use('*', bodyLimit({ maxSize: 100 * 1024, onError: (c) => c.json({ error: 'La solicitud es demasiado grande.', requestId: c.get('requestId') }, 413) }));

  // Único endpoint sin autenticación: no expone información interna.
  app.get('/health', (c) => c.json({ status: 'ok' }));

  // Ingreso de desarrollo: reemplaza a Cognito solo fuera de producción.
  if (tokens.issueDevToken) {
    const issue = tokens.issueDevToken;
    app.post('/api/v1/auth/dev-login', async (c) => {
      const { email } = z.object({ email: z.string().trim().toLowerCase().email() }).parse(await c.req.json());
      const user = store.getUserByEmail(email);
      if (!user || user.status !== 'activo') {
        throw new HttpError(401, 'No pudimos verificar tus datos. Intenta de nuevo.', 'dev-login rechazado');
      }
      return c.json({ token: await issue(user.id), user });
    });
  }

  if (tokens.issueDevToken) {
    app.route('/api/v1/auth', devAuthRoutes(store, config, tokens.issueDevToken));
  }

  const v1 = new Hono<AppEnv>();
  v1.use('*', authenticate(tokens, store));
  v1.get('/me', (c) => c.json({ data: c.get('user') }));
  v1.post('/auth/logout', (c) => {
    const user = c.get('user');
    store.saveUser({ ...user, activeSessionsCount: Math.max(0, (user.activeSessionsCount ?? 1) - 1) });
    store.appendAudit({ actorId: user.id, actorName: user.fullName, action: 'Cierre de sesión', category: 'acceso', target: 'Sesión', outcome: 'ok', requestId: c.get('requestId') });
    return c.json({ data: { ok: true } });
  });
  v1.route('/admin/users', new Hono<AppEnv>().use('*', requireRole(store, 'SUPER_ADMIN')).route('/', usersRoutes(store, allowedEmailDomains)));
  v1.get('/admin/audit', requireRole(store, 'SUPER_ADMIN'), (c) => c.json({ data: [...store.listAudit()].reverse() }));
  v1.route('/projects', projectsRoutes(store));
  app.route('/api/v1', v1);

  app.notFound((c) => c.json({ error: 'No encontrado.', requestId: c.get('requestId') }, 404));
  app.onError(errorHandler);
  return app;
}
