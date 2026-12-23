import type { AuditEntry, DocumentRecord, Project, User } from './types.js';

/**
 * Repositorio en memoria (fase local). La interfaz es la misma que tendrá
 * la versión DynamoDB; la auditoría solo permite agregar, nunca editar ni borrar.
 */
export interface Store {
  listUsers(): User[];
  getUser(id: string): User | undefined;
  getUserByEmail(email: string): User | undefined;
  saveUser(user: User): void;
  appendAudit(entry: Omit<AuditEntry, 'id' | 'at'>): void;
  listAudit(): readonly AuditEntry[];
  listProjects(): Project[];
  getProject(id: string): Project | undefined;
  saveProject(project: Project): void;
  listDocuments(projectId: string): DocumentRecord[];
}

const NOW = '2026-12-22T09:00:00Z';
const seed = (id: string, fullName: string, role: User['role'], status: User['status'] = 'activo'): User => ({
  id,
  fullName,
  email: `${id}@ejemplo.test`,
  role,
  status,
  mfaEnabled: status === 'activo',
  lastAccessAt: null,
  createdAt: NOW,
});

export function createStore(): Store {
  const users = new Map<string, User>(
    [
      seed('carla.ruiz', 'Carla Ruiz', 'SUPER_ADMIN'),
      seed('ivan.soto', 'Iván Soto', 'SUPER_ADMIN'),
      seed('mateo.gil', 'Mateo Gil', 'SUPPORT'),
      seed('helena.rojas', 'Helena Rojas', 'HEAD'),
      seed('esteban.mora', 'Esteban Mora', 'ENGINEER'),
      seed('lucia.perez', 'Lucía Pérez', 'ENGINEER', 'invitado'),
    ].map((u) => [u.id, u]),
  );
  const projects = new Map<string, Project>(seedProjects().map((p) => [p.id, p]));
  const documents = seedDocuments();
  const audit: AuditEntry[] = [];
  let seq = 0;
  return {
    listUsers: () => [...users.values()],
    getUser: (id) => users.get(id),
    getUserByEmail: (email) => [...users.values()].find((u) => u.email === email.trim().toLowerCase()),
    saveUser: (u) => void users.set(u.id, u),
    appendAudit: (e) => void audit.push({ ...e, id: `aud-${++seq}`, at: new Date().toISOString() }),
    listAudit: () => audit,
    listProjects: () => [...projects.values()],
    getProject: (id) => projects.get(id),
    saveProject: (p) => void projects.set(p.id, p),
    listDocuments: (projectId) => documents.filter((d) => d.projectId === projectId),
  };
}

const proj = (id: string, name: string, kind: Project['kind'], hasApis: boolean, handlesPersonalData: boolean, engineerIds: string[], status: Project['status'] = 'activo'): Project => ({
  id, name, description: `Proyecto ficticio: ${name}.`, startDate: '2026-09-01', endDate: '2027-03-31', kind, hasApis, handlesPersonalData, status, engineerIds, notApplicable: {},
});

function seedProjects(): Project[] {
  return [
    proj('prj-portal', 'Portal de citas web', 'software', true, true, ['esteban.mora']),
    proj('prj-tablero', 'Tablero de indicadores', 'software', false, false, ['esteban.mora']),
    proj('prj-autorizaciones', 'Mejora del proceso de autorizaciones', 'proceso', false, false, ['lucia.perez']),
  ];
}

function seedDocuments(): DocumentRecord[] {
  let n = 0;
  const d = (projectId: string, typeId: string, status: DocumentRecord['status'], by = 'esteban.mora'): DocumentRecord =>
    ({ id: `doc-${++n}`, projectId, typeId, status, version: 1, uploadedBy: by, createdAt: NOW });
  return [
    d('prj-portal', 'acta-inicio', 'aprobado', 'helena.rojas'), d('prj-portal', 'plan-trabajo', 'aprobado', 'helena.rojas'),
    d('prj-portal', 'doc-requerimientos', 'aprobado', 'helena.rojas'), d('prj-portal', 'flujograma', 'aprobado', 'helena.rojas'),
    d('prj-portal', 'acta-reunion', 'aprobado', 'helena.rojas'), d('prj-portal', 'mockups', 'pendiente'),
    d('prj-portal', 'req-tecnicos', 'rechazado'), d('prj-portal', 'repositorio', 'aprobado'),
    d('prj-tablero', 'acta-inicio', 'aprobado', 'helena.rojas'), d('prj-tablero', 'doc-requerimientos', 'pendiente'),
    d('prj-autorizaciones', 'acta-inicio', 'aprobado', 'helena.rojas'),
  ];
}
