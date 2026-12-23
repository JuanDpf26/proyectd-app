import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  MailWarning,
  ShieldAlert,
  ShieldCheck,
  UserCircle,
  Users,
} from 'lucide-react';
import { AdminDashboardData, fetchSuperAdminDashboard } from '../../api/admin';
import { useSession } from '../../context/SessionContext';
import { ApiError, ROLE_LABELS, Role } from '../../types';
import { EmptyState, ErrorState, Skeleton, StatusBadge } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

const ROLE_ORDER: Role[] = ['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER'];

const ROLE_BAR_COLORS: Record<Role, string> = {
  SUPER_ADMIN: 'bg-accent',
  SUPPORT: 'bg-accent-cyan',
  HEAD: 'bg-accent-teal',
  ENGINEER: 'bg-accent-mid',
};

export function SuperAdminHomePage() {
  const { session, simulationMode, setSimulationMode } = useSession();
  const navigate = useNavigate();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSuperAdminDashboard();
      setData(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, supportCode: err.supportCode });
      } else {
        setError({
          message: 'No fue posible cargar el resumen administrativo. Reintenta en unos segundos.',
          supportCode: 'SUP-ADM-001',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleRetry = () => {
    if (simulationMode === 'error' || simulationMode === 'loading') {
      setSimulationMode('normal');
    } else {
      void load();
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 animate-surface-enter" aria-busy="true" aria-label="Cargando inicio">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-9 w-14" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Skeleton className="lg:col-span-5 h-64 rounded-xl" />
          <Skeleton className="lg:col-span-7 h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        <ErrorState
          title="No se pudo cargar el inicio"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={handleRetry}
        />
      </div>
    );
  }

  if (!data || data.totalUsers === 0) {
    return (
      <div className="space-y-5 animate-surface-enter">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-accent">Inicio</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Estado general de cuentas, alertas de seguridad y actividad reciente.
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <EmptyState
            title="Aún no hay usuarios registrados"
            description="Crea el primer usuario desde la sección Usuarios para comenzar a administrar accesos y revisar la auditoría."
            actionLabel={simulationMode === 'empty' ? 'Volver a datos de prueba' : 'Ir a Usuarios'}
            onAction={() => {
              if (simulationMode === 'empty') {
                setSimulationMode('normal');
              } else {
                navigate('/admin/usuarios');
              }
            }}
          />
        </div>
      </div>
    );
  }

  const hasAlerts =
    data.alerts.singleActiveSuperAdmin ||
    data.alerts.lockedUsers.length > 0 ||
    data.alerts.expiredInvitations.length > 0;

  const currentUser = session?.user;

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Hero corporativo unificado (perfil + resumen + acción rápida) */}
      <section
        aria-label="Resumen principal de administración"
        className="rounded-2xl bg-accent text-white shadow-[var(--shadow-card)] p-5 sm:p-6 overflow-hidden border-b-[3px] border-b-accent-cyan"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-white">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/80">
                {currentUser ? (currentUser.roleNote ?? ROLE_LABELS[currentUser.role]) : 'Super Admin'}
              </p>
              <h2 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                {currentUser ? currentUser.fullName : 'Inicio'}
              </h2>
              <p className="mt-1 text-xs text-white/80 tabular-nums">
                {currentUser
                  ? `${currentUser.email} · Último acceso: ${formatDateTime(currentUser.lastAccessAt)}`
                  : 'Resumen operativo de cuentas, alertas y auditoría.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-left sm:text-right">
              <p className="text-[11px] font-medium text-white/80">Total de cuentas</p>
              <p className="text-2xl font-bold leading-tight text-white tabular-nums">
                {data.totalUsers}
              </p>
            </div>
            <Link
              to="/admin/usuarios"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-surface px-4 text-sm font-semibold text-accent hover:bg-accent-tint active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm whitespace-nowrap"
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Gestionar usuarios</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Tarjetas de estado (KPI strip) */}
      <section aria-labelledby="heading-por-estado">
        <h3 id="heading-por-estado" className="sr-only">
          Usuarios por estado
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/admin/usuarios?estado=activo"
            className="group rounded-xl border border-line border-t-[3px] border-t-ok bg-surface shadow-[var(--shadow-card)] p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status="activo" labelOverride="Activos" />
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent transition-colors" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl leading-none font-bold tracking-tight text-ink tabular-nums">
              {data.byStatus.activo}
            </p>
            <p className="mt-2 text-xs text-ink-secondary">
              Cuentas habilitadas en la plataforma
            </p>
          </Link>

          <Link
            to="/admin/usuarios?estado=invitado"
            className="group rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status="invitado" labelOverride="Invitados" />
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent transition-colors" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl leading-none font-bold tracking-tight text-ink tabular-nums">
              {data.byStatus.invitado}
            </p>
            <p className="mt-2 text-xs text-ink-secondary">
              Invitaciones pendientes de activación
            </p>
          </Link>

          <Link
            to="/admin/usuarios?estado=inactivo"
            className="group rounded-xl border border-line border-t-[3px] border-t-line-strong bg-surface shadow-[var(--shadow-card)] p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status="inactivo" labelOverride="Inactivos" />
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent transition-colors" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl leading-none font-bold tracking-tight text-ink tabular-nums">
              {data.byStatus.inactivo}
            </p>
            <p className="mt-2 text-xs text-ink-secondary">
              Cuentas desactivadas temporalmente
            </p>
          </Link>
        </div>
      </section>

      {/* Bento central: Usuarios por rol + Alertas de seguridad */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-labelledby="heading-por-rol"
          className="lg:col-span-5 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
        >
          <div className="px-5 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
            <h3 id="heading-por-rol" className="text-sm font-semibold text-accent flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Usuarios por rol</span>
            </h3>
            <span className="text-xs text-ink-muted tabular-nums">{data.totalUsers} en total</span>
          </div>

          <ul className="p-5 space-y-4 flex-1">
            {ROLE_ORDER.map((role) => {
              const count = data.byRole[role];
              const pct = data.totalUsers > 0 ? Math.round((count / data.totalUsers) * 100) : 0;
              return (
                <li key={role} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink font-medium">{ROLE_LABELS[role]}</span>
                    <span className="tabular-nums text-ink-secondary">
                      <span className="font-semibold text-ink">{count}</span> · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-subtle overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ROLE_BAR_COLORS[role]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="heading-alertas"
          className="lg:col-span-7 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
        >
          <div className="px-5 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
            <h3 id="heading-alertas" className="text-sm font-semibold text-accent flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Alertas de seguridad</span>
            </h3>
            {hasAlerts ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warn">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Requieren revisión</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sin alertas activas</span>
              </span>
            )}
          </div>

          <ul className="p-5 divide-y divide-line flex-1">
            {data.alerts.singleActiveSuperAdmin && (
              <li className="py-3 first:pt-0 flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5 min-w-0">
                  <ShieldAlert className="h-4 w-4 text-err mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-err">
                      Solo hay un Super Admin activo
                    </p>
                    <p className="text-xs text-ink-secondary mt-0.5">
                      Asigna o reactiva una cuenta suplente para evitar pérdida de continuidad administrativa.
                    </p>
                  </div>
                </div>
                <Link
                  to="/admin/usuarios?rol=SUPER_ADMIN"
                  className="text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0 mt-0.5"
                >
                  Revisar
                </Link>
              </li>
            )}

            <li className="py-3 first:pt-0 flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5 min-w-0">
                <Lock
                  className={`h-4 w-4 mt-0.5 shrink-0 ${data.alerts.lockedUsers.length > 0 ? 'text-err' : 'text-ink-muted'}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    Usuarios bloqueados:{' '}
                    <span className="tabular-nums font-semibold">
                      {data.alerts.lockedUsers.length}
                    </span>
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {data.alerts.lockedUsers.length > 0
                      ? data.alerts.lockedUsers.map((u) => u.fullName).join(', ')
                      : 'No hay cuentas bloqueadas por intentos fallidos en este momento.'}
                  </p>
                </div>
              </div>
              {data.alerts.lockedUsers.length > 0 && (
                <Link
                  to="/admin/usuarios"
                  className="text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0 mt-0.5"
                >
                  Desbloquear
                </Link>
              )}
            </li>

            <li className="py-3 last:pb-0 flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5 min-w-0">
                <MailWarning
                  className={`h-4 w-4 mt-0.5 shrink-0 ${data.alerts.expiredInvitations.length > 0 ? 'text-orange' : 'text-ink-muted'}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    Invitaciones vencidas:{' '}
                    <span className="tabular-nums font-semibold">
                      {data.alerts.expiredInvitations.length}
                    </span>
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {data.alerts.expiredInvitations.length > 0
                      ? `Pendiente de reenvío o revocación: ${data.alerts.expiredInvitations.map((u) => u.fullName).join(', ')}.`
                      : 'Todas las invitaciones pendientes están vigentes.'}
                  </p>
                </div>
              </div>
              {data.alerts.expiredInvitations.length > 0 && (
                <Link
                  to="/admin/usuarios?estado=invitado"
                  className="text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0 mt-0.5"
                >
                  Gestionar
                </Link>
              )}
            </li>
          </ul>
        </section>
      </div>

      {/* Últimas 5 acciones de auditoría */}
      <section
        aria-labelledby="heading-auditoria-reciente"
        className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-4">
          <h3 id="heading-auditoria-reciente" className="text-sm font-semibold text-accent">
            Últimas 5 acciones de auditoría
          </h3>
          <Link
            to="/admin/auditoria"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
          >
            <span>Ver Auditoría</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {data.recentAudit.length === 0 ? (
          <EmptyState
            title="Sin movimientos recientes"
            description="Las acciones administrativas aparecerán registradas aquí automáticamente."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Últimas 5 acciones de auditoría</caption>
              <thead>
                <tr className="bg-accent text-white">
                  <th scope="col" className="px-5 py-2.5 text-xs font-semibold whitespace-nowrap">
                    Fecha y hora
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-xs font-semibold whitespace-nowrap">
                    Quién
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-xs font-semibold whitespace-nowrap">
                    Acción
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-xs font-semibold">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.recentAudit.map((entry) => (
                  <tr key={entry.id} className="hover:bg-subtle/40 transition-colors">
                    <td className="px-5 py-2.5 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-5 py-2.5 text-sm font-medium text-ink whitespace-nowrap">
                      {entry.actorName}
                    </td>
                    <td className="px-5 py-2.5 text-sm text-ink whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-5 py-2.5 text-sm text-ink-secondary max-w-md truncate">
                      {entry.detail ?? entry.target}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
