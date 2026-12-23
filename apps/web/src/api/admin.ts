import {
  AuditActionCategory,
  AuditEntry,
  ROLE_LABELS,
  Role,
  UserAccount,
  UserStatus,
} from '../types';
import { ApiUser, http, toUserAccount } from './http';
import { getSimulationMode } from './store';

/**
 * Funciones del BackOffice Super Admin (/admin) conectadas a la API real.
 * La API valida el rol en cada petición; aquí no se decide ningún permiso.
 * Ninguna función de este módulo expone proyectos ni documentos.
 */

/** Última lista cargada: solo para que las pantallas calculen avisos sin otra petición. */
let usersCache: UserAccount[] = [];

function remember(user: UserAccount): UserAccount {
  usersCache = usersCache.some((u) => u.id === user.id)
    ? usersCache.map((u) => (u.id === user.id ? user : u))
    : [...usersCache, user];
  return { ...user };
}

export function countActiveSuperAdmins(): number {
  return usersCache.filter((u) => u.role === 'SUPER_ADMIN' && u.status === 'activo').length;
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
  if (getSimulationMode() === 'empty') {
    return {
      byStatus: { activo: 0, invitado: 0, inactivo: 0 },
      byRole: { SUPER_ADMIN: 0, SUPPORT: 0, HEAD: 0, ENGINEER: 0 },
      totalUsers: 0,
      alerts: { lockedUsers: [], expiredInvitations: [], singleActiveSuperAdmin: false },
      recentAudit: [],
    };
  }

  const [users, audit] = await Promise.all([fetchAdminUsers(), fetchAllAudit()]);

  const byStatus: Record<UserStatus, number> = { activo: 0, invitado: 0, inactivo: 0 };
  const byRole: Record<Role, number> = { SUPER_ADMIN: 0, SUPPORT: 0, HEAD: 0, ENGINEER: 0 };
  for (const user of users) {
    byStatus[user.status] += 1;
    byRole[user.role] += 1;
  }

  return {
    byStatus,
    byRole,
    totalUsers: users.length,
    alerts: {
      lockedUsers: users.filter((u) => u.status === 'activo' && Boolean(u.locked)),
      expiredInvitations: users.filter((u) => isInvitationExpired(u)),
      singleActiveSuperAdmin: countActiveSuperAdmins() <= 1,
    },
    recentAudit: audit.slice(0, 5),
  };
}

export async function fetchAdminUsers(): Promise<UserAccount[]> {
  if (getSimulationMode() === 'empty') return [];
  const list = await http<ApiUser[]>('/admin/users');
  usersCache = list.map(toUserAccount);
  return usersCache.map((u) => ({ ...u }));
}

export interface CreateUserInput {
  fullName: string;
  email: string;
  phone: string;
  role: Role;
}

export async function createAdminUser(input: CreateUserInput): Promise<UserAccount> {
  const created = await http<ApiUser>('/admin/users', {
    method: 'POST',
    body: {
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      role: input.role,
    },
  });
  return remember(toUserAccount(created));
}

export interface UpdateUserInput {
  id: string;
  fullName: string;
  phone: string;
  role: Role;
}

export async function updateAdminUser(input: UpdateUserInput): Promise<UserAccount> {
  const updated = await http<ApiUser>(`/admin/users/${encodeURIComponent(input.id)}`, {
    method: 'PATCH',
    body: { fullName: input.fullName.trim(), phone: input.phone.trim(), role: input.role },
  });
  return remember(toUserAccount(updated));
}

export type AccessResetOption = 'password_link' | 'reset_mfa';

async function userAction(userId: string, action: string, body: unknown = {}): Promise<UserAccount> {
  const updated = await http<ApiUser>(`/admin/users/${encodeURIComponent(userId)}/${action}`, {
    method: 'POST',
    body,
  });
  return remember(toUserAccount(updated));
}

export function resetUserAccess(userId: string, option: AccessResetOption): Promise<UserAccount> {
  return userAction(userId, 'reset-access', { option });
}

export async function setUserStatus(
  userId: string,
  nextStatus: 'activo' | 'inactivo',
): Promise<UserAccount> {
  const updated = await http<ApiUser>(`/admin/users/${encodeURIComponent(userId)}/status`, {
    method: 'PATCH',
    body: { status: nextStatus },
  });
  return remember(toUserAccount(updated));
}

export function resendUserInvitation(userId: string): Promise<UserAccount> {
  return userAction(userId, 'resend-invitation');
}

export function revokeUserInvitation(userId: string): Promise<UserAccount> {
  return userAction(userId, 'revoke-invitation');
}

export function closeUserActiveSessions(userId: string): Promise<UserAccount> {
  return userAction(userId, 'close-sessions');
}

export function unlockUserAccount(userId: string): Promise<UserAccount> {
  return userAction(userId, 'unlock');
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

interface ApiAuditEntry {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  actorRole?: Role;
  action: string;
  category?: AuditActionCategory;
  target: string;
  detail?: string;
  outcome: 'ok' | 'denegado';
  requestId: string;
}

async function fetchAllAudit(): Promise<AuditEntry[]> {
  const list = await http<ApiAuditEntry[]>('/admin/audit');
  return list.map((e) => ({
    id: e.id,
    timestamp: e.at,
    actorId: e.actorId,
    actorName: e.actorName,
    actorRole: e.actorRole ?? 'ENGINEER',
    action: e.action,
    category: e.category ?? 'otro',
    target: e.target,
    ...(e.detail ? { detail: e.detail } : {}),
    outcome: e.outcome === 'ok' ? 'permitido' : 'denegado',
    supportCode: e.requestId.replaceAll('-', '').slice(0, 8).toUpperCase(),
  }));
}

export async function fetchAuditLog(params: AuditFilterParams = {}): Promise<AuditQueryResult> {
  const pageSize = params.pageSize ?? 8;
  const requestedPage = params.page ?? 1;

  if (getSimulationMode() === 'empty') {
    return { items: [], total: 0, page: 1, pageSize, totalPages: 1, actors: [] };
  }

  const allEntries = await fetchAllAudit();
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

  return { items: filtered.slice(start, start + pageSize), total, page: safePage, pageSize, totalPages, actors };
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
