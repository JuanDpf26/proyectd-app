import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Clock, FolderKanban, Upload, XCircle } from 'lucide-react';
import { TrackingPayload, fetchEngineerTracking } from '../../../api/headOps';
import { EmptyState, ErrorState, PageBanner, Skeleton } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';

export function HeadTrackingPage() {
  const { simulationMode } = useSession();

  const [data, setData] = useState<TrackingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [projectFilter, setProjectFilter] = useState('todos');

  const loadTracking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchEngineerTracking();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el seguimiento.', 'SUP-SEG01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTracking();
  }, [loadTracking, simulationMode]);

  const filteredEngineers = useMemo(() => {
    if (!data) return [];
    if (projectFilter === 'todos') return data.engineers;
    return data.engineers
      .filter((eng) => eng.assignedProjects.some((p) => p.id === projectFilter))
      .map((eng) => ({
        ...eng,
        pendingDocs: eng.pendingDocs.filter((d) => d.projectId === projectFilter),
      }))
      .sort((a, b) => b.pendingDocs.length - a.pendingDocs.length || a.fullName.localeCompare(b.fullName));
  }, [data, projectFilter]);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando seguimiento">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-11 w-full sm:w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudo cargar el seguimiento"
          message={error?.message ?? 'Error inesperado.'}
          supportCode={error?.supportCode ?? 'SUP-SEG01'}
          onRetry={loadTracking}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Equipo"
        title="Seguimiento"
        subtitle="Carga de trabajo ordenada por documentos pendientes para equilibrar asignaciones."
        icon={<Activity className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <div className="w-full sm:w-64">
            <label htmlFor="tracking-project-filter" className="sr-only">
              Filtrar por proyecto
            </label>
            <select
              id="tracking-project-filter"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-white/25 bg-white px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-cyan"
            >
              <option value="todos">Proyecto: Todos</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {filteredEngineers.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="Sin ingenieros para mostrar"
            description="Cambia el filtro de proyecto o asigna ingenieros desde el detalle de cada proyecto."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredEngineers.map((eng) => (
            <section
              key={eng.id}
              className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink truncate">{eng.fullName}</h2>
                  <p className="text-xs text-ink-secondary truncate">{eng.email}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-warn tabular-nums shrink-0">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {eng.pendingDocs.length} pendiente{eng.pendingDocs.length === 1 ? '' : 's'}
                </span>
              </div>

              {/* Métricas */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                <div className="rounded-lg bg-subtle px-2 py-2.5">
                  <p className="text-lg font-semibold text-ink tabular-nums">{eng.uploadedCount}</p>
                  <p className="text-[11px] text-ink-secondary flex items-center justify-center gap-1">
                    <Upload className="h-3 w-3" aria-hidden="true" />
                    Subidos
                  </p>
                </div>
                <div className="rounded-lg bg-subtle px-2 py-2.5">
                  <p className="text-lg font-semibold text-ok tabular-nums">{eng.approvedCount}</p>
                  <p className="text-[11px] text-ink-secondary flex items-center justify-center gap-1">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Aprob.
                  </p>
                </div>
                <div className="rounded-lg bg-subtle px-2 py-2.5">
                  <p className="text-lg font-semibold text-err tabular-nums">{eng.rejectedCount}</p>
                  <p className="text-[11px] text-ink-secondary flex items-center justify-center gap-1">
                    <XCircle className="h-3 w-3" aria-hidden="true" />
                    Rech.
                  </p>
                </div>
                <div className="rounded-lg bg-subtle px-2 py-2.5">
                  <p className="text-lg font-semibold text-warn tabular-nums">{eng.pendingCount}</p>
                  <p className="text-[11px] text-ink-secondary flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Pend.
                  </p>
                </div>
                <div className="rounded-lg bg-subtle px-2 py-2.5 col-span-2 sm:col-span-1">
                  <p className="text-lg font-semibold text-ink tabular-nums">
                    {eng.avgReviewHours > 0 ? `${eng.avgReviewHours} h` : '—'}
                  </p>
                  <p className="text-[11px] text-ink-secondary">T. medio</p>
                </div>
              </div>

              {/* Proyectos asignados */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <FolderKanban className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <span>Proyectos asignados</span>
                </h3>
                <ul className="space-y-1">
                  {eng.assignedProjects.map((proj) => (
                    <li key={proj.id}>
                      <Link
                        to={`/app/proyectos/${proj.id}`}
                        className="text-xs text-accent hover:text-accent-hover underline-offset-2 hover:underline"
                      >
                        {proj.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pendientes */}
              <div className="pt-3 border-t border-line space-y-2">
                <h3 className="text-xs font-semibold text-ink">
                  Documentos pendientes ({eng.pendingDocs.length})
                </h3>
                {eng.pendingDocs.length === 0 ? (
                  <p className="text-xs text-ink-muted">Sin documentos pendientes por revisar.</p>
                ) : (
                  <ul className="divide-y divide-line rounded-lg border border-line">
                    {eng.pendingDocs.map((doc) => (
                      <li key={doc.id}>
                        <Link
                          to="/app/revision"
                          className="min-h-[44px] px-3 py-2 flex items-center justify-between gap-2 hover:bg-subtle/60 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-ink truncate">
                              {doc.docTypeName}
                            </p>
                            <p className="text-[11px] text-ink-secondary truncate">
                              {doc.projectName}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-warn tabular-nums shrink-0">
                            {doc.waitingDays} d
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
