import type { AuditEntry, User } from './types.js';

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
  const audit: AuditEntry[] = [];
  let seq = 0;
  return {
    listUsers: () => [...users.values()],
    getUser: (id) => users.get(id),
    getUserByEmail: (email) => [...users.values()].find((u) => u.email === email.trim().toLowerCase()),
    saveUser: (u) => void users.set(u.id, u),
    appendAudit: (e) => void audit.push({ ...e, id: `aud-${++seq}`, at: new Date().toISOString() }),
    listAudit: () => audit,
  };
}
