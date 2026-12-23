export type Role = 'SUPER_ADMIN' | 'SUPPORT' | 'HEAD' | 'ENGINEER';

export type AppSurface = 'admin' | 'app';

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  SUPPORT: 'Soporte',
  HEAD: 'Jefa',
  ENGINEER: 'Ingeniero',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  SUPER_ADMIN: 'BackOffice: usuarios, auditoría, seguridad y configuración del aplicativo.',
  SUPPORT: 'BackOffice: tickets, respuestas guardadas, salud del sistema y métricas.',
  HEAD: 'PWA: proyectos, revisión, seguimiento, reportes y catálogo documental.',
  ENGINEER: 'PWA: mis proyectos, carga documental con sugerencia de IA y avisos.',
};

export const ROLE_SURFACE: Record<Role, AppSurface> = {
  SUPER_ADMIN: 'admin',
  SUPPORT: 'admin',
  HEAD: 'app',
  ENGINEER: 'app',
};

export type UserStatus = 'invitado' | 'activo' | 'inactivo';

export type ProjectKind = 'software' | 'proceso';
export type ProjectStatus = 'activo' | 'en_pausa' | 'cerrado';

export type DocumentStatus = 'pendiente' | 'aprobado' | 'rechazado';
export type RequirementStatus = 'falta' | 'pendiente' | 'rechazado' | 'aprobado' | 'no_aplica';

export type TicketStatus = 'abierto' | 'en_curso' | 'resuelto' | 'cerrado';
export type PriorityLevel = 'baja' | 'media' | 'alta';

export type DeliverableMode = 'archivo' | 'enlace' | 'ambos';
export type SimulationMode = 'normal' | 'loading' | 'empty' | 'error';

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  roleNote?: string;
  status: UserStatus;
  locked?: boolean;
  invitationExpiresAt?: string | null;
  activeSessionsCount?: number;
  mfaEnabled: boolean;
  lastAccessAt: string | null;
  createdAt: string;
}

export interface SessionData {
  token: string;
  user: UserAccount;
  issuedAt: string;
  expiresAt: string;
}

export interface PendingMfaChallenge {
  challengeId: string;
  userId: string;
  maskedEmail: string;
  expiresAt: string;
}

export interface CatalogCategory {
  code: string;
  name: string;
  shortCode: string;
  description: string;
  appliesTo: ProjectKind[];
}

export interface CatalogDocType {
  id: string;
  categoryCode: string;
  code: string;
  name: string;
  deliverableMode: DeliverableMode;
  appliesTo: ProjectKind[];
  mandatory: boolean;
  requiresApis?: boolean;
  requiresPersonalData?: boolean;
}

export interface ProjectRecord {
  id: string;
  code: string;
  name: string;
  kind: ProjectKind;
  status: ProjectStatus;
  hasApis: boolean;
  handlesPersonalData: boolean;
  ownerName: string;
  assignedUserIds: string[];
  updatedAt: string;
}

export interface ProjectRequirement {
  id: string;
  projectId: string;
  docTypeId: string;
  status: RequirementStatus;
  notApplicableReason?: string;
  currentVersionId?: string;
}

export interface DocumentVersion {
  id: string;
  projectId: string;
  docTypeId: string;
  categoryCode: string;
  systemName: string;
  version: number;
  status: DocumentStatus;
  correctionRequested: boolean;
  deliverableType: 'archivo' | 'enlace';
  resourceLabel: string;
  uploadedById: string;
  uploadedByName: string;
  uploadedAt: string;
  tags: string[];
  summary: string;
  reviewNote?: string;
  reviewedByName?: string;
  reviewedAt?: string;
}

export interface TicketRecord {
  id: string;
  code: string;
  subject: string;
  status: TicketStatus;
  priority: PriorityLevel;
  requesterName: string;
  requesterRole: Role;
  updatedAt: string;
}

export type AuditActionCategory =
  | 'creo_usuario'
  | 'cambio_rol'
  | 'activo'
  | 'desactivo'
  | 'restablecio_acceso'
  | 'cambio_configuracion'
  | 'acceso'
  | 'otro';

export const AUDIT_CATEGORY_LABELS: Record<Exclude<AuditActionCategory, 'acceso' | 'otro'>, string> = {
  creo_usuario: 'Creó usuario',
  cambio_rol: 'Cambió rol',
  activo: 'Activó',
  desactivo: 'Desactivó',
  restablecio_acceso: 'Restableció acceso',
  cambio_configuracion: 'Cambió configuración',
};

export interface AuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  category?: AuditActionCategory;
  target: string;
  detail?: string;
  outcome: 'permitido' | 'denegado';
  supportCode?: string;
}

export class ApiError extends Error {
  public readonly supportCode: string;
  public readonly code: string;

  constructor(message: string, supportCode: string, code = 'OPERACION_RECHAZADA') {
    super(message);
    this.name = 'ApiError';
    this.supportCode = supportCode;
    this.code = code;
  }
}
