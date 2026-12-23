import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LifeBuoy,
  UserCircle,
  XCircle,
} from 'lucide-react';
import {
  SupportDashboardData,
  SystemHealthLevel,
  fetchSupportDashboard,
} from '../../../api/support';
import { useSession } from '../../../context/SessionContext';
import { ApiError, ROLE_LABELS } from '../../../types';
import { formatDateTime } from '../../../utils/format';
import { EmptyState, ErrorState, Skeleton, StatusBadge } from '../../../components/ui';

function HealthSummary({ level, inverse = false }: { level: SystemHealthLevel; inverse?: boolean }) {
  if (inverse) {
    const label = level === 'en_linea' ? 'En línea' : level === 'lenta' ? 'Lenta' : 'Con fallas';
    const toneClass =
      level === 'en_linea'
        ? 'bg-surface text-ok'
        : level === 'lenta'
          ? 'bg-surface text-warn'
          : 'bg-surface text-err';
    const Icon = level === 'en_linea' ? CheckCircle2 : level === 'lenta' ? AlertTriangle : XCircle;
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold shadow-sm ${toneClass}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Sistema: {label}</span>
      </span>
    );
  }

  if (level === 'en_linea') {
    return (
      <span className="inline-flex items-center gap-2 text-base font-bold text-ok">
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>En línea</span>
      </span>
    );
  }
  if (level === 'lenta') {
    return (
      <span className="inline-flex items-center gap-2 text-base font-bold text-warn">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>Lenta</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-base font-bold text-err">
      <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>Con fallas</span>
    </span>
  );
}

export function SupportHomePage() {
  const { session, simulationMode, setSimulationMode } = useSession();
  const navigate = useNavigate();
  const [data, setData] = useState<SupportDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSupportDashboard();
      setData(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar el inicio de soporte.', supportCode: 'SUP-SOP-001' },
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando inicio de soporte">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-12" />
            </div>
          ))}
        </div>
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          title="No se pudo cargar el inicio"
          message={error?.message ?? 'Error al obtener la información de soporte.'}
          supportCode={error?.supportCode ?? 'SUP-SOP-001'}
          onRetry={() => {
            if (simulationMode === 'error' || simulationMode === 'loading') {
              setSimulationMode('normal');
            } else {
              void load();
            }
          }}
        />
      </div>
    );
  }

  const totalOpen =
    data.counts.abiertos +
    data.counts.enCurso +
    data.counts.prioridadAlta +
    data.counts.sinAsignar;

  const currentUser = session?.user;

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Hero corporativo unificado */}
      <section
        aria-label="Resumen principal de soporte"
        className="rounded-2xl bg-accent text-white shadow-[var(--shadow-card)] p-5 sm:p-6 overflow-hidden border-b-[3px] border-b-accent-cyan"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-white">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/80">
                {currentUser ? (currentUser.roleNote ?? ROLE_LABELS[currentUser.role]) : 'Soporte'}
              </p>
              <h2 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                {currentUser ? currentUser.fullName : 'Inicio de soporte'}
              </h2>
              <p className="mt-1 text-xs text-white/80 tabular-nums">
                {currentUser
                  ? `${currentUser.email} · Último acceso: ${formatDateTime(currentUser.lastAccessAt)}`
                  : 'Resumen de tickets pendientes y estado general del sistema.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <HealthSummary level={data.healthStatus} inverse />
            <Link
              to="/admin/tickets"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-surface px-4 text-sm font-semibold text-accent hover:bg-accent-tint active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm whitespace-nowrap"
            >
              <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ver tickets</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Strip de 4 tarjetas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/tickets?estado=abierto"
          className="group rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-4 sm:p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <StatusBadge status="abierto" labelOverride="Abiertos" />
          <p className="mt-3 text-3xl leading-none font-bold text-ink tabular-nums">
            {data.counts.abiertos}
          </p>
        </Link>

        <Link
          to="/admin/tickets?estado=en_curso"
          className="group rounded-xl border border-line border-t-[3px] border-t-accent-cyan bg-surface shadow-[var(--shadow-card)] p-4 sm:p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <StatusBadge status="en_curso" labelOverride="En curso" />
          <p className="mt-3 text-3xl leading-none font-bold text-ink tabular-nums">
            {data.counts.enCurso}
          </p>
        </Link>

        <Link
          to="/admin/tickets?prioridad=alta"
          className="group rounded-xl border border-line border-t-[3px] border-t-err bg-surface shadow-[var(--shadow-card)] p-4 sm:p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <StatusBadge status="alta" labelOverride="Prioridad alta" />
          <p className="mt-3 text-3xl leading-none font-bold text-ink tabular-nums">
            {data.counts.prioridadAlta}
          </p>
        </Link>

        <Link
          to="/admin/tickets?tab=sin_asignar"
          className="group rounded-xl border border-line border-t-[3px] border-t-warn bg-surface shadow-[var(--shadow-card)] p-4 sm:p-5 hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
            <Clock className="h-3.5 w-3.5 text-warn shrink-0" aria-hidden="true" />
            <span>Sin asignar</span>
          </span>
          <p className="mt-3 text-3xl leading-none font-bold text-ink tabular-nums">
            {data.counts.sinAsignar}
          </p>
        </Link>
      </div>

      {/* Bento central */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Lista: Sin respuesta en más de 24 h */}
        <section className="lg:col-span-8 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-accent flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sin respuesta en más de 24 h</span>
            </h3>
            <span className="text-xs font-medium text-ink-muted tabular-nums">
              {data.overdueTickets.length} pendiente(s)
            </span>
          </div>

          {totalOpen === 0 || data.overdueTickets.length === 0 ? (
            <EmptyState
              title="Todo al día"
              description={
                totalOpen === 0
                  ? 'No hay tickets activos en este momento.'
                  : 'No hay tickets sin primera respuesta de más de 24 horas.'
              }
              actionLabel={simulationMode === 'empty' ? 'Volver a datos de prueba' : 'Ver tickets'}
              onAction={() => {
                if (simulationMode === 'empty') {
                  setSimulationMode('normal');
                } else {
                  navigate('/admin/tickets');
                }
              }}
            />
          ) : (
            <ul className="divide-y divide-line">
              {data.overdueTickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    to={`/admin/tickets/${ticket.id}`}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-3.5 hover:bg-subtle/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-accent">
                          {ticket.code}
                        </span>
                        <StatusBadge status={ticket.priority} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-ink truncate">{ticket.title}</p>
                      <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                        Reportó {ticket.requesterName} · {formatDateTime(ticket.createdAt)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent whitespace-nowrap shrink-0">
                      <span>Atender</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Tarjeta de estado de salud */}
        <section className="lg:col-span-4 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-subtle/75 border-b border-line flex items-center gap-2">
            <Activity className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-accent">Estado de salud</h3>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-ink-muted">Servicios de plataforma</p>
              <HealthSummary level={data.healthStatus} />
              <p className="text-xs text-ink-secondary leading-relaxed">
                Monitoreo general de autenticación, correo de avisos y almacenamiento sin acceso a
                datos de proyectos.
              </p>
            </div>

            <Link
              to="/admin/salud"
              className="min-h-[44px] inline-flex items-center justify-between gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              <span>Ir a Salud del sistema</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
