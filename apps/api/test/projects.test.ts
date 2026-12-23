import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createTokenService } from '../src/auth/tokens.js';
import { loadConfig } from '../src/config.js';
import { createStore } from '../src/domain/store.js';

let app: ReturnType<typeof createApp>;
const tokens: Record<string, string> = {};
const login = async (id: string) => {
  if (tokens[id]) return tokens[id];
  const r = await app.request('/api/v1/auth/dev-login', { method: 'POST', body: JSON.stringify({ email: `${id}@ejemplo.test` }), headers: { 'content-type': 'application/json' } });
  return (tokens[id] = ((await r.json()) as { token: string }).token);
};
const call = async (id: string, path: string, init: { method?: string; body?: unknown } = {}) =>
  app.request(`/api/v1${path}`, { method: init.method ?? 'GET', headers: { authorization: `Bearer ${await login(id)}`, 'content-type': 'application/json' }, ...(init.body ? { body: JSON.stringify(init.body) } : {}) });
const json = async <T>(r: Response) => (await r.json()) as T;

beforeAll(async () => {
  const config = loadConfig({ NODE_ENV: 'test' });
  app = createApp({ config, store: createStore(), tokens: await createTokenService(config) });
});

describe('proyectos y roles', () => {
  it('la Jefa ve todos los proyectos y el avance global suma aprobados ÷ aplicables', async () => {
    const r = await json<{ data: { name: string; progress: { percent: number } }[]; global: { approved: number; applicable: number; percent: number } }>(await call('helena.rojas', '/projects'));
    expect(r.data).toHaveLength(3);
    expect(r.data.find((p) => p.name === 'Portal de citas web')?.progress.percent).toBe(40);
    expect(r.global).toEqual({ approved: 8, applicable: 39, percent: 21 });
  });
  it('el Ingeniero solo ve sus proyectos; uno ajeno responde 404', async () => {
    const r = await json<{ data: { id: string }[] }>(await call('esteban.mora', '/projects'));
    expect(r.data.map((p) => p.id).sort()).toEqual(['prj-portal', 'prj-tablero']);
    expect((await call('esteban.mora', '/projects/prj-autorizaciones')).status).toBe(404);
    expect((await call('esteban.mora', '/projects/prj-portal')).status).toBe(200);
  });
  it('Soporte y Super Admin no ven proyectos (403)', async () => {
    expect((await call('mateo.gil', '/projects')).status).toBe(403);
    expect((await call('carla.ruiz', '/projects')).status).toBe(403);
  });
  it('el Ingeniero no puede crear, cambiar estado ni marcar "No aplica"', async () => {
    expect((await call('esteban.mora', '/projects', { method: 'POST', body: { name: 'Nuevo', startDate: '2026-01-01', endDate: '2026-02-01', kind: 'software' } })).status).toBe(403);
    expect((await call('esteban.mora', '/projects/prj-portal/status', { method: 'PATCH', body: { status: 'en_pausa' } })).status).toBe(403);
    expect((await call('esteban.mora', '/projects/prj-portal/not-applicable', { method: 'POST', body: { typeId: 'mockups', reason: 'No hay interfaz' } })).status).toBe(403);
  });
  it('detalle: avance por categoría y estados de los requisitos', async () => {
    const d = await json<{ data: { categories: { code: string; requirements: { typeId: string; status: string }[] }[] } }>(await call('esteban.mora', '/projects/prj-portal'));
    const c04 = d.data.categories.find((c) => c.code === '04');
    expect(c04?.requirements.find((q) => q.typeId === 'mockups')?.status).toBe('pendiente');
    expect(c04?.requirements.find((q) => q.typeId === 'req-tecnicos')?.status).toBe('rechazado');
  });
  it('crear proyecto valida fechas y APIs solo en software; queda en auditoría', async () => {
    const bad = await call('helena.rojas', '/projects', { method: 'POST', body: { name: 'Proceso X', startDate: '2026-05-01', endDate: '2026-01-01', kind: 'proceso', hasApis: true } });
    expect(bad.status).toBe(422);
    const ok = await call('helena.rojas', '/projects', { method: 'POST', body: { name: 'Proyecto nuevo', startDate: '2026-01-01', endDate: '2026-06-01', kind: 'software', hasApis: true } });
    expect(ok.status).toBe(201);
    const audit = await json<{ data: { action: string }[] }>(await call('carla.ruiz', '/admin/audit'));
    expect(audit.data.some((e) => e.action === 'Creó proyecto')).toBe(true);
  });
  it('cerrar con documentos faltantes exige motivo y lo registra', async () => {
    expect((await call('helena.rojas', '/projects/prj-tablero/status', { method: 'PATCH', body: { status: 'cerrado' } })).status).toBe(422);
    const ok = await json<{ data: { status: string; closure: { missing: string[]; reason: string } } }>(await call('helena.rojas', '/projects/prj-tablero/status', { method: 'PATCH', body: { status: 'cerrado', reason: 'Se cancela por cambio de prioridades.' } }));
    expect(ok.data.status).toBe('cerrado');
    expect(ok.data.closure.missing.length).toBeGreaterThan(0);
  });
  it('"No aplica" con motivo saca el requisito del total', async () => {
    const r = await json<{ data: { progress: { applicable: number } } }>(await call('helena.rojas', '/projects/prj-autorizaciones/not-applicable', { method: 'POST', body: { typeId: 'mockups', reason: 'Es un proceso sin interfaz.' } }));
    expect(r.data.progress.applicable).toBe(10);
    expect((await call('helena.rojas', '/projects/prj-autorizaciones/not-applicable', { method: 'POST', body: { typeId: 'mockups', reason: 'corto' } })).status).toBe(422);
  });
  it('la lista de ingenieros asignables solo incluye activos y es solo para la Jefa', async () => {
    const r = await json<{ data: { id: string }[] }>(await call('helena.rojas', '/projects/engineers'));
    expect(r.data.map((x) => x.id)).toEqual(['esteban.mora']);
    expect((await call('esteban.mora', '/projects/engineers')).status).toBe(403);
  });
  it('solo se asignan ingenieros activos', async () => {
    expect((await call('helena.rojas', '/projects/prj-portal/engineers', { method: 'PUT', body: { engineerIds: ['lucia.perez'] } })).status).toBe(422);
    expect((await call('helena.rojas', '/projects/prj-portal/engineers', { method: 'PUT', body: { engineerIds: ['esteban.mora'] } })).status).toBe(200);
  });
});
