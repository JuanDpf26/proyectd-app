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

export type ProjectStatus = 'activo' | 'en_pausa' | 'cerrado';
export type DocumentStatus = 'pendiente' | 'aprobado' | 'rechazado';

export interface Project {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  kind: 'software' | 'proceso';
  hasApis: boolean;
  handlesPersonalData: boolean;
  status: ProjectStatus;
  engineerIds: string[];
  notApplicable: Record<string, { reason: string; at: string }>;
  closure?: { reason: string; missing: string[]; at: string };
}

export interface DocumentRecord {
  id: string;
  projectId: string;
  typeId: string;
  status: DocumentStatus;
  version: number;
  uploadedBy: string;
  createdAt: string;
}
