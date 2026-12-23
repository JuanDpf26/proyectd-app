import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Code2, FileText, FolderKanban } from 'lucide-react';
import { EngineerProjectCard, fetchEngineerProjects } from '../../../api/engineer';
import { EmptyState, ErrorState, PageBanner, ProjectStepProgress, Skeleton, StatusBadge } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate, formatDateTime } from '../../../utils/format';

export function EngineerProjectsPage() {
  const { simulationMode } = useSession();

  const [cards, setCards] = useState<EngineerProjectCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchEngineerProjects();
      setCards(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudieron cargar tus proyectos.', 'SUP-ING02', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects, simulationMode]);

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Portafolio"
        title="Mis proyectos"
        subtitle="Solo ves los proyectos donde estás asignado."
        icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
        compact
      />

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true" aria-label="Cargando proyectos">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-line bg-surface">
          <ErrorState
            title="No se pudieron cargar tus proyectos"
            message={error.message}
            supportCode={error.supportCode}
            onRetry={loadProjects}
          />
        </div>
      )}

      {!loading && !error && cards.length === 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="Aún no tienes proyectos asignados"
            description="Cuando tu Jefa te asigne a un proyecto, aparecerá listado aquí."
          />
        </div>
      )}

      {!loading && !error && cards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cards.map(({ project, progress }) => (
            <Link
              key={project.id}
              to={`/app/proyectos/${project.id}`}
              className="group rounded-xl border border-line bg-surface p-4 flex flex-col gap-3 shadow-[var(--shadow-card)] hover:border-accent/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink group-hover:text-accent transition-colors">
                    {project.name}
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                    {project.kind === 'software' ? (
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{project.kind === 'software' ? 'Software' : 'Proceso'}</span>
                  </p>
                </div>
                <StatusBadge status={project.status} className="shrink-0 mt-0.5" />
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-ink-secondary tabular-nums">
                    {progress.approved} de {progress.applicable} aprobados
                  </span>
                  <span className="text-sm font-semibold text-accent tabular-nums">
                    {progress.percentage}%
                  </span>
                </div>
                <ProjectStepProgress
                  steps={progress.byCategory}
                  label={`Fases de ${project.name}`}
                  variant="card"
                  paused={project.status === 'en_pausa'}
                  lastActivity={progress.lastActivity}
                />
              </div>

              <div className="pt-2 border-t border-line space-y-1 text-xs text-ink-secondary tabular-nums">
                <p className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                  <span>
                    {formatDate(project.startDate)} – {formatDate(project.endDate)}
                  </span>
                </p>
                <p className="text-[11px] text-ink-muted">
                  Última actualización: {formatDateTime(project.updatedAt)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
