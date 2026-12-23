import {
  ApiError,
  AuditEntry,
  DocumentVersion,
  PendingMfaChallenge,
  ProjectRecord,
  ProjectRequirement,
  Role,
  SessionData,
  SimulationMode,
  TicketRecord,
  UserAccount,
} from '../types';
import { getMandatoryDocTypesForProject } from '../config/catalog';

/**
 * Almacén estrictamente en memoria.
 * Ningún dato ni token de sesión se persiste en localStorage, sessionStorage ni cookies.
 */

let currentSession: SessionData | null = null;
let pendingChallenge: PendingMfaChallenge | null = null;
let simulationMode: SimulationMode = 'normal';

export const DEMO_USERS: UserAccount[] = [
  {
    id: 'usr-carla',
    fullName: 'Carla Ruiz',
    email: 'carla.ruiz@ejemplo.test',
    phone: '+52 55 4100 1201',
    role: 'SUPER_ADMIN',
    roleNote: 'Super Admin titular',
    status: 'activo',
    locked: false,
    activeSessionsCount: 2,
    mfaEnabled: true,
    lastAccessAt: '2026-12-22T09:10:00Z',
    createdAt: '2025-01-15T08:00:00Z',
  },
  {
    id: 'usr-ivan',
    fullName: 'Iván Soto',
    email: 'ivan.soto@ejemplo.test',
    phone: '+52 55 4100 1202',
    role: 'SUPER_ADMIN',
    roleNote: 'Super Admin suplente',
    status: 'activo',
    locked: false,
    activeSessionsCount: 1,
    mfaEnabled: true,
    lastAccessAt: '2026-12-21T16:40:00Z',
    createdAt: '2025-02-01T09:00:00Z',
  },
  {
    id: 'usr-mateo',
    fullName: 'Mateo Gil',
    email: 'mateo.gil@ejemplo.test',
    phone: '+52 55 4100 1203',
    role: 'SUPPORT',
    roleNote: 'Mesa de soporte',
    status: 'activo',
    locked: false,
    activeSessionsCount: 1,
    mfaEnabled: true,
    lastAccessAt: '2026-12-22T08:55:00Z',
    createdAt: '2025-03-10T10:00:00Z',
  },
  {
    id: 'usr-helena',
    fullName: 'Helena Rojas',
    email: 'helena.rojas@ejemplo.test',
    phone: '+52 55 4100 1204',
    role: 'HEAD',
    roleNote: 'Jefa de área',
    status: 'activo',
    locked: false,
    activeSessionsCount: 2,
    mfaEnabled: true,
    lastAccessAt: '2026-12-22T09:02:00Z',
    createdAt: '2025-01-20T08:30:00Z',
  },
  {
    id: 'usr-esteban',
    fullName: 'Esteban Mora',
    email: 'esteban.mora@ejemplo.test',
    phone: '+52 55 4100 1205',
    role: 'ENGINEER',
    roleNote: 'Ingeniero de proyectos',
    status: 'activo',
    locked: false,
    activeSessionsCount: 1,
    mfaEnabled: true,
    lastAccessAt: '2026-12-22T08:20:00Z',
    createdAt: '2025-04-12T09:15:00Z',
  },
  {
    id: 'usr-laura',
    fullName: 'Laura Peña',
    email: 'laura.pena@ejemplo.test',
    phone: '+52 55 4100 1206',
    role: 'ENGINEER',
    roleNote: 'Cuenta desactivada',
    status: 'inactivo',
    locked: false,
    activeSessionsCount: 0,
    mfaEnabled: true,
    lastAccessAt: '2026-09-18T14:05:00Z',
    createdAt: '2024-11-05T11:00:00Z',
  },
  {
    id: 'usr-diego',
    fullName: 'Diego Vargas',
    email: 'diego.vargas@ejemplo.test',
    phone: '+52 55 4100 1207',
    role: 'ENGINEER',
    roleNote: 'Invitación pendiente',
    status: 'invitado',
    locked: false,
    invitationExpiresAt: '2026-12-18T12:30:00Z',
    activeSessionsCount: 0,
    mfaEnabled: false,
    lastAccessAt: null,
    createdAt: '2026-12-11T12:30:00Z',
  },
];

export const ROLE_TO_DEMO_USER_ID: Record<Role, string> = {
  SUPER_ADMIN: 'usr-carla',
  SUPPORT: 'usr-mateo',
  HEAD: 'usr-helena',
  ENGINEER: 'usr-esteban',
};

export const DEMO_PROJECTS: ProjectRecord[] = [
  {
    id: 'prj-citas',
    code: 'CITAS',
    name: 'Portal de citas web',
    kind: 'software',
    status: 'activo',
    hasApis: true,
    handlesPersonalData: true,
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-helena', 'usr-esteban'],
    updatedAt: '2026-12-22T08:35:00Z',
  },
  {
    id: 'prj-tablero',
    code: 'TABLERO',
    name: 'Tablero de indicadores',
    kind: 'software',
    status: 'activo',
    hasApis: false,
    handlesPersonalData: false,
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-helena', 'usr-esteban'],
    updatedAt: '2026-12-21T15:10:00Z',
  },
  {
    id: 'prj-autorizaciones',
    code: 'AUTORIZ',
    name: 'Mejora del proceso de autorizaciones',
    kind: 'proceso',
    status: 'activo',
    hasApis: false,
    handlesPersonalData: false,
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-helena', 'usr-esteban'],
    updatedAt: '2026-12-20T11:45:00Z',
  },
  {
    id: 'prj-inventario',
    code: 'INVENT',
    name: 'App de inventario',
    kind: 'software',
    status: 'en_pausa',
    hasApis: false,
    handlesPersonalData: false,
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-helena', 'usr-laura'],
    updatedAt: '2026-11-12T10:00:00Z',
  },
];

export const DEMO_DOCUMENTS: DocumentVersion[] = [];

export const DEMO_REQUIREMENTS: ProjectRequirement[] = DEMO_PROJECTS.flatMap((project) =>
  getMandatoryDocTypesForProject(project).map((dt) => ({
    id: `req-${project.id}-${dt.id}`,
    projectId: project.id,
    docTypeId: dt.id,
    status: 'falta' as const,
  })),
);

export const DEMO_TICKETS: TicketRecord[] = [
  {
    id: 'tck-101',
    code: 'TCK-2041',
    subject: 'Error al cargar archivo PDF de 18 MB desde móvil',
    status: 'abierto',
    priority: 'alta',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    updatedAt: '2026-12-22T08:40:00Z',
  },
  {
    id: 'tck-102',
    code: 'TCK-2038',
    subject: 'Reenvío de invitación para cuenta nueva',
    status: 'en_curso',
    priority: 'media',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    updatedAt: '2026-12-21T16:15:00Z',
  },
];

const auditLog: AuditEntry[] = [
  {
    id: 'aud-014',
    timestamp: '2026-12-22T09:10:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Inicio de sesión con verificación en dos pasos',
    category: 'acceso',
    target: 'BackOffice (/admin)',
    detail: 'Acceso verificado con código de dos pasos.',
    outcome: 'permitido',
  },
  {
    id: 'aud-013',
    timestamp: '2026-12-21T18:22:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Política de sesión',
    detail: 'Tiempo máximo de inactividad ajustado a 30 minutos.',
    outcome: 'permitido',
  },
  {
    id: 'aud-012',
    timestamp: '2026-12-20T14:05:00Z',
    actorId: 'usr-ivan',
    actorName: 'Iván Soto',
    actorRole: 'SUPER_ADMIN',
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: 'Esteban Mora',
    detail: 'Enlace enviado para cambio de contraseña.',
    outcome: 'permitido',
  },
  {
    id: 'aud-011',
    timestamp: '2026-12-19T12:30:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Creó usuario',
    category: 'creo_usuario',
    target: 'Diego Vargas',
    detail: 'Alta como Invitado con rol Ingeniero (diego.vargas@ejemplo.test).',
    outcome: 'permitido',
  },
  {
    id: 'aud-010',
    timestamp: '2026-12-18T16:12:00Z',
    actorId: 'usr-ivan',
    actorName: 'Iván Soto',
    actorRole: 'SUPER_ADMIN',
    action: 'Cambió rol',
    category: 'cambio_rol',
    target: 'Mateo Gil',
    detail: 'Rol actualizado de Ingeniero a Soporte.',
    outcome: 'permitido',
  },
  {
    id: 'aud-009',
    timestamp: '2026-12-15T10:48:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Vigencia de invitaciones',
    detail: 'Caducidad de enlaces de invitación fijada en 7 días.',
    outcome: 'permitido',
  },
  {
    id: 'aud-008',
    timestamp: '2026-12-10T09:15:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Activó',
    category: 'activo',
    target: 'Iván Soto',
    detail: 'Cuenta reactivada como Super Admin suplente.',
    outcome: 'permitido',
  },
  {
    id: 'aud-007',
    timestamp: '2026-12-02T17:30:00Z',
    actorId: 'usr-ivan',
    actorName: 'Iván Soto',
    actorRole: 'SUPER_ADMIN',
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: 'Helena Rojas',
    detail: 'Verificación en dos pasos reiniciada por cambio de equipo.',
    outcome: 'permitido',
  },
  {
    id: 'aud-006',
    timestamp: '2026-11-28T11:20:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Desactivó',
    category: 'desactivo',
    target: 'Laura Peña',
    detail: 'Cuenta desactivada conservando su historial de registros.',
    outcome: 'permitido',
  },
  {
    id: 'aud-005',
    timestamp: '2026-11-20T15:00:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Reintentos de inicio de sesión',
    detail: 'Bloqueo temporal configurado tras 5 intentos fallidos.',
    outcome: 'permitido',
  },
  {
    id: 'aud-004',
    timestamp: '2026-11-12T08:40:00Z',
    actorId: 'usr-ivan',
    actorName: 'Iván Soto',
    actorRole: 'SUPER_ADMIN',
    action: 'Creó usuario',
    category: 'creo_usuario',
    target: 'Esteban Mora',
    detail: 'Alta como Invitado con rol Ingeniero (esteban.mora@ejemplo.test).',
    outcome: 'permitido',
  },
  {
    id: 'aud-003',
    timestamp: '2026-11-04T13:18:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Cambió rol',
    category: 'cambio_rol',
    target: 'Helena Rojas',
    detail: 'Rol actualizado a Jefa de área.',
    outcome: 'permitido',
  },
  {
    id: 'aud-002',
    timestamp: '2026-10-27T10:05:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Activó',
    category: 'activo',
    target: 'Mateo Gil',
    detail: 'Cuenta habilitada para atención de mesa de soporte.',
    outcome: 'permitido',
  },
  {
    id: 'aud-001',
    timestamp: '2026-10-15T09:00:00Z',
    actorId: 'usr-carla',
    actorName: 'Carla Ruiz',
    actorRole: 'SUPER_ADMIN',
    action: 'Creó usuario',
    category: 'creo_usuario',
    target: 'Iván Soto',
    detail: 'Alta como Invitado con rol Super Admin suplente.',
    outcome: 'permitido',
  },
];

export function generateSupportCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const part1 = Array.from(bytes.slice(0, 3), (b) => alphabet[b % alphabet.length]).join('');
  const part2 = Array.from(bytes.slice(3, 6), (b) => alphabet[b % alphabet.length]).join('');
  return `SUP-${part1}-${part2}`;
}

export function generateMemoryToken(prefix = 'mem'): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  return `${prefix}_${Date.now().toString(16)}`;
}

export function getSimulationMode(): SimulationMode {
  return simulationMode;
}

export function setSimulationMode(mode: SimulationMode): void {
  simulationMode = mode;
}

export function getMemorySession(): SessionData | null {
  return currentSession;
}

export function setMemorySession(session: SessionData | null): void {
  currentSession = session;
}

export function getPendingChallenge(): PendingMfaChallenge | null {
  return pendingChallenge;
}

export function setPendingChallenge(challenge: PendingMfaChallenge | null): void {
  pendingChallenge = challenge;
}

export function getAuditEntries(): AuditEntry[] {
  return [...auditLog];
}

export function appendAuditEntry(
  entry: Omit<AuditEntry, 'id' | 'timestamp'>,
): AuditEntry {
  const record: AuditEntry = {
    ...entry,
    id: `aud-${String(auditLog.length + 1).padStart(3, '0')}`,
    timestamp: new Date().toISOString(),
  };
  auditLog.unshift(record);
  return record;
}

export async function waitLatency(ms = 260): Promise<void> {
  if (simulationMode === 'loading') {
    await new Promise(() => {});
  }
  await new Promise((resolve) => setTimeout(resolve, ms));
  if (simulationMode === 'error') {
    throw new ApiError(
      'No fue posible completar la solicitud en este momento. Inténtalo de nuevo o comparte el código de soporte con tu administrador.',
      generateSupportCode(),
      'ERROR_DE_SERVICIO',
    );
  }
}
