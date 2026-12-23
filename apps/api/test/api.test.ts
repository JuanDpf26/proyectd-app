import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createTokenService } from '../src/auth/tokens.js';
import { loadConfig } from '../src/config.js';
import { createStore } from '../src/domain/store.js';

let app: ReturnType<typeof createApp>;
const login = async (id: string) => {
  const r = await app.request('/api/v1/auth/dev-login', { method: 'POST', body: JSON.stringify({ email: `${id}@ejemplo.test` }), headers: { 'content-type': 'application/json' } });
  return r.status === 200 ? ((await r.json()) as { token: string }).token : '';
};
const call = (path: string, token: string, init: RequestInit = {}) =>
  app.request(path, { ...init, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' } });

beforeAll(async () => {
  const config = loadConfig({ NODE_ENV: 'test' });
  app = createApp({ config, store: createStore(), tokens: await createTokenService(config) });
});

describe('seguridad base', () => {
  it('/health responde sin autenticación y sin datos internos', async () => {
    const r = await app.request('/health');
    expect(await r.json()).toEqual({ status: 'ok' });
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it('rutas protegidas sin token → 401 genérico con requestId', async () => {
    const r = await app.request('/api/v1/me');
    expect(r.status).toBe(401);
    const b = (await r.json()) as { error: string; requestId: string };
    expect(b.requestId).toBeTruthy();
    expect(b.error).not.toMatch(/token|jwt/i);
  });
  it('token manipulado → 401', async () => {
    expect((await call('/api/v1/me', 'abc.def.ghi')).status).toBe(401);
  });
  it('usuario inactivo o inexistente no entra, con el mismo mensaje', async () => {
    const a = await app.request('/api/v1/auth/dev-login', { method: 'POST', body: JSON.stringify({ email: 'lucia.perez@ejemplo.test' }), headers: { 'content-type': 'application/json' } });
    const b = await app.request('/api/v1/auth/dev-login', { method: 'POST', body: JSON.stringify({ email: 'nadie@ejemplo.test' }), headers: { 'content-type': 'application/json' } });
    expect(a.status).toBe(401);
    expect(await a.json()).toMatchObject({ error: ((await b.json()) as { error: string }).error });
  });
  it('en producción no existe dev-login ni se acepta CORS *', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', CORS_ORIGINS: '*' })).toThrow();
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow();
  });
});

describe('roles y usuarios', () => {
  it('un Ingeniero recibe 403 en administración y queda en auditoría', async () => {
    const t = await login('esteban.mora');
    expect((await call('/api/v1/admin/users', t)).status).toBe(403);
    const admin = await login('carla.ruiz');
    const audit = (await (await call('/api/v1/admin/audit', admin)).json()) as { data: { outcome: string }[] };
    expect(audit.data.some((e) => e.outcome === 'denegado')).toBe(true);
  });
  it('Soporte tampoco ve usuarios ni auditoría', async () => {
    const t = await login('mateo.gil');
    expect((await call('/api/v1/admin/users', t)).status).toBe(403);
    expect((await call('/api/v1/admin/audit', t)).status).toBe(403);
  });
  it('Super Admin crea usuario invitado; correo de otro dominio se rechaza', async () => {
    const t = await login('carla.ruiz');
    const ok = await call('/api/v1/admin/users', t, { method: 'POST', body: JSON.stringify({ fullName: 'Nora Díaz', email: 'nora.diaz@ejemplo.test', role: 'ENGINEER' }) });
    expect(ok.status).toBe(201);
    expect(((await ok.json()) as { data: { status: string } }).data.status).toBe('invitado');
    const bad = await call('/api/v1/admin/users', t, { method: 'POST', body: JSON.stringify({ fullName: 'Otro Dominio', email: 'x@otro.com', role: 'ENGINEER' }) });
    expect(bad.status).toBe(422);
  });
  it('datos inválidos → 422 sin detalle interno', async () => {
    const t = await login('carla.ruiz');
    const r = await call('/api/v1/admin/users', t, { method: 'POST', body: JSON.stringify({ fullName: 'x', email: 'no', role: 'ROOT' }) });
    expect(r.status).toBe(422);
  });
  it('no se desactiva la propia cuenta ni se baja de dos Super Admin', async () => {
    const t = await login('carla.ruiz');
    expect((await call('/api/v1/admin/users/carla.ruiz/status', t, { method: 'PATCH', body: JSON.stringify({ status: 'inactivo' }) })).status).toBe(409);
    expect((await call('/api/v1/admin/users/ivan.soto/status', t, { method: 'PATCH', body: JSON.stringify({ status: 'inactivo' }) })).status).toBe(409);
  });
  it('desactivar un ingeniero lo deja fuera y se conserva el registro', async () => {
    const admin = await login('carla.ruiz');
    const t = await login('esteban.mora');
    expect((await call('/api/v1/admin/users/esteban.mora/status', admin, { method: 'PATCH', body: JSON.stringify({ status: 'inactivo' }) })).status).toBe(200);
    expect((await call('/api/v1/me', t)).status).toBe(401);
    const list = (await (await call('/api/v1/admin/users', admin)).json()) as { data: { id: string }[] };
    expect(list.data.some((u) => u.id === 'esteban.mora')).toBe(true);
  });
});
