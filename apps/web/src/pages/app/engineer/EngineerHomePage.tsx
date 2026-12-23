import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FolderKanban,
  History,
  Upload,
  UserCircle,
  XCircle,
} from 'lucide-react';
import { EngineerHomePayload, fetchEngineerHome } from '../../../api/engineer';
import {
  Button,
  EmptyState,
  ErrorState,
  ProjectStepProgress,
  Skeleton,
  StatusBadge,
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError, ROLE_LABELS } from '../../../types';
import { formatDateTime } from '../../../utils/format';

export function EngineerHomePage() {
  const navigate = useNavigate();
  const { session, simulationMode } = useSession();

  const [data, setData] = useState<EngineerHomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchEngineerHome();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar tu inicio.', 'SUP-ING01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHome();
  }, [loadHome, simulationMode]);

  const user = session?.user;

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando qué sigue">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudo cargar Qué sigue"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={loadHome}
        />
      </div>
    );
  }

  const hasProjects = (data?.projects.length ?? 0) > 0;

  const missingByCategory = (() => {
    if (!data) return [];
    const map = new Map<
      string,
      { code: string; name: string; items: typeof data.missingMandatory }
    >();
    for (const item of data.missingMandatory) {
      const existing = map.get(item.categoryCode);
      if (existing) existing.items.push(item);
      else {
        map.set(item.categoryCode, {
          code: item.categoryCode,
          name: item.categoryName,
          items: [item],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));
  })();

  const allClear =
    hasProjects &&
    Boolean(data) &&
    data!.actionRequired.length === 0 &&
    data!.missingMandatory.length === 0 &&
    data!.pendingDocs.length === 0;

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Hero corporativo unificado (perfil + acción principal solo si tiene proyectos) */}
      <section
        aria-label="Perfil y acción principal"
        className="rounded-2xl bg-accent text-white shadow-[var(--shadow-card)] p-5 sm:p-6 border-b-[3px] border-b-accent-cyan"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-white">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/80">
                {user ? (user.roleNote ?? ROLE_LABELS[user.role]) : 'Ingeniero'}
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                {user ? user.fullName : 'Qué sigue'}
              </h1>
              <p className="mt-1 text-xs text-white/80 tabular-nums">
                {user
                  ? `${user.email} · Último acceso: ${formatDateTime(user.lastAccessAt)}`
                  : 'Tus pendientes y proyectos asignados.'}
              </p>
            </div>
          </div>

          {hasProjects ? (
            <Link
              to="/app/subir"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-surface px-4 text-sm font-semibold text-accent hover:bg-accent-tint active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Subir documento</span>
            </Link>
          ) : (
            <Link
              to="/app/proyectos"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderKanban className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ver mis proyectos</span>
            </Link>
          )}
        </div>
      </section>

      {/* KPI Strip de 4 tarjetas */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-xl border border-line border-t-[3px] border-t-err bg-surface p-4 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-err shrink-0" aria-hidden="true" />
              <span>Requiere acción</span>
            </p>
            <p className="mt-2.5 text-3xl font-bold leading-none text-ink tabular-nums">
              {data.actionRequired.length}
            </p>
          </div>
          <div className="rounded-xl border border-line border-t-[3px] border-t-orange bg-surface p-4 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
              <Upload className="h-3.5 w-3.5 text-orange shrink-0" aria-hidden="true" />
              <span>Faltantes</span>
            </p>
            <p className="mt-2.5 text-3xl font-bold leading-none text-ink tabular-nums">
              {data.missingMandatory.length}
            </p>
          </div>
          <div className="rounded-xl border border-line border-t-[3px] border-t-warn bg-surface p-4 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-warn shrink-0" aria-hidden="true" />
              <span>En revisión</span>
            </p>
            <p className="mt-2.5 text-3xl font-bold leading-none text-ink tabular-nums">
              {data.pendingDocs.length}
            </p>
          </div>
          <Link
            to="/app/proyectos"
            className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface p-4 shadow-[var(--shadow-card)] hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            <p className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
              <FolderKanban className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>Mis proyectos</span>
            </p>
            <p className="mt-2.5 text-3xl font-bold leading-none text-ink tabular-nums">
              {data.projects.length}
            </p>
          </Link>
        </div>
      )}

      {!data || data.projects.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <EmptyState
            icon={<FolderKanban className="h-5 w-5 text-accent" aria-hidden="true" />}
            title="Aún no tienes proyectos asignados"
            description="Cuando tu Jefa te asigne a un proyecto, verás aquí tus entregables por categoría y podrás subir documentos."
            actionLabel="Ir a Mis proyectos"
            onAction={() => navigate('/app/proyectos')}
          />
        </div>
      ) : allClear ? (
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5 text-ok" aria-hidden="true" />}
            title="Estás al día."
            description="No tienes correcciones pendientes, documentos rechazados ni obligatorios faltantes."
            actionLabel="Ver mis proyectos"
            onAction={() => navigate('/app/proyectos')}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Requiere acción */}
          <section
            aria-labelledby="eng-action-heading"
            className="lg:col-span-6 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
          >
            <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-err shrink-0" aria-hidden="true" />
              <h2 id="eng-action-heading" className="text-sm font-semibold text-accent">
                Requiere acción ({data.actionRequired.length})
              </h2>
            </div>
            {data.actionRequired.length === 0 ? (
              <p className="px-4 py-5 text-sm text-ink-secondary">
                No tienes correcciones ni documentos rechazados.
              </p>
            ) : (
              <ul className="divide-y divide-line flex-1">
                {data.actionRequired.map((item) => (
                  <li key={item.docId} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <StatusBadge status={item.kind} />
                        <p className="mt-1 text-sm font-semibold text-ink">{item.docTypeName}</p>
                        <p className="text-xs text-ink-secondary">{item.projectName}</p>
                      </div>
                      {item.kind === 'rechazado' ? (
                        <XCircle className="h-4 w-4 text-err shrink-0 mt-1" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-orange shrink-0 mt-1" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-ink bg-subtle rounded-lg px-3 py-2 leading-relaxed">
                      {item.reason}
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        {formatDateTime(item.actionAt)}
                      </span>
                      <Button
                        variant="primary"
                        size="sm"
                        className="min-h-[44px]"
                        onClick={() =>
                          navigate(
                            `/app/subir?proyecto=${item.projectId}&categoria=${item.categoryCode}&tipo=${item.docTypeId}`,
                          )
                        }
                      >
                        Atender
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Obligatorios que faltan + pendientes */}
          <div className="lg:col-span-6 space-y-5">
            <section
              aria-labelledby="eng-missing-heading"
              className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden"
            >
              <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                  <h2 id="eng-missing-heading" className="text-sm font-semibold text-accent">
                    Obligatorios por categoría ({data.missingMandatory.length})
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                  {missingByCategory.length} {missingByCategory.length === 1 ? 'categoría' : 'categorías'}
                </span>
              </div>
              {missingByCategory.length === 0 ? (
                <p className="px-4 py-5 text-sm text-ink-secondary">
                  Ya cargaste todos los documentos obligatorios de tus proyectos.
                </p>
              ) : (
                <div className="p-3.5 space-y-3.5 bg-canvas/55">
                  {missingByCategory.map((group) => (
                    <div
                      key={group.code}
                      className="rounded-xl border border-accent-line/80 bg-surface overflow-hidden shadow-2xs"
                    >
                      <div className="px-3.5 py-2.5 bg-accent-tint/55 border-b border-accent-line/60 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded bg-accent px-1.5 font-mono text-[11px] font-bold text-white shrink-0">
                            {group.code}
                          </span>
                          <span className="text-xs font-semibold text-accent truncate">
                            {group.name}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-ink-secondary tabular-nums shrink-0">
                          {group.items.length} {group.items.length === 1 ? 'pendiente' : 'pendientes'}
                        </span>
                      </div>
                      <ul className="divide-y divide-line">
                        {group.items.map((item) => (
                          <li
                            key={`${item.projectId}-${item.docTypeId}`}
                            className="px-3.5 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink">{item.docTypeName}</p>
                              <p className="text-xs text-ink-secondary truncate">
                                {item.projectName}
                              </p>
                              <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                                Actualizado: {formatDateTime(item.updatedAt)}
                              </p>
                            </div>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="min-h-[44px] shrink-0"
                              onClick={() =>
                                navigate(
                                  `/app/subir?proyecto=${item.projectId}&categoria=${item.categoryCode}&tipo=${item.docTypeId}`,
                                )
                              }
                            >
                              Subir
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section
              aria-labelledby="eng-pending-heading"
              className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden"
            >
              <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center gap-2">
                <Clock className="h-4 w-4 text-warn shrink-0" aria-hidden="true" />
                <h2 id="eng-pending-heading" className="text-sm font-semibold text-accent">
                  Pendientes de revisión ({data.pendingDocs.length})
                </h2>
              </div>
              {data.pendingDocs.length === 0 ? (
                <p className="px-4 py-5 text-sm text-ink-secondary">
                  No tienes documentos esperando revisión.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.pendingDocs.map((doc) => (
                    <li key={doc.id}>
                      <Link
                        to={`/app/proyectos/${doc.projectId}`}
                        className="p-4 flex items-start justify-between gap-3 hover:bg-subtle/60 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">{doc.docTypeName}</p>
                          <p className="text-[11px] font-mono text-ink-secondary break-all">
                            {doc.systemName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                            Enviado: {formatDateTime(doc.uploadedAt)}
                          </p>
                        </div>
                        <StatusBadge status="pendiente" className="shrink-0 mt-0.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Mis proyectos con stepper de fases */}
      {data && data.projects.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-accent flex items-center gap-1.5">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              <span>Mis proyectos</span>
            </h2>
            <Link
              to="/app/proyectos"
              className="min-h-[36px] inline-flex items-center text-xs font-semibold text-accent hover:underline"
            >
              Ver todos
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.projects.map(({ project, progress }) => (
              <Link
                key={project.id}
                to={`/app/proyectos/${project.id}`}
                className="rounded-xl border border-line bg-surface p-4 space-y-3 shadow-[var(--shadow-card)] hover:border-accent-line hover:-translate-y-0.5 transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{project.name}</p>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      {progress.approved}/{progress.applicable} aprobados · {progress.percentage}%
                    </p>
                  </div>
                  <StatusBadge status={project.status} className="shrink-0" />
                </div>
                <ProjectStepProgress
                  steps={progress.byCategory}
                  label={`Fases de ${project.name}`}
                  variant="card"
                  paused={project.status === 'en_pausa'}
                  lastActivity={progress.lastActivity}
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Actividad reciente y avisos en 2 columnas en escritorio */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {data.recentActions.length > 0 && (
            <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
              <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center gap-2">
                <History className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-accent">Últimas acciones</h2>
              </div>
              <ul className="divide-y divide-line">
                {data.recentActions.map((entry) => (
                  <li key={entry.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink">{entry.action}</p>
                      <p className="text-[11px] text-ink-secondary font-mono truncate">
                        {entry.target}
                      </p>
                    </div>
                    <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
            <div className="px-4 py-3.5 bg-subtle/75 border-b border-line flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-accent">Avisos recientes</h2>
              </div>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {data.unreadNoticesCount} no leído{data.unreadNoticesCount === 1 ? '' : 's'}
              </span>
            </div>
            {data.notices.length === 0 ? (
              <p className="px-4 py-5 text-sm text-ink-secondary">Sin avisos recientes.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.notices.slice(0, 4).map((notice) => (
                  <li key={notice.id}>
                    <Link
                      to={notice.to}
                      className="p-4 flex items-start justify-between gap-3 hover:bg-subtle/60 transition-colors"
                    >
                      <div className="min-w-0 flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                            notice.read ? 'bg-line-strong' : 'bg-accent'
                          }`}
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-xs sm:text-sm leading-snug ${
                              notice.read ? 'text-ink-secondary' : 'text-ink font-medium'
                            }`}
                          >
                            {notice.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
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
      )}
    </div>
  );
}
