export type Role = 'SUPER_ADMIN' | 'SUPPORT' | 'HEAD' | 'ENGINEER';
export type UserStatus = 'invitado' | 'activo' | 'inactivo';

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  SUPPORT: 'Soporte',
  HEAD: 'Jefa',
  ENGINEER: 'Ingeniero',
};
export const STATUS_LABEL: Record<UserStatus, string> = { invitado: 'Invitado', activo: 'Activo', inactivo: 'Inactivo' };

/** BackOffice (/admin) para Super Admin y Soporte; PWA (/app) para Jefa e Ingeniero. */
export const surfaceOf = (r: Role): 'admin' | 'app' => (r === 'SUPER_ADMIN' || r === 'SUPPORT' ? 'admin' : 'app');
export const homeOf = (r: Role) => (surfaceOf(r) === 'admin' ? '/admin' : '/app');

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  mfaEnabled: boolean;
  lastAccessAt: string | null;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actorName: string;
  action: string;
  target: string;
  outcome: 'ok' | 'denegado';
  requestId: string;
}
