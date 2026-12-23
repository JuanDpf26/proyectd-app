import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Code2,
  FileText,
  FolderKanban,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import {
  ProjectSummaryItem,
  SaveProjectInput,
  fetchProjectsList,
  saveProject,
} from '../../../api/projects';
import {
  Button,
  EmptyState,
  ErrorState,
  PageBanner,
  ProjectStepProgress,
  Skeleton,
  StatusBadge,
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError, ProjectStatus } from '../../../types';
import { formatDate, normalizeText } from '../../../utils/format';
import { ProjectFormDrawer } from './ProjectFormDrawer';

type StatusFilter = 'todos' | ProjectStatus;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'activo', label: 'Activo' },
  { value: 'en_pausa', label: 'En pausa' },
  { value: 'cerrado', label: 'Cerrado' },
];

function isValidStatusFilter(val: string | null): val is StatusFilter {
  return val === 'todos' || val === 'activo' || val === 'en_pausa' || val === 'cerrado';
}

export function HeadProjectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { simulationMode } = useSession();

  const initialStatus = searchParams.get('estado');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    isValidStatusFilter(initialStatus) ? initialStatus : 'todos',
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [items, setItems] = useState<ProjectSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<ApiError | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchProjectsList();
      setItems(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar la lista de proyectos.', 'SUP-JEFA02', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects, simulationMode]);

  useEffect(() => {
    const param = searchParams.get('estado');
    if (isValidStatusFilter(param)) {
      setStatusFilter(param);
    }
  }, [searchParams]);

  const handleStatusChange = (next: StatusFilter) => {
    setStatusFilter(next);
    if (next === 'todos') {
      searchParams.delete('estado');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ estado: next }, { replace: true });
    }
  };

  const filteredItems = useMemo(() => {
    const normalizedQuery = normalizeText(searchQuery);
    return items.filter((item) => {
      if (statusFilter !== 'todos' && item.project.status !== statusFilter) {
        return false;
      }
      if (normalizedQuery && !normalizeText(item.project.name).includes(normalizedQuery)) {
        return false;
      }
      return true;
    });
  }, [items, statusFilter, searchQuery]);

  const handleCreateSubmit = async (values: SaveProjectInput) => {
    setSaving(true);
    setFormError(null);
    try {
      const created = await saveProject(values);
      setDrawerOpen(false);
      navigate(`/app/proyectos/${created.id}`);
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo crear el proyecto.', 'SUP-JEFA03', 'ERROR_GUARDADO'),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Encabezado siempre visible con Nuevo proyecto */}
      <PageBanner
        eyebrow="Portafolio"
        title="Proyectos"
        subtitle="Control de avance documental y obligatorios por proyecto."
        icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              setFormError(null);
              setDrawerOpen(true);
            }}
            className="w-full sm:w-auto min-h-[44px] bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo proyecto</span>
          </Button>
        }
      />

      {/* Búsqueda y filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar proyecto por nombre"
            aria-label="Buscar proyecto por nombre"
            className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>

        <div className="sm:w-44">
          <label htmlFor="projects-status-filter" className="sr-only">
            Filtrar por estado
          </label>
          <select
            id="projects-status-filter"
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value as StatusFilter)}
            className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Estado: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Estados de datos */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true" aria-label="Cargando proyectos">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-line bg-surface p-4 space-y-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-2.5 w-full" />
              <Skeleton className="h-3.5 w-40" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-line bg-surface">
          <ErrorState
            title="No se pudieron cargar los proyectos"
            message={error.message}
            supportCode={error.supportCode}
            onRetry={loadProjects}
          />
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="Aún no hay proyectos. Crea el primero."
            description="Registra un proyecto de software o de proceso para activar su estructura estándar de documentos."
            actionLabel="Nuevo proyecto"
            onAction={() => {
              setFormError(null);
              setDrawerOpen(true);
            }}
          />
        </div>
      )}

      {!loading && !error && items.length > 0 && filteredItems.length === 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="Sin resultados para tu búsqueda"
            description="Cambia el nombre buscado o selecciona otro filtro de estado."
            actionLabel="Limpiar filtros"
            onAction={() => {
              setSearchQuery('');
              handleStatusChange('todos');
            }}
          />
        </div>
      )}

      {!loading && !error && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredItems.map(({ project, progress, engineersCount }) => (
            <Link
              key={project.id}
              to={`/app/proyectos/${project.id}`}
              className="group rounded-xl border border-line bg-surface p-4 flex flex-col gap-3 shadow-[var(--shadow-card)] hover:border-accent/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink group-hover:text-accent transition-colors leading-snug">
                    {project.name}
                  </h2>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                    {project.kind === 'software' ? (
                      <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{project.kind === 'software' ? 'Software' : 'Proceso'}</span>
                  </div>
                </div>
                <StatusBadge status={project.status} className="shrink-0 mt-0.5" />
              </div>

              {/* Progreso por fases y última acción */}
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

              {/* Fechas y equipo */}
              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                  <span>
                    {formatDate(project.startDate)} – {formatDate(project.endDate)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users className="h-3.5 w-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                  <span>
                    {engineersCount} {engineersCount === 1 ? 'ingeniero' : 'ingenieros'}
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <ProjectFormDrawer
        open={drawerOpen}
        saving={saving}
        apiError={formError}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleCreateSubmit}
      />
    </div>
  );
}
