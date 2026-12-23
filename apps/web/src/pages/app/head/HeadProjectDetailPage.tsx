import { KeyboardEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Code2,
  Edit3,
  FileText,
  Info,
  RotateCcw,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import {
  ProjectDetailPayload,
  SaveProjectInput,
  addEngineerToProject,
  addProjectNote,
  changeProjectStatus,
  deleteProjectById,
  fetchProjectDetail,
  getEngineerPendingDocsCount,
  markRequirementNotApplicable,
  removeEngineerFromProject,
  restoreRequirementStatus,
  saveProject,
  updateProjectNote,
} from '../../../api/projects';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  ProjectProgressBar,
  ProjectStepProgress,
  Skeleton,
  StatusBadge,
  TextInput,
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError, DocumentStatus, ProjectStatus, UserAccount } from '../../../types';
import { formatDate, formatDateTime } from '../../../utils/format';
import { ProjectFormDrawer } from './ProjectFormDrawer';

type DetailTab = 'resumen' | 'documentos' | 'notas' | 'equipo';

const TABS: { id: DetailTab; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'documentos', label: 'Documentos' },
  { id: 'notas', label: 'Notas' },
  { id: 'equipo', label: 'Equipo' },
];

const noteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(3, 'Escribe al menos 3 caracteres.')
    .max(500, 'Máximo 500 caracteres.'),
});

type NoteFormValues = z.infer<typeof noteSchema>;

export function HeadProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session, simulationMode } = useSession();

  const [detail, setDetail] = useState<ProjectDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);

  const [activeTab, setActiveTab] = useState<DetailTab>('resumen');
  const [docStatusFilter, setDocStatusFilter] = useState<'todos' | DocumentStatus>('todos');

  // Editar proyecto
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<ApiError | null>(null);

  // Cerrar con faltantes
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [closeReason, setCloseReason] = useState('');
  const [closeReasonError, setCloseReasonError] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  // Eliminar proyecto
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Marcar como No aplica
  const [naTarget, setNaTarget] = useState<{ docTypeId: string; docTypeName: string } | null>(null);
  const [naReason, setNaReason] = useState('');
  const [naReasonError, setNaReasonError] = useState('');
  const [naSaving, setNaSaving] = useState(false);

  // Notas
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteBody, setEditingNoteBody] = useState('');
  const [editingNoteError, setEditingNoteError] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);

  // Equipo
  const [selectedEngineerToAdd, setSelectedEngineerToAdd] = useState('');
  const [teamBusy, setTeamBusy] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{
    engineer: UserAccount;
    pendingDocsCount: number;
  } | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  const {
    register: registerNote,
    handleSubmit: handleNoteSubmit,
    reset: resetNoteForm,
    watch: watchNote,
    formState: { errors: noteErrors },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: { body: '' },
  });

  const newNoteLength = (watchNote('body') ?? '').length;

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const payload = await fetchProjectDetail(id);
      setDetail(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el proyecto.', 'SUP-JEFA04', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail, simulationMode]);

  const missingRequirements = useMemo(
    () => detail?.requirements.filter((r) => r.status === 'falta') ?? [],
    [detail],
  );

  const groupedDocuments = useMemo(() => {
    if (!detail) return [];
    const filtered =
      docStatusFilter === 'todos'
        ? detail.documents
        : detail.documents.filter((d) => d.status === docStatusFilter);

    const map = new Map<string, { code: string; name: string; docs: typeof filtered }>();
    for (const doc of filtered) {
      const current = map.get(doc.categoryCode);
      if (current) {
        current.docs.push(doc);
      } else {
        map.set(doc.categoryCode, {
          code: doc.categoryCode,
          name: doc.categoryName,
          docs: [doc],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [detail, docStatusFilter]);

  const reassignCandidates = useMemo(() => {
    if (!detail || !removeTarget) return [];
    const combined = [...detail.assignedEngineers, ...detail.availableActiveEngineers];
    const unique = new Map<string, UserAccount>();
    for (const eng of combined) {
      if (eng.id !== removeTarget.engineer.id && eng.status === 'activo') {
        unique.set(eng.id, eng);
      }
    }
    return Array.from(unique.values());
  }, [detail, removeTarget]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = TABS[(index + 1) % TABS.length];
      setActiveTab(next.id);
      document.getElementById(`tab-${next.id}`)?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = TABS[(index - 1 + TABS.length) % TABS.length];
      setActiveTab(prev.id);
      document.getElementById(`tab-${prev.id}`)?.focus();
    }
  };

  const handleEditSave = async (values: SaveProjectInput) => {
    setEditSaving(true);
    setEditError(null);
    try {
      await saveProject(values);
      setEditOpen(false);
      await loadDetail();
    } catch (err) {
      setEditError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo guardar el proyecto.', 'SUP-JEFA05', 'ERROR_GUARDADO'),
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleStatusSelect = async (nextStatus: ProjectStatus) => {
    if (!detail || nextStatus === detail.project.status) return;

    if (nextStatus === 'cerrado' && missingRequirements.length > 0) {
      setCloseReason('');
      setCloseReasonError('');
      setCloseDialogOpen(true);
      return;
    }

    setStatusSaving(true);
    setActionError(null);
    try {
      await changeProjectStatus(detail.project.id, nextStatus);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cambiar el estado.', 'SUP-JEFA06', 'ERROR_ESTADO'),
      );
    } finally {
      setStatusSaving(false);
    }
  };

  const handleConfirmCloseWithMissing = async () => {
    if (!detail) return;
    if (closeReason.trim().length < 5) {
      setCloseReasonError('Escribe un motivo de al menos 5 caracteres para cerrar con faltantes.');
      return;
    }
    setStatusSaving(true);
    setActionError(null);
    try {
      await changeProjectStatus(
        detail.project.id,
        'cerrado',
        closeReason.trim(),
        missingRequirements.map((r) => r.docTypeName),
      );
      setCloseDialogOpen(false);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cerrar el proyecto.', 'SUP-JEFA07', 'ERROR_CIERRE'),
      );
    } finally {
      setStatusSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!detail) return;
    if (deleteConfirmName !== detail.project.name) return;

    setDeleting(true);
    setActionError(null);
    try {
      await deleteProjectById(detail.project.id);
      setDeleteDialogOpen(false);
      navigate('/app/proyectos', { replace: true });
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo eliminar el proyecto.', 'SUP-JEFA08', 'ERROR_ELIMINAR'),
      );
      setDeleting(false);
    }
  };

  const handleConfirmNotApplicable = async () => {
    if (!detail || !naTarget) return;
    if (naReason.trim().length < 5) {
      setNaReasonError('Indica por qué este documento no aplica (mínimo 5 caracteres).');
      return;
    }
    setNaSaving(true);
    setActionError(null);
    try {
      await markRequirementNotApplicable(detail.project.id, naTarget.docTypeId, naReason.trim());
      setNaTarget(null);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo actualizar el requisito.', 'SUP-JEFA09', 'ERROR_REQUISITO'),
      );
    } finally {
      setNaSaving(false);
    }
  };

  const handleRestoreRequirement = async (docTypeId: string) => {
    if (!detail) return;
    setNaSaving(true);
    setActionError(null);
    try {
      await restoreRequirementStatus(detail.project.id, docTypeId);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo restaurar el requisito.', 'SUP-JEFA10', 'ERROR_REQUISITO'),
      );
    } finally {
      setNaSaving(false);
    }
  };

  const onAddNote = async (values: NoteFormValues) => {
    if (!detail) return;
    setNoteSaving(true);
    setActionError(null);
    try {
      await addProjectNote(detail.project.id, values.body);
      resetNoteForm({ body: '' });
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo guardar la nota.', 'SUP-JEFA11', 'ERROR_NOTA'),
      );
    } finally {
      setNoteSaving(false);
    }
  };

  const handleSaveEditedNote = async (noteId: string) => {
    if (editingNoteBody.trim().length < 3) {
      setEditingNoteError('Escribe al menos 3 caracteres.');
      return;
    }
    setNoteSaving(true);
    setEditingNoteError('');
    setActionError(null);
    try {
      await updateProjectNote(noteId, editingNoteBody.trim());
      setEditingNoteId(null);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo actualizar la nota.', 'SUP-JEFA12', 'ERROR_NOTA'),
      );
    } finally {
      setNoteSaving(false);
    }
  };

  const handleAddEngineer = async () => {
    if (!detail || !selectedEngineerToAdd) return;
    setTeamBusy(true);
    setActionError(null);
    try {
      await addEngineerToProject(detail.project.id, selectedEngineerToAdd);
      setSelectedEngineerToAdd('');
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo asignar el ingeniero.', 'SUP-JEFA13', 'ERROR_EQUIPO'),
      );
    } finally {
      setTeamBusy(false);
    }
  };

  const handleStartRemoveEngineer = async (engineer: UserAccount) => {
    if (!detail) return;
    const pendingDocsCount = await getEngineerPendingDocsCount(detail.project.id, engineer.id);
    setReassignToId('');
    setRemoveTarget({ engineer, pendingDocsCount });
  };

  const handleConfirmRemoveEngineer = async () => {
    if (!detail || !removeTarget) return;
    setTeamBusy(true);
    setActionError(null);
    try {
      await removeEngineerFromProject(
        detail.project.id,
        removeTarget.engineer.id,
        reassignToId || undefined,
      );
      setRemoveTarget(null);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo quitar al ingeniero.', 'SUP-JEFA14', 'ERROR_EQUIPO'),
      );
    } finally {
      setTeamBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando proyecto">
        <Skeleton className="h-5 w-28" />
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/proyectos"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a Proyectos</span>
        </Link>
        <div className="rounded-xl border border-line bg-surface">
          <ErrorState
            title="No se pudo abrir el proyecto"
            message={error?.message ?? 'Proyecto no disponible.'}
            supportCode={error?.supportCode ?? 'SUP-JEFA04'}
            onRetry={loadDetail}
          />
        </div>
      </div>
    );
  }

  const { project, progress, requirements, documents, notes, assignedEngineers, availableActiveEngineers } =
    detail;
  const showZeroProgressHelp =
    progress.percentage === 0 && (assignedEngineers.length === 0 || documents.length === 0);

  return (
    <div className="space-y-4">
      <Link
        to="/app/proyectos"
        className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver a Proyectos</span>
      </Link>

      {/* Cabecera del proyecto */}
      <section className="rounded-2xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]">
        <div className="bg-accent text-white border-b-[3px] border-b-accent-cyan px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-white leading-snug">
              {project.name}
            </h1>
            <div className="rounded-lg bg-white px-2.5 py-1 shadow-xs">
              <StatusBadge status={project.status} />
            </div>
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-white/85 leading-relaxed">
            {project.description}
          </p>
        </div>
        <div className="px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[160px] sm:flex-none">
            <label htmlFor="detail-status-select" className="sr-only">
              Cambiar estado del proyecto
            </label>
            <select
              id="detail-status-select"
              value={project.status}
              disabled={statusSaving}
              onChange={(e) => void handleStatusSelect(e.target.value as ProjectStatus)}
              className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent disabled:opacity-60"
            >
              <option value="activo">Estado: Activo</option>
              <option value="en_pausa">Estado: En pausa</option>
              <option value="cerrado">Estado: Cerrado</option>
            </select>
          </div>

          <Button
            variant="secondary"
            onClick={() => {
              setEditError(null);
              setEditOpen(true);
            }}
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            <span>Editar</span>
          </Button>

          <Button
            variant="ghost"
            className="text-err hover:bg-err-surface hover:text-err"
            onClick={() => {
              setDeleteConfirmName('');
              setDeleteDialogOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Eliminar</span>
          </Button>
        </div>
        </div>
      </section>

      {actionError && (
        <ErrorState
          compact
          message={actionError.message}
          supportCode={actionError.supportCode}
        />
      )}

      {/* Pestañas */}
      <div
        role="tablist"
        aria-label="Secciones del proyecto"
        className="flex border-b border-line overflow-x-auto"
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              id={`tab-${tab.id}`}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={[
                'min-h-[44px] px-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer shrink-0',
                'focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent',
                selected
                  ? 'border-accent text-accent'
                  : 'border-transparent text-ink-secondary hover:text-ink',
              ].join(' ')}
            >
              {tab.label}
              {tab.id === 'documentos' && ` (${documents.length})`}
              {tab.id === 'notas' && ` (${notes.length})`}
              {tab.id === 'equipo' && ` (${assignedEngineers.length})`}
            </button>
          );
        })}
      </div>

      {/* PANEL: RESUMEN */}
      {activeTab === 'resumen' && (
        <div
          role="tabpanel"
          id="panel-resumen"
          aria-labelledby="tab-resumen"
          className="space-y-4"
        >
          {/* Progreso global del proyecto */}
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Avance del proyecto</h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {progress.approved} / {progress.applicable} docs
              </span>
            </div>
            <ProjectProgressBar
              value={progress.percentage}
              label="Porcentaje de avance del proyecto"
              tone={project.status === 'en_pausa' ? 'warn' : 'accent'}
              variant="detailed"
            />
            <p className="text-xs sm:text-sm text-ink-secondary tabular-nums">
              {progress.approved} aprobados de {progress.applicable} obligatorios aplicables
              {progress.notApplicable > 0 && ` (${progress.notApplicable} marcados como No aplica)`}.
            </p>

            {showZeroProgressHelp && (
              <div className="flex items-start gap-2 rounded-lg border border-line bg-subtle p-3 text-xs text-ink-secondary">
                <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Este proyecto está en 0% porque aún{' '}
                  {assignedEngineers.length === 0 && documents.length === 0
                    ? 'no tiene ingenieros asignados ni documentos cargados.'
                    : assignedEngineers.length === 0
                      ? 'no tiene ingenieros asignados. Agrega uno en la pestaña Equipo.'
                      : 'no se han cargado documentos obligatorios.'}
                </span>
              </div>
            )}

            {project.status === 'cerrado' && project.closeReason && (
              <div className="rounded-lg border border-warn-line bg-warn-surface p-3 text-xs text-warn space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Cerrado con motivo registrado
                </p>
                <p className="text-ink-secondary">{project.closeReason}</p>
              </div>
            )}
          </section>

          {/* Datos y reglas */}
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-sm font-semibold text-ink mb-3">Datos generales</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-ink-secondary">
                {project.kind === 'software' ? (
                  <Code2 className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
                )}
                <dt className="sr-only">Tipo</dt>
                <dd>{project.kind === 'software' ? 'Software' : 'Proceso'}</dd>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary tabular-nums">
                <Calendar className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
                <dt className="sr-only">Fechas</dt>
                <dd>
                  {formatDate(project.startDate)} – {formatDate(project.endDate)}
                </dd>
              </div>
              {project.kind === 'software' && (
                <div className="text-xs text-ink-secondary">
                  <dt className="inline font-medium text-ink">Tiene APIs: </dt>
                  <dd className="inline">{project.hasApis ? 'Sí' : 'No'}</dd>
                </div>
              )}
              <div className="text-xs text-ink-secondary">
                <dt className="inline font-medium text-ink">Datos personales o sensibles: </dt>
                <dd className="inline">{project.handlesPersonalData ? 'Sí' : 'No'}</dd>
              </div>
            </dl>
          </section>

          {/* Avance por fases (stepper con qué se hizo, quién y fecha) */}
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Avance por fases</h2>
              <span className="text-xs text-ink-muted">
                Desliza para ver todas las fases
              </span>
            </div>
            <ProjectStepProgress
              steps={progress.byCategory}
              label="Checklist de avance por fases del proyecto"
              variant="detailed"
              paused={project.status === 'en_pausa'}
            />
          </section>

          {/* Obligatorios */}
          <section className="rounded-xl border border-line bg-surface overflow-hidden">
            <div className="px-4 py-3.5 border-b border-line">
              <h2 className="text-sm font-semibold text-ink">
                Documentos obligatorios ({requirements.length})
              </h2>
            </div>
            <ul className="divide-y divide-line">
              {requirements.map((req) => (
                <li key={req.docTypeId} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{req.docTypeName}</p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {req.categoryCode} · {req.categoryName}
                        {req.conditionalLabel ? ` — ${req.conditionalLabel}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={req.status} className="shrink-0 mt-0.5" />
                  </div>

                  {req.status === 'no_aplica' && req.notApplicableReason && (
                    <p className="text-xs text-ink-secondary bg-subtle rounded-md px-2.5 py-2">
                      Motivo: {req.notApplicableReason}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {req.status !== 'no_aplica' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={naSaving}
                        onClick={() => {
                          setNaReason('');
                          setNaReasonError('');
                          setNaTarget({ docTypeId: req.docTypeId, docTypeName: req.docTypeName });
                        }}
                      >
                        Marcar como No aplica
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={naSaving}
                        onClick={() => void handleRestoreRequirement(req.docTypeId)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Restaurar obligatorio</span>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* PANEL: DOCUMENTOS */}
      {activeTab === 'documentos' && (
        <div
          role="tabpanel"
          id="panel-documentos"
          aria-labelledby="tab-documentos"
          className="space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="doc-status-filter" className="text-xs font-medium text-ink-secondary">
              Filtrar por estado
            </label>
            <select
              id="doc-status-filter"
              value={docStatusFilter}
              onChange={(e) => setDocStatusFilter(e.target.value as 'todos' | DocumentStatus)}
              className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
            >
              <option value="todos">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="aprobado">Aprobado</option>
              <option value="rechazado">Rechazado</option>
            </select>
          </div>

          {groupedDocuments.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                title="No hay documentos para mostrar"
                description={
                  documents.length === 0
                    ? 'Cuando los ingenieros carguen archivos o enlaces, aparecerán agrupados por categoría.'
                    : 'Cambia el filtro de estado para ver otros documentos.'
                }
              />
            </div>
          ) : (
            <div className="space-y-4">
              {groupedDocuments.map((group) => (
                <section
                  key={group.code}
                  className="rounded-xl border border-line bg-surface overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-line bg-subtle/50">
                    <h2 className="text-xs font-semibold text-ink uppercase tracking-wide">
                      {group.code} · {group.name}
                    </h2>
                  </div>
                  <ul className="divide-y divide-line">
                    {group.docs.map((doc) => (
                      <li key={doc.id}>
                        <Link
                          to={`/app/documentos/${doc.id}`}
                          className="block p-4 space-y-1.5 hover:bg-subtle/60 transition-colors"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink">{doc.docTypeName}</p>
                              <p className="mt-0.5 text-[11px] font-mono text-ink-secondary break-all">
                                {doc.systemName}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <StatusBadge status={doc.status} />
                              {doc.correctionRequested && (
                                <StatusBadge status="correccion_pedida" />
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-ink-muted tabular-nums">
                            v{doc.version} · {formatDate(doc.uploadedAt)} · {doc.uploadedByName}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PANEL: NOTAS */}
      {activeTab === 'notas' && (
        <div
          role="tabpanel"
          id="panel-notas"
          aria-labelledby="tab-notas"
          className="space-y-4"
        >
          <form
            onSubmit={handleNoteSubmit(onAddNote)}
            noValidate
            className="rounded-xl border border-line bg-surface p-4 space-y-3"
          >
            <FormField
              label="Nueva nota del proyecto"
              htmlFor="new-note-body"
              error={noteErrors.body?.message}
            >
              <textarea
                id="new-note-body"
                rows={3}
                maxLength={500}
                placeholder="Registra acuerdos, riesgos o indicaciones para el seguimiento."
                aria-invalid={Boolean(noteErrors.body) || undefined}
                className={[
                  'w-full rounded-lg border bg-surface px-3 py-2.5 text-sm text-ink leading-relaxed',
                  'placeholder:text-ink-muted/80 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent',
                  noteErrors.body ? 'border-err focus-visible:outline-err' : 'border-line-strong',
                ].join(' ')}
                {...registerNote('body')}
              />
            </FormField>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-ink-muted tabular-nums">
                {newNoteLength} / 500 caracteres · Solo texto
              </span>
              <Button type="submit" variant="primary" loading={noteSaving}>
                Agregar nota
              </Button>
            </div>
          </form>

          {notes.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                title="Aún no hay notas"
                description="Agrega la primera nota para dejar contexto del avance o de las revisiones."
              />
            </div>
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => {
                const isOwnNote = note.authorId === session?.user.id;
                const isEditingThis = editingNoteId === note.id;

                return (
                  <li
                    key={note.id}
                    className="rounded-xl border border-line bg-surface p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs text-ink-secondary">
                        <span className="font-semibold text-ink">{note.authorName}</span> ·{' '}
                        <span className="tabular-nums">{formatDateTime(note.updatedAt)}</span>
                      </div>
                      {isOwnNote && !isEditingThis && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setEditingNoteBody(note.body);
                            setEditingNoteError('');
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          maxLength={500}
                          value={editingNoteBody}
                          onChange={(e) => setEditingNoteBody(e.target.value)}
                          aria-label="Editar texto de la nota"
                          className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                        />
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {editingNoteBody.length} / 500 caracteres
                        </p>
                        {editingNoteError && (
                          <p role="alert" className="text-xs text-err">
                            {editingNoteError}
                          </p>
                        )}
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={noteSaving}
                            onClick={() => setEditingNoteId(null)}
                          >
                            Cancelar
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            loading={noteSaving}
                            onClick={() => void handleSaveEditedNote(note.id)}
                          >
                            Guardar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
                        {note.body}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* PANEL: EQUIPO */}
      {activeTab === 'equipo' && (
        <div
          role="tabpanel"
          id="panel-equipo"
          aria-labelledby="tab-equipo"
          className="space-y-4"
        >
          {/* Asignar ingeniero */}
          <section className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Agregar ingeniero activo</h2>
            {availableActiveEngineers.length === 0 ? (
              <p className="text-xs text-ink-secondary">
                No hay más ingenieros activos disponibles para asignar en este proyecto.
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="add-engineer-select" className="sr-only">
                  Seleccionar ingeniero activo
                </label>
                <select
                  id="add-engineer-select"
                  value={selectedEngineerToAdd}
                  onChange={(e) => setSelectedEngineerToAdd(e.target.value)}
                  className="flex-1 min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                >
                  <option value="">Selecciona un ingeniero...</option>
                  {availableActiveEngineers.map((eng) => (
                    <option key={eng.id} value={eng.id}>
                      {eng.fullName} ({eng.email})
                    </option>
                  ))}
                </select>
                <Button
                  variant="primary"
                  disabled={!selectedEngineerToAdd || teamBusy}
                  loading={teamBusy}
                  onClick={() => void handleAddEngineer()}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Asignar</span>
                </Button>
              </div>
            )}
          </section>

          {/* Ingenieros asignados */}
          <section className="rounded-xl border border-line bg-surface overflow-hidden">
            <div className="px-4 py-3.5 border-b border-line">
              <h2 className="text-sm font-semibold text-ink">
                Ingenieros asignados ({assignedEngineers.length})
              </h2>
            </div>

            {assignedEngineers.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-secondary">
                Aún no hay ingenieros asignados a este proyecto.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {assignedEngineers.map((eng) => (
                  <li
                    key={eng.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{eng.fullName}</p>
                      <p className="text-xs text-ink-secondary truncate">{eng.email}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={teamBusy}
                      className="text-err hover:bg-err-surface hover:text-err shrink-0"
                      onClick={() => void handleStartRemoveEngineer(eng)}
                    >
                      <UserMinus className="h-4 w-4" aria-hidden="true" />
                      <span>Quitar</span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Drawer editar proyecto */}
      <ProjectFormDrawer
        open={editOpen}
        project={project}
        saving={editSaving}
        apiError={editError}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSave}
      />

      {/* Diálogo cerrar con faltantes */}
      <ConfirmDialog
        open={closeDialogOpen}
        title="Cerrar proyecto con documentos faltantes"
        description={`Este proyecto aún tiene ${missingRequirements.length} documento(s) obligatorio(s) faltante(s). Para cerrarlo, indica el motivo.`}
        confirmLabel="Cerrar proyecto"
        variant="danger"
        loading={statusSaving}
        onCancel={() => setCloseDialogOpen(false)}
        onConfirm={() => void handleConfirmCloseWithMissing()}
      >
        <div className="space-y-3">
          <ul className="max-h-36 overflow-y-auto rounded-lg border border-line bg-subtle p-3 space-y-1 text-xs text-ink-secondary list-disc list-inside">
            {missingRequirements.map((req) => (
              <li key={req.docTypeId}>{req.docTypeName}</li>
            ))}
          </ul>
          <FormField
            label="Motivo de cierre"
            htmlFor="close-project-reason"
            required
            error={closeReasonError}
          >
            <textarea
              id="close-project-reason"
              rows={3}
              value={closeReason}
              onChange={(e) => {
                setCloseReason(e.target.value);
                if (closeReasonError) setCloseReasonError('');
              }}
              placeholder="Explica por qué se cierra el proyecto con faltantes."
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
            />
          </FormField>
        </div>
      </ConfirmDialog>

      {/* Diálogo eliminar proyecto (confirmar escribiendo nombre exacto) */}
      <ConfirmDialog
        open={deleteDialogOpen}
        title="Eliminar proyecto"
        description={`Esta acción eliminará «${project.name}» junto con sus documentos y notas. Escribe el nombre exacto del proyecto para confirmar.`}
        confirmLabel="Eliminar definitivamente"
        variant="danger"
        loading={deleting}
        confirmDisabled={deleteConfirmName !== project.name}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      >
        <FormField label="Nombre exacto del proyecto" htmlFor="delete-confirm-name">
          <TextInput
            id="delete-confirm-name"
            value={deleteConfirmName}
            onChange={(e) => setDeleteConfirmName(e.target.value)}
            placeholder={project.name}
          />
          {deleteConfirmName.length > 0 && deleteConfirmName !== project.name && (
            <p className="mt-1 text-xs text-err">El nombre no coincide exactamente.</p>
          )}
        </FormField>
      </ConfirmDialog>

      {/* Diálogo marcar como No aplica */}
      <ConfirmDialog
        open={Boolean(naTarget)}
        title="Marcar documento como No aplica"
        description={`«${naTarget?.docTypeName ?? ''}» saldrá del cálculo de avance del proyecto.`}
        confirmLabel="Confirmar No aplica"
        loading={naSaving}
        auditNotice=""
        onCancel={() => setNaTarget(null)}
        onConfirm={() => void handleConfirmNotApplicable()}
      >
        <FormField
          label="Motivo escrito"
          htmlFor="na-reason-input"
          required
          error={naReasonError}
        >
          <textarea
            id="na-reason-input"
            rows={3}
            value={naReason}
            onChange={(e) => {
              setNaReason(e.target.value);
              if (naReasonError) setNaReasonError('');
            }}
            placeholder="Explica por qué este documento no aplica al proyecto."
            className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </FormField>
      </ConfirmDialog>

      {/* Diálogo quitar ingeniero (ofrece reasignar pendientes) */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={`Quitar a ${removeTarget?.engineer.fullName ?? ''}`}
        description={
          removeTarget && removeTarget.pendingDocsCount > 0
            ? `Tiene ${removeTarget.pendingDocsCount} documento(s) pendiente(s) en este proyecto. Puedes reasignarlos antes de quitarlo.`
            : 'Esta persona dejará de estar asignada al proyecto.'
        }
        confirmLabel="Quitar del proyecto"
        variant="danger"
        loading={teamBusy}
        auditNotice=""
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => void handleConfirmRemoveEngineer()}
      >
        {removeTarget && removeTarget.pendingDocsCount > 0 && (
          <FormField
            label="Reasignar documentos pendientes a"
            htmlFor="reassign-engineer-select"
            hint={
              reassignCandidates.length === 0
                ? 'No hay otro ingeniero activo disponible para reasignar.'
                : 'Opcional: elige otro ingeniero activo.'
            }
          >
            <select
              id="reassign-engineer-select"
              value={reassignToId}
              disabled={reassignCandidates.length === 0}
              onChange={(e) => setReassignToId(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent disabled:opacity-60"
            >
              <option value="">No reasignar por ahora</option>
              {reassignCandidates.map((cand) => (
                <option key={cand.id} value={cand.id}>
                  {cand.fullName}
                </option>
              ))}
            </select>
          </FormField>
        )}
      </ConfirmDialog>
    </div>
  );
}
