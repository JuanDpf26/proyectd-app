import {
  ApiError,
  AuditActionCategory,
  AuditEntry,
  ROLE_LABELS,
  Role,
  UserAccount,
  UserStatus,
} from '../types';
import {
  DEMO_USERS,
  appendAuditEntry,
  generateSupportCode,
  getAuditEntries,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';

/**
 * Funciones asíncronas exclusivas del BackOffice Super Admin (/admin).
 * Ninguna función de este módulo expone proyectos ni documentos.
 */

function requireSuperAdmin() {
  const session = getMemorySession();
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    throw new ApiError(
      'No cuentas con permiso para realizar esta acción administrativa.',
      generateSupportCode(),
      'ACCESO_DENEGADO',
    );
  }
  return session.user;
}

export function countActiveSuperAdmins(): number {
  return DEMO_USERS.filter((u) => u.role === 'SUPER_ADMIN' && u.status === 'activo').length;
}

export function isInvitationExpired(user: UserAccount): boolean {
  if (user.status !== 'invitado' || !user.invitationExpiresAt) return false;
  return new Date(user.invitationExpiresAt).getTime() < Date.now();
}

export interface AdminDashboardData {
  byStatus: Record<UserStatus, number>;
  byRole: Record<Role, number>;
  totalUsers: number;
  alerts: {
    lockedUsers: UserAccount[];
    expiredInvitations: UserAccount[];
    singleActiveSuperAdmin: boolean;
  };
  recentAudit: AuditEntry[];
}

export async function fetchSuperAdminDashboard(): Promise<AdminDashboardData> {
  requireSuperAdmin();
  await waitLatency(240);

  if (getSimulationMode() === 'empty') {
    return {
      byStatus: { activo: 0, invitado: 0, inactivo: 0 },
      byRole: { SUPER_ADMIN: 0, SUPPORT: 0, HEAD: 0, ENGINEER: 0 },
      totalUsers: 0,
      alerts: {
        lockedUsers: [],
        expiredInvitations: [],
        singleActiveSuperAdmin: false,
      },
      recentAudit: [],
    };
  }

  const byStatus: Record<UserStatus, number> = { activo: 0, invitado: 0, inactivo: 0 };
  const byRole: Record<Role, number> = { SUPER_ADMIN: 0, SUPPORT: 0, HEAD: 0, ENGINEER: 0 };

  for (const user of DEMO_USERS) {
    byStatus[user.status] += 1;
    byRole[user.role] += 1;
  }

  const lockedUsers = DEMO_USERS.filter((u) => u.status === 'activo' && Boolean(u.locked));
  const expiredInvitations = DEMO_USERS.filter((u) => isInvitationExpired(u));
  const singleActiveSuperAdmin = countActiveSuperAdmins() <= 1;

  return {
    byStatus,
    byRole,
    totalUsers: DEMO_USERS.length,
    alerts: {
      lockedUsers,
      expiredInvitations,
      singleActiveSuperAdmin,
    },
    recentAudit: getAuditEntries().slice(0, 5),
  };
}

export async function fetchAdminUsers(): Promise<UserAccount[]> {
  requireSuperAdmin();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return [];
  }

  return DEMO_USERS.map((u) => ({ ...u }));
}

export interface CreateUserInput {
  fullName: string;
  email: string;
  phone: string;
  role: Role;
}

export async function createAdminUser(input: CreateUserInput): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(260);

  const normalizedEmail = input.email.trim().toLowerCase();
  if (DEMO_USERS.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new ApiError(
      'No fue posible registrar la cuenta con los datos proporcionados. Revisa el correo e inténtalo de nuevo.',
      generateSupportCode(),
      'CORREO_DUPLICADO',
    );
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const newUser: UserAccount = {
    id: `usr-${Date.now().toString(36)}`,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    phone: input.phone.trim(),
    role: input.role,
    roleNote: 'Invitación pendiente',
    status: 'invitado',
    locked: false,
    invitationExpiresAt: expiresAt,
    activeSessionsCount: 0,
    mfaEnabled: false,
    lastAccessAt: null,
    createdAt: now.toISOString(),
  };

  DEMO_USERS.unshift(newUser);

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Creó usuario',
    category: 'creo_usuario',
    target: newUser.fullName,
    detail: `Alta como Invitado con rol ${ROLE_LABELS[newUser.role]} (${newUser.email}). Invitación enviada.`,
    outcome: 'permitido',
  });

  return { ...newUser };
}

export interface UpdateUserInput {
  id: string;
  fullName: string;
  phone: string;
  role: Role;
}

export async function updateAdminUser(input: UpdateUserInput): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  const target = DEMO_USERS.find((u) => u.id === input.id);
  if (!target) {
    throw new ApiError(
      'No se encontró la cuenta solicitada. Actualiza el listado e inténtalo de nuevo.',
      generateSupportCode(),
      'USUARIO_NO_ENCONTRADO',
    );
  }

  const roleChanged = target.role !== input.role;
  if (roleChanged && target.id === actor.id) {
    throw new ApiError(
      'No puedes cambiar tu propio rol.',
      generateSupportCode(),
      'REGLA_AUTO_ROL',
    );
  }

  if (
    roleChanged &&
    target.role === 'SUPER_ADMIN' &&
    target.status === 'activo' &&
    countActiveSuperAdmins() <= 1
  ) {
    throw new ApiError(
      'No puedes quitar el rol al último Super Admin activo.',
      generateSupportCode(),
      'ULTIMO_SUPER_ADMIN',
    );
  }

  const previousRole = target.role;
  target.fullName = input.fullName.trim();
  target.phone = input.phone.trim();
  target.role = input.role;

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: roleChanged ? 'Cambió rol' : 'Cambió configuración',
    category: roleChanged ? 'cambio_rol' : 'cambio_configuracion',
    target: target.fullName,
    detail: roleChanged
      ? `Rol actualizado de ${ROLE_LABELS[previousRole]} a ${ROLE_LABELS[input.role]}.`
      : `Datos de perfil actualizados para ${target.fullName}.`,
    outcome: 'permitido',
  });

  return { ...target };
}

export type AccessResetOption = 'password_link' | 'reset_mfa';

export async function resetUserAccess(
  userId: string,
  option: AccessResetOption,
): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(260);

  const target = DEMO_USERS.find((u) => u.id === userId);
  if (!target) {
    throw new ApiError(
      'No se encontró la cuenta seleccionada.',
      generateSupportCode(),
      'USUARIO_NO_ENCONTRADO',
    );
  }

  if (option === 'reset_mfa') {
    target.mfaEnabled = false;
  }

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: target.fullName,
    detail:
      option === 'password_link'
        ? `Enlace enviado para cambiar contraseña (${target.email}).`
        : `Verificación en dos pasos reiniciada (${target.email}).`,
    outcome: 'permitido',
  });

  return { ...target };
}

export async function setUserStatus(
  userId: string,
  nextStatus: 'activo' | 'inactivo',
): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  const target = DEMO_USERS.find((u) => u.id === userId);
  if (!target) {
    throw new ApiError(
      'No se encontró la cuenta seleccionada.',
      generateSupportCode(),
      'USUARIO_NO_ENCONTRADO',
    );
  }

  if (nextStatus === 'inactivo') {
    if (target.id === actor.id) {
      throw new ApiError(
        'No puedes desactivar tu propia cuenta.',
        generateSupportCode(),
        'REGLA_AUTO_DESACTIVACION',
      );
    }
    if (target.role === 'SUPER_ADMIN' && target.status === 'activo' && countActiveSuperAdmins() <= 1) {
      throw new ApiError(
        'No se puede desactivar al último Super Admin activo. Asigna otro Super Admin antes de continuar.',
        generateSupportCode(),
        'ULTIMO_SUPER_ADMIN',
      );
    }
  }

  target.status = nextStatus;
  if (nextStatus === 'inactivo') {
    target.activeSessionsCount = 0;
    target.locked = false;
    target.roleNote = 'Cuenta desactivada';
  } else {
    target.roleNote = ROLE_LABELS[target.role];
  }

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: nextStatus === 'activo' ? 'Activó' : 'Desactivó',
    category: nextStatus === 'activo' ? 'activo' : 'desactivo',
    target: target.fullName,
    detail:
      nextStatus === 'activo'
        ? `Cuenta reactivada con rol ${ROLE_LABELS[target.role]}.`
        : 'Cuenta desactivada conservando todos sus registros históricos.',
    outcome: 'permitido',
  });

  return { ...target };
}

export async function resendUserInvitation(userId: string): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  const target = DEMO_USERS.find((u) => u.id === userId && u.status === 'invitado');
  if (!target) {
    throw new ApiError(
      'La invitación solo puede reenviarse a cuentas en estado Invitado.',
      generateSupportCode(),
      'ESTADO_INVALIDO',
    );
  }

  target.invitationExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: target.fullName,
    detail: `Invitación reenviada con nueva vigencia de 7 días (${target.email}).`,
    outcome: 'permitido',
  });

  return { ...target };
}

export async function revokeUserInvitation(userId: string): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  const target = DEMO_USERS.find((u) => u.id === userId && u.status === 'invitado');
  if (!target) {
    throw new ApiError(
      'No se encontró una invitación pendiente para revocar.',
      generateSupportCode(),
      'ESTADO_INVALIDO',
    );
  }

  target.status = 'inactivo';
  target.invitationExpiresAt = null;
  target.roleNote = 'Invitación revocada';

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Desactivó',
    category: 'desactivo',
    target: target.fullName,
    detail: `Invitación revocada; la cuenta pasa a estado Inactivo sin eliminarse.`,
    outcome: 'permitido',
  });

  return { ...target };
}

export async function closeUserActiveSessions(userId: string): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  const target = DEMO_USERS.find((u) => u.id === userId && u.status === 'activo');
  if (!target || target.id === actor.id) {
    throw new ApiError(
      'No es posible cerrar las sesiones de esta cuenta.',
      generateSupportCode(),
      'OPERACION_NO_PERMITIDA',
    );
  }

  const closed = target.activeSessionsCount ?? 0;
  target.activeSessionsCount = 0;

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: target.fullName,
    detail: `Se cerraron ${closed} sesión(es) activa(s).`,
    outcome: 'permitido',
  });

  return { ...target };
}

export async function unlockUserAccount(userId: string): Promise<UserAccount> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  const target = DEMO_USERS.find((u) => u.id === userId && u.locked);
  if (!target) {
    throw new ApiError(
      'La cuenta no se encuentra bloqueada.',
      generateSupportCode(),
      'ESTADO_INVALIDO',
    );
  }

  target.locked = false;

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: target.fullName,
    detail: 'Cuenta desbloqueada manualmente por Super Admin.',
    outcome: 'permitido',
  });

  return { ...target };
}

export interface AuditFilterParams {
  actorName?: string;
  category?: AuditActionCategory | 'todas';
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditQueryResult {
  items: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  actors: string[];
}

export async function fetchAuditLog(params: AuditFilterParams = {}): Promise<AuditQueryResult> {
  requireSuperAdmin();
  await waitLatency(220);

  const pageSize = params.pageSize ?? 8;
  const requestedPage = params.page ?? 1;

  if (getSimulationMode() === 'empty') {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1, actors: [] };
  }

  const allEntries = getAuditEntries();
  const actors = Array.from(new Set(allEntries.map((e) => e.actorName))).sort((a, b) =>
    a.localeCompare(b, 'es'),
  );

  const filtered = allEntries.filter((entry) => {
    if (params.actorName && params.actorName !== 'todos' && entry.actorName !== params.actorName) {
      return false;
    }
    if (params.category && params.category !== 'todas' && entry.category !== params.category) {
      return false;
    }
    if (params.dateFrom) {
      const fromTime = new Date(`${params.dateFrom}T00:00:00Z`).getTime();
      if (new Date(entry.timestamp).getTime() < fromTime) return false;
    }
    if (params.dateTo) {
      const toTime = new Date(`${params.dateTo}T23:59:59.999Z`).getTime();
      if (new Date(entry.timestamp).getTime() > toTime) return false;
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, requestedPage), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    actors,
  };
}

export function exportAuditEntriesCsv(entries: AuditEntry[]): void {
  const escapeCsv = (val: string) => `"${val.replaceAll('"', '""')}"`;
  const headers = ['Fecha y hora', 'Quién', 'Rol', 'Acción', 'Objetivo', 'Detalle', 'Resultado'];
  const rows = entries.map((e) => [
    e.timestamp,
    e.actorName,
    ROLE_LABELS[e.actorRole],
    e.action,
    e.target,
    e.detail ?? '',
    e.outcome,
  ]);
  const content = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `proyectd_auditoria_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
