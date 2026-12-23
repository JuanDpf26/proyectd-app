import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../auth/middleware.js';
import { CATEGORIES } from '../domain/catalog.js';
import { globalProgress, progressOf, requirementsOf, type Requirement } from '../domain/progress.js';
import type { Store } from '../domain/store.js';
import type { Project, User } from '../domain/types.js';
import { HttpError } from '../errors.js';
import { recordAudit } from './audit-util.js';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida.');
const createSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(500).default(''),
  startDate: date,
  endDate: date,
  kind: z.enum(['software', 'proceso']),
  hasApis: z.boolean().default(false),
  handlesPersonalData: z.boolean().default(false),
}).refine((p) => p.endDate >= p.startDate, { message: 'La fecha de fin no puede ser anterior al inicio.', path: ['endDate'] })
  .refine((p) => p.kind === 'software' || !p.hasApis, { message: 'Solo un proyecto de software puede tener APIs.', path: ['hasApis'] });

const statusSchema = z.object({ status: z.enum(['activo', 'en_pausa', 'cerrado']), reason: z.string().trim().min(10).max(500).optional() });
const engineersSchema = z.object({ engineerIds: z.array(z.string()).max(20) });
const naSchema = z.object({ typeId: z.string(), reason: z.string().trim().min(10, 'Escribe el motivo.').max(500) });

export function projectsRoutes(store: Store) {
  const r = new Hono<AppEnv>();
  const isHead = (u: User) => u.role === 'HEAD';

  /** El Ingeniero solo ve sus proyectos; uno ajeno responde igual que uno inexistente. */
  const visible = (u: User, p: Project | undefined): Project => {
    if (!p || (!isHead(u) && !p.engineerIds.includes(u.id))) throw new HttpError(404, 'No encontrado.');
    return p;
  };
  const summary = (p: Project) => {
    const reqs = requirementsOf(p, store.listDocuments(p.id));
    return { ...p, progress: progressOf(reqs), pending: store.listDocuments(p.id).filter((d) => d.status === 'pendiente').length };
  };

  r.use('*', async (c, next) => {
    if (!['HEAD', 'ENGINEER'].includes(c.get('user').role)) throw new HttpError(403, 'No tienes permiso para esta acción.');
    await next();
  });
  const headOnly = async (c: { get: (k: 'user') => User }) => {
    if (!isHead(c.get('user'))) throw new HttpError(403, 'No tienes permiso para esta acción.');
  };

  r.get('/', (c) => {
    const u = c.get('user');
    const list = store.listProjects().filter((p) => isHead(u) || p.engineerIds.includes(u.id)).map(summary);
    const active = list.filter((p) => p.status === 'activo').map((p) => p.progress);
    return c.json({ data: list, global: globalProgress(active) });
  });

  r.post('/', async (c) => {
    await headOnly(c);
    const input = createSchema.parse(await c.req.json());
    const p: Project = { id: crypto.randomUUID(), ...input, status: 'activo', engineerIds: [], notApplicable: {} };
    store.saveProject(p);
    recordAudit(store, c, 'Creó proyecto', p.name);
    return c.json({ data: summary(p) }, 201);
  });

  // Ingenieros activos que la Jefa puede asignar (debe ir antes de /:id).
  r.get('/engineers', async (c) => {
    await headOnly(c);
    return c.json({ data: store.listUsers().filter((x) => x.role === 'ENGINEER' && x.status === 'activo').map((x) => ({ id: x.id, fullName: x.fullName })) });
  });

  r.get('/:id', (c) => {
    const p = visible(c.get('user'), store.getProject(c.req.param('id')));
    const reqs = requirementsOf(p, store.listDocuments(p.id));
    const categories = CATEGORIES.filter((cat) => reqs.some((q) => q.categoryCode === cat.code)).map((cat) => {
      const items: Requirement[] = reqs.filter((q) => q.categoryCode === cat.code);
      return { code: cat.code, name: cat.name, progress: progressOf(items), requirements: items };
    });
    const engineers = store.listUsers().filter((x) => p.engineerIds.includes(x.id)).map((x) => ({ id: x.id, fullName: x.fullName }));
    return c.json({ data: { ...summary(p), engineers, categories } });
  });

  r.patch('/:id/status', async (c) => {
    await headOnly(c);
    const p = visible(c.get('user'), store.getProject(c.req.param('id')));
    const { status, reason } = statusSchema.parse(await c.req.json());
    let closure: Project['closure'];
    if (status === 'cerrado') {
      const missing = requirementsOf(p, store.listDocuments(p.id)).filter((q) => q.status !== 'aprobado' && q.status !== 'no_aplica').map((q) => q.name);
      // Cerrar sin todos los documentos está permitido, pero exige un motivo escrito.
      if (missing.length > 0 && !reason) throw new HttpError(422, 'Faltan documentos obligatorios: escribe el motivo del cierre.');
      closure = { reason: reason ?? '', missing, at: new Date().toISOString() };
    }
    const { closure: _old, ...rest } = p;
    const updated: Project = { ...rest, status, ...(closure ? { closure } : {}) };
    store.saveProject(updated);
    recordAudit(store, c, `Cambió estado del proyecto a ${status}`, p.name);
    return c.json({ data: summary(updated) });
  });

  r.put('/:id/engineers', async (c) => {
    await headOnly(c);
    const p = visible(c.get('user'), store.getProject(c.req.param('id')));
    const { engineerIds } = engineersSchema.parse(await c.req.json());
    const ids = [...new Set(engineerIds)];
    const ok = ids.every((id) => { const x = store.getUser(id); return x?.role === 'ENGINEER' && x.status === 'activo'; });
    if (!ok) throw new HttpError(422, 'Solo se pueden asignar ingenieros activos.');
    const updated = { ...p, engineerIds: ids };
    store.saveProject(updated);
    recordAudit(store, c, 'Actualizó el equipo del proyecto', p.name);
    return c.json({ data: summary(updated) });
  });

  r.post('/:id/not-applicable', async (c) => {
    await headOnly(c);
    const p = visible(c.get('user'), store.getProject(c.req.param('id')));
    const { typeId, reason } = naSchema.parse(await c.req.json());
    if (!requirementsOf(p, []).some((q) => q.typeId === typeId)) throw new HttpError(422, 'Ese documento no es obligatorio en este proyecto.');
    const updated = { ...p, notApplicable: { ...p.notApplicable, [typeId]: { reason, at: new Date().toISOString() } } };
    store.saveProject(updated);
    recordAudit(store, c, `Marcó "No aplica": ${typeId}`, p.name);
    return c.json({ data: summary(updated) });
  });

  r.delete('/:id/not-applicable/:typeId', async (c) => {
    await headOnly(c);
    const p = visible(c.get('user'), store.getProject(c.req.param('id')));
    const { [c.req.param('typeId')]: _removed, ...rest } = p.notApplicable;
    const updated = { ...p, notApplicable: rest };
    store.saveProject(updated);
    recordAudit(store, c, `Quitó "No aplica": ${c.req.param('typeId')}`, p.name);
    return c.json({ data: summary(updated) });
  });

  return r;
}
