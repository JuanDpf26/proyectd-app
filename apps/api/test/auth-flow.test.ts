import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createTokenService } from '../src/auth/tokens.js';
import { loadConfig } from '../src/config.js';
import { createStore } from '../src/domain/store.js';

let app: ReturnType<typeof createApp>;
const post = (path: string, body: unknown, token?: string) =>
  app.request(path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
const get = (path: string, token: string) => app.request(path, { headers: { authorization: `Bearer ${token}` } });

beforeEach(async () => {
  const config = loadConfig({ NODE_ENV: 'test' });
  app = createApp({ config, store: createStore(), tokens: await createTokenService(config) });
});

const step1 = async (email: string, password = 'Demo-1234') => post('/api/v1/auth/login', { email, password });
const fullLogin = async (email: string) => {
  const ch = ((await (await step1(email)).json()) as { data: { challengeId: string } }).data;
  const r = await post('/api/v1/auth/mfa', { challengeId: ch.challengeId, code: '123456' });
  return ((await r.json()) as { data: { token: string; user: { role: string } } }).data;
};

describe('ingreso en dos pasos (desarrollo)', () => {
  it('correo + contraseña + código → token y sesión', async () => {
    const s = await fullLogin('carla.ruiz@ejemplo.test');
    expect(s.user.role).toBe('SUPER_ADMIN');
    expect((await get('/api/v1/me', s.token)).status).toBe(200);
  });
  it('contraseña incorrecta y usuario inexistente dan el mismo mensaje', async () => {
    const a = await step1('carla.ruiz@ejemplo.test', 'mal-clave-1');
    const b = await step1('nadie@ejemplo.test');
    expect(a.status).toBe(401);
    expect(await a.json()).toMatchObject({ code: 'CREDENCIALES_INVALIDAS', error: ((await b.json()) as { error: string }).error });
  });
  it('usuarios inactivos o invitados no avanzan al segundo paso', async () => {
    expect((await step1('laura.pena@ejemplo.test')).status).toBe(401);
    expect((await step1('diego.vargas@ejemplo.test')).status).toBe(401);
  });
  it('código incorrecto → 401 y a los 5 intentos la cuenta se bloquea', async () => {
    const ch = ((await (await step1('esteban.mora@ejemplo.test')).json()) as { data: { challengeId: string } }).data;
    for (let i = 0; i < 5; i++) {
      const r = await post('/api/v1/auth/mfa', { challengeId: ch.challengeId, code: '000000' });
      expect(r.status).toBe(401);
    }
    expect((await step1('esteban.mora@ejemplo.test')).status).toBe(401);
    const admin = await fullLogin('carla.ruiz@ejemplo.test');
    const users = ((await (await get('/api/v1/admin/users', admin.token)).json()) as { data: { id: string; locked?: boolean }[] }).data;
    expect(users.find((u) => u.id === 'usr-esteban')?.locked).toBe(true);
    const un = await post('/api/v1/admin/users/usr-esteban/unlock', {}, admin.token);
    expect(un.status).toBe(200);
    expect((await step1('esteban.mora@ejemplo.test')).status).toBe(200);
  });
  it('un desafío inexistente o ya usado vence', async () => {
    const r = await post('/api/v1/auth/mfa', { challengeId: 'mfa_x', code: '123456' });
    expect(await r.json()).toMatchObject({ code: 'VERIFICACION_EXPIRADA' });
  });
  it('recuperación responde igual exista o no la cuenta', async () => {
    const a = await (await post('/api/v1/auth/recovery', { email: 'carla.ruiz@ejemplo.test' })).json();
    const b = await (await post('/api/v1/auth/recovery', { email: 'nadie@ejemplo.test' })).json();
    expect(a).toEqual(b);
  });
});

describe('administración de usuarios ampliada', () => {
  it('edita perfil, restablece acceso y gestiona invitaciones con auditoría', async () => {
    const t = (await fullLogin('carla.ruiz@ejemplo.test')).token;
    const up = await app.request('/api/v1/admin/users/usr-mateo', { method: 'PATCH', body: JSON.stringify({ fullName: 'Mateo Gil Ortiz', phone: '+57 300 000 0000', role: 'SUPPORT' }), headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' } });
    expect(up.status).toBe(200);
    expect((await post('/api/v1/admin/users/usr-mateo/reset-access', { option: 'reset_mfa' }, t)).status).toBe(200);
    expect((await post('/api/v1/admin/users/usr-diego/resend-invitation', {}, t)).status).toBe(200);
    expect((await post('/api/v1/admin/users/usr-diego/revoke-invitation', {}, t)).status).toBe(200);
    expect((await post('/api/v1/admin/users/usr-mateo/resend-invitation', {}, t)).status).toBe(409);
    expect((await post('/api/v1/admin/users/usr-carla/close-sessions', {}, t)).status).toBe(409);
    const audit = ((await (await get('/api/v1/admin/audit', t)).json()) as { data: { category?: string; actorRole?: string }[] }).data;
    expect(audit.some((e) => e.category === 'cambio_configuracion' && e.actorRole === 'SUPER_ADMIN')).toBe(true);
  });
  it('solo Super Admin usa estas rutas', async () => {
    const t = (await fullLogin('helena.rojas@ejemplo.test')).token;
    expect((await post('/api/v1/admin/users/usr-mateo/unlock', {}, t)).status).toBe(403);
  });
});
