import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  FolderKanban,
  PauseCircle,
  UserCircle,
} from 'lucide-react';
import { HeadDashboardPayload, fetchHeadDashboard } from '../../../api/projects';
import { EmptyState, ErrorState, ProjectProgressBar, Skeleton } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError, ROLE_LABELS } from '../../../types';
import { formatDateTime } from '../../../utils/format';

export function HeadHomePage() {
  const navigate = useNavigate();
  const { session, simulationMode } = useSession();

  const [data, setData] = useState<HeadDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchHeadDashboard();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el inicio.', 'SUP-JEFA01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, simulationMode]);

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando inicio de Jefa">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-7 h-56 rounded-xl" />
          <Skeleton className="lg:col-span-5 h-56 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudo cargar tu resumen"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={loadDashboard}
        />
      </div>
    );
  }

  if (!data || (data.activeCount === 0 && data.pausedCount === 0 && data.pendingReviews.length === 0)) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <EmptyState
          title="Aún no hay proyectos activos"
          description="Crea tu primer proyecto para seguir el avance documental y revisar entregables."
          actionLabel="Ir a Proyectos"
          onAction={() => navigate('/app/proyectos')}
        />
      </div>
    );
  }

  const currentUser = session?.user;

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Hero corporativo unificado (perfil + avance global + acción rápida) */}
      <section
        aria-labelledby="global-progress-title"
        className="rounded-2xl bg-accent text-white shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-5 border-b-[3px] border-b-accent-cyan"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-white">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/80">
                {currentUser ? (currentUser.roleNote ?? ROLE_LABELS[currentUser.role]) : 'Jefa de proyectos'}
              </p>
              <h1 id="global-progress-title" className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                {currentUser ? currentUser.fullName : 'Avance global'}
              </h1>
              <p className="mt-1 text-xs text-white/80 tabular-nums">
                {currentUser
                  ? `${currentUser.email} · Último acceso: ${formatDateTime(currentUser.lastAccessAt)}`
                  : 'Avance global de proyectos activos'}
              </p>
            </div>
          </div>

          <Link
            to="/app/revision"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-surface px-4 text-sm font-semibold text-accent hover:bg-accent-tint active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm whitespace-nowrap shrink-0"
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Por revisar ({data.pendingReviews.length})</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        {/* Bloque blanco destacado de avance global */}
        <div className="rounded-xl bg-surface text-ink p-4 sm:p-5 space-y-2.5 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                Avance global de proyectos activos
              </p>
              <p className="text-xs text-ink-secondary tabular-nums mt-0.5">
                <span className="font-semibold text-ink">{data.globalApproved}</span> aprobados de{' '}
                <span className="font-semibold text-ink">{data.globalApplicable}</span> documentos obligatorios aplicables.
              </p>
            </div>
            <span className="text-3xl sm:text-4xl font-bold tracking-tight text-accent tabular-nums">
              {data.globalPercentage}%
            </span>
          </div>
          <ProjectProgressBar
            value={data.globalPercentage}
            label="Porcentaje de avance global"
            variant="detailed"
            showCallout={false}
          />
        </div>
      </section>

      {/* KPI Strip de 4 tarjetas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Link
          to="/app/proyectos?estado=activo"
          className="group min-h-[92px] rounded-xl border border-line border-t-[3px] border-t-accent bg-surface p-4 flex flex-col justify-between shadow-[var(--shadow-card)] hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
            <FolderKanban className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
            <span>Activos</span>
          </div>
          <span className="text-3xl font-bold leading-none text-ink tabular-nums">{data.activeCount}</span>
        </Link>

        <Link
          to="/app/proyectos?estado=en_pausa"
          className="group min-h-[92px] rounded-xl border border-line border-t-[3px] border-t-warn bg-surface p-4 flex flex-col justify-between shadow-[var(--shadow-card)] hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
            <PauseCircle className="h-4 w-4 text-warn shrink-0" aria-hidden="true" />
            <span>En pausa</span>
          </div>
          <span className="text-3xl font-bold leading-none text-ink tabular-nums">{data.pausedCount}</span>
        </Link>

        <Link
          to="/app/revision"
          className="group min-h-[92px] rounded-xl border border-line border-t-[3px] border-t-orange bg-surface p-4 flex flex-col justify-between shadow-[var(--shadow-card)] hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
            <Clock className="h-4 w-4 text-orange shrink-0" aria-hidden="true" />
            <span>Por revisar</span>
          </div>
          <span className="text-3xl font-bold leading-none text-ink tabular-nums">{data.pendingReviews.length}</span>
        </Link>

        <Link
          to="/app/avisos"
          className="group min-h-[92px] rounded-xl border border-line border-t-[3px] border-t-accent-cyan bg-surface p-4 flex flex-col justify-between shadow-[var(--shadow-card)] hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
            <Bell className="h-4 w-4 text-accent-teal shrink-0" aria-hidden="true" />
            <span>No leídos</span>
          </div>
          <span className="text-3xl font-bold leading-none text-ink tabular-nums">{data.unreadNoticesCount}</span>
        </Link>
      </div>

      {/* Bento central */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Por revisar */}
        <section
          aria-labelledby="pending-review-heading"
          className="lg:col-span-7 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
        >
          <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <h2 id="pending-review-heading" className="text-sm font-semibold text-accent truncate">
                Por revisar ({data.pendingReviews.length})
              </h2>
            </div>
            <Link
              to="/app/revision"
              className="min-h-[36px] inline-flex items-center text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
            >
              Ir a Revisión
            </Link>
          </div>

          {data.pendingReviews.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-secondary">
              No hay documentos pendientes de revisión en este momento.
            </p>
          ) : (
            <ul className="divide-y divide-line flex-1">
              {data.pendingReviews.map((item) => (
                <li key={item.documentId}>
                  <Link
                    to="/app/revision"
                    className="min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-subtle/60 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{item.docTypeName}</p>
                      <p className="mt-0.5 text-xs text-ink-secondary truncate">
                        {item.projectName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                        Subido: {formatDateTime(item.uploadedAt)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold text-warn tabular-nums">
                        {item.waitingDays === 1 ? '1 día' : `${item.waitingDays} días`}
                      </p>
                      <p className="text-[11px] text-ink-muted">de espera</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Obligatorios que faltan */}
        <section
          aria-labelledby="missing-mandatory-heading"
          className="lg:col-span-5 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
        >
          <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-orange shrink-0" aria-hidden="true" />
              <h2 id="missing-mandatory-heading" className="text-sm font-semibold text-accent truncate">
                Obligatorios que faltan
              </h2>
            </div>
            <Link
              to="/app/proyectos"
              className="min-h-[36px] inline-flex items-center text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
            >
              Ver proyectos
            </Link>
          </div>

          {data.mostMissingProjects.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-secondary">
              Todos los proyectos activos tienen sus documentos obligatorios cubiertos.
            </p>
          ) : (
            <ul className="divide-y divide-line flex-1">
              {data.mostMissingProjects.map((summary) => (
                <li key={summary.project.id}>
                  <Link
                    to={`/app/proyectos/${summary.project.id}`}
                    className="min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-subtle/60 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {summary.project.name}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
                        Avance: {summary.progress.percentage}% ({summary.progress.approved}/
                        {summary.progress.applicable})
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange tabular-nums shrink-0">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {summary.progress.missing}{' '}
                      {summary.progress.missing === 1 ? 'faltante' : 'faltantes'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Avisos recientes */}
      <section
        aria-labelledby="recent-notices-heading"
        className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden"
      >
        <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
            <h2 id="recent-notices-heading" className="text-sm font-semibold text-accent truncate">
              Avisos recientes
            </h2>
          </div>
          <Link
            to="/app/avisos"
            className="min-h-[36px] inline-flex items-center text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
          >
            Ver todos
          </Link>
        </div>

        {data.recentNotices.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-secondary">
            No tienes avisos recientes.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {data.recentNotices.map((notice) => (
              <li key={notice.id}>
                <Link
                  to={notice.to}
                  className="min-h-[52px] px-4 py-3 flex items-start justify-between gap-3 hover:bg-subtle/60 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                >
                  <div className="min-w-0 flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                        notice.read ? 'bg-line-strong' : 'bg-accent'
                      }`}
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm leading-snug ${
                          notice.read ? 'text-ink-secondary font-normal' : 'text-ink font-medium'
                        }`}
                      >
                        {notice.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        {formatDateTime(notice.createdAt)} · {notice.read ? 'Leído' : 'No leído'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
