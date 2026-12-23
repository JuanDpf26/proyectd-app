export const ROLES = ['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER'] as const;
export type Role = (typeof ROLES)[number];
export type UserStatus = 'invitado' | 'activo' | 'inactivo';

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
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  outcome: 'ok' | 'denegado';
  requestId: string;
}
