import { KeyboardEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Code2,
  Edit3,
  FileText,
  Upload,
} from 'lucide-react';
import {
  EngineerProjectDetailPayload,
  addEngineerNote,
  fetchEngineerProjectDetail,
  proposeNotApplicable,
  updateEngineerNote,
} from '../../../api/engineer';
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
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate, formatDateTime } from '../../../utils/format';

type TabKey = 'resumen' | 'documentos' | 'notas';

const TABS: { id: TabKey; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'documentos', label: 'Documentos' },
  { id: 'notas', label: 'Notas' },
];

const noteSchema = z.object({
  body: z.string().trim().min(3, 'Escribe al menos 3 caracteres.').max(500),
});
type NoteValues = z.infer<typeof noteSchema>;

export function EngineerProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session, simulationMode } = useSession();

  const [detail, setDetail] = useState<EngineerProjectDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('resumen');

  // Proponer No aplica
  const [naTarget, setNaTarget] = useState<{ docTypeId: string; docTypeName: string } | null>(null);
  const [naReason, setNaReason] = useState('');
  const [naError, setNaError] = useState('');
  const [busy, setBusy] = useState(false);

  // Notas
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState('');
  const [editingError, setEditingError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<NoteValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: { body: '' },
  });

  const newNoteLength = (watch('body') ?? '').length;

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchEngineerProjectDetail(id);
      setDetail(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el proyecto.', 'SUP-ING03', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail, simulationMode]);

  const groupedRequirements = useMemo(() => {
    if (!detail) return [];
    const map = new Map<
      string,
      { code: string; name: string; reqs: typeof detail.requirements }
    >();
    for (const req of detail.requirements) {
      const existing = map.get(req.categoryCode);
      if (existing) existing.reqs.push(req);
      else {
        map.set(req.categoryCode, {
          code: req.categoryCode,
          name: req.categoryName,
          reqs: [req],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [detail]);

  const groupedDocuments = useMemo(() => {
    if (!detail) return [];
    const map = new Map<string, { code: string; name: string; docs: typeof detail.documents }>();
    for (const doc of detail.documents) {
      const existing = map.get(doc.categoryCode);
      if (existing) existing.docs.push(doc);
      else map.set(doc.categoryCode, { code: doc.categoryCode, name: doc.categoryName, docs: [doc] });
    }
    return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [detail]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = TABS[(idx + 1) % TABS.length];
      setActiveTab(next.id);
      document.getElementById(`eng-tab-${next.id}`)?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = TABS[(idx - 1 + TABS.length) % TABS.length];
      setActiveTab(prev.id);
      document.getElementById(`eng-tab-${prev.id}`)?.focus();
    }
  };

  const handleConfirmProposeNA = async () => {
    if (!detail || !naTarget) return;
    if (naReason.trim().length < 5) {
      setNaError('Explica por qué propones No aplica (mínimo 5 caracteres).');
      return;
    }
    setBusy(true);
    try {
      const res = await proposeNotApplicable(detail.project.id, naTarget.docTypeId, naReason.trim());
      setFeedback(
        `Propuesta "No aplica" enviada a la Jefa para «${naTarget.docTypeName}» (${formatDateTime(res.submittedAt)}).`,
      );
      setNaTarget(null);
      setNaReason('');
      setNaError('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo enviar la propuesta.', 'SUP-ING04', 'ERROR_PROPUESTA'),
      );
    } finally {
      setBusy(false);
    }
  };

  const onAddNote = handleSubmit(async (values) => {
    if (!detail) return;
    setBusy(true);
    try {
      const created = await addEngineerNote(detail.project.id, values.body);
      reset({ body: '' });
      setFeedback(`Nota registrada el ${formatDateTime(created.createdAt)}.`);
      await loadDetail();
    } finally {
      setBusy(false);
    }
  });

  const handleSaveEditedNote = async (noteId: string) => {
    if (editingBody.trim().length < 3) {
      setEditingError('Escribe al menos 3 caracteres.');
      return;
    }
    setBusy(true);
    try {
      const updated = await updateEngineerNote(noteId, editingBody.trim());
      setEditingNoteId(null);
      setEditingError('');
      setFeedback(`Nota actualizada el ${formatDateTime(updated.updatedAt)}.`);
      await loadDetail();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando proyecto">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/proyectos"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a Mis proyectos</span>
        </Link>
        <div className="rounded-xl border border-line bg-surface">
          <ErrorState
            title={error?.code === 'FORBIDDEN_403' ? 'Acceso restringido (403)' : 'No se pudo abrir el proyecto'}
            message={error?.message ?? 'Proyecto no disponible.'}
            supportCode={error?.supportCode ?? 'SUP-ING03'}
            onRetry={error?.code === 'FORBIDDEN_403' ? undefined : loadDetail}
          />
        </div>
      </div>
    );
  }

  const { project, progress, requirements, documents, notes } = detail;

  return (
    <div className="space-y-4">
      <Link
        to="/app/proyectos"
        className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-sm font-medium text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver a Mis proyectos</span>
      </Link>

      {/* Cabecera solo lectura (sin botones de editar proyecto ni equipo) */}
      <section className="rounded-2xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]">
        <div className="bg-accent text-white border-b-[3px] border-b-accent-cyan px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-white">{project.name}</h1>
            <div className="rounded-lg bg-white px-2.5 py-1 shadow-xs">
              <StatusBadge status={project.status} />
            </div>
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-white/85 leading-relaxed">{project.description}</p>
        </div>
        <div className="px-4 py-3 sm:px-5 bg-subtle/50 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            {project.kind === 'software' ? (
              <Code2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            )}
            {project.kind === 'software' ? 'Software' : 'Proceso'}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            {formatDate(project.startDate)} – {formatDate(project.endDate)}
          </span>
          <span className="text-ink-muted tabular-nums">
            Actualizado: {formatDateTime(project.updatedAt)}
          </span>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-xs sm:text-sm text-ok flex items-start gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 3 pestañas */}
      <div role="tablist" aria-label="Detalle del proyecto" className="flex border-b border-line overflow-x-auto">
        {TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`eng-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[44px] px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                selected
                  ? 'border-accent text-accent'
                  : 'border-transparent text-ink-secondary hover:text-ink'
              }`}
            >
              {tab.label}
              {tab.id === 'documentos' && ` (${documents.length})`}
              {tab.id === 'notas' && ` (${notes.length})`}
            </button>
          );
        })}
      </div>

      {/* RESUMEN */}
      {activeTab === 'resumen' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Avance global</h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {progress.approved} / {progress.applicable} docs
              </span>
            </div>
            <ProjectProgressBar
              value={progress.percentage}
              label="Porcentaje de avance global del proyecto"
              tone={project.status === 'en_pausa' ? 'warn' : 'accent'}
              variant="detailed"
            />
            <p className="text-xs text-ink-secondary tabular-nums">
              {progress.approved} aprobados de {progress.applicable} obligatorios aplicables.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4 space-y-3">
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

          <section className="space-y-3" aria-labelledby="eng-req-by-cat-heading">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 id="eng-req-by-cat-heading" className="text-sm font-semibold text-accent">
                Obligatorios por categoría ({requirements.length})
              </h2>
              <span className="text-xs text-ink-muted tabular-nums">
                {groupedRequirements.length}{' '}
                {groupedRequirements.length === 1 ? 'categoría' : 'categorías'}
              </span>
            </div>

            <div className="space-y-4">
              {groupedRequirements.map((group) => {
                const approvedCount = group.reqs.filter((r) => r.status === 'aprobado').length;
                const naCount = group.reqs.filter((r) => r.status === 'no_aplica').length;
                const applicableCount = group.reqs.length - naCount;
                return (
                  <section
                    key={group.code}
                    className="rounded-xl border border-accent-line/85 bg-surface shadow-[var(--shadow-card)] overflow-hidden"
                  >
                    <header className="px-4 py-3 bg-accent-tint/55 border-b border-accent-line/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-accent px-1.5 font-mono text-xs font-bold text-white shrink-0">
                          {group.code}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-accent truncate">
                          {group.name}
                        </h3>
                      </div>
                      <span className="rounded-md bg-surface border border-line px-2 py-0.5 text-[11px] font-semibold text-ink-secondary tabular-nums shrink-0">
                        {applicableCount === 0
                          ? 'No aplica'
                          : `${approvedCount} / ${applicableCount} aprobados`}
                      </span>
                    </header>

                    <ul className="divide-y divide-line">
                      {group.reqs.map((req) => (
                        <li key={req.docTypeId} className="p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink">{req.docTypeName}</p>
                              {req.conditionalLabel && (
                                <p className="text-xs text-accent font-medium mt-0.5">
                                  {req.conditionalLabel}
                                </p>
                              )}
                              {req.lastActionAt && (
                                <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                                  Última acción: {formatDateTime(req.lastActionAt)}
                                </p>
                              )}
                            </div>
                            <StatusBadge status={req.status} className="shrink-0 mt-0.5" />
                          </div>

                          {req.rejectionReason && (
                            <p className="text-xs text-err bg-err-surface rounded-md px-3 py-2">
                              Motivo de rechazo: {req.rejectionReason}
                            </p>
                          )}
                          {req.correctionReason && (
                            <p className="text-xs text-orange bg-subtle rounded-md px-3 py-2">
                              Corrección pedida: {req.correctionReason}
                            </p>
                          )}
                          {req.status === 'no_aplica' && req.notApplicableReason && (
                            <p className="text-xs text-ink-secondary bg-subtle rounded-md px-3 py-2">
                              No aplica: {req.notApplicableReason}
                            </p>
                          )}

                          {(req.status === 'falta' || req.status === 'rechazado') && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              <Button
                                variant="primary"
                                size="sm"
                                className="min-h-[44px]"
                                onClick={() =>
                                  navigate(
                                    `/app/subir?proyecto=${project.id}&categoria=${req.categoryCode}&tipo=${req.docTypeId}`,
                                  )
                                }
                              >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Subir documento</span>
                              </Button>
                              {req.status === 'falta' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="min-h-[44px]"
                                  onClick={() => {
                                    setNaReason('');
                                    setNaError('');
                                    setNaTarget({ docTypeId: req.docTypeId, docTypeName: req.docTypeName });
                                  }}
                                >
                                  Proponer No aplica
                                </Button>
                              )}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* DOCUMENTOS */}
      {activeTab === 'documentos' && (
        <div className="space-y-4">
          {groupedDocuments.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                title="Aún no hay documentos"
                description="Sube el primer documento desde un obligatorio o usando el flujo de subida."
                actionLabel="Subir documento"
                onAction={() => navigate(`/app/subir?proyecto=${project.id}`)}
              />
            </div>
          ) : (
            groupedDocuments.map((group) => (
              <section
                key={group.code}
                className="rounded-xl border border-accent-line/85 bg-surface shadow-[var(--shadow-card)] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-accent-line/70 bg-accent-tint/55 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-accent px-1.5 font-mono text-xs font-bold text-white shrink-0">
                      {group.code}
                    </span>
                    <h2 className="text-xs sm:text-sm font-bold text-accent truncate">
                      {group.name}
                    </h2>
                  </div>
                  <span className="rounded-md bg-surface border border-line px-2 py-0.5 text-[11px] font-semibold text-ink-secondary tabular-nums shrink-0">
                    {group.docs.length} {group.docs.length === 1 ? 'documento' : 'documentos'}
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {group.docs.map((doc) => (
                    <li key={doc.id}>
                      <Link
                        to={`/app/documentos/${doc.id}`}
                        className="block p-4 space-y-1.5 hover:bg-subtle/60 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink">{doc.docTypeName}</p>
                            <p className="text-[11px] font-mono text-ink-secondary break-all">
                              {doc.systemName}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <StatusBadge status={doc.status} />
                            {doc.correctionRequested && <StatusBadge status="correccion_pedida" />}
                          </div>
                        </div>
                        {doc.reviewNote && (
                          <p className="text-xs text-ink-secondary bg-subtle rounded px-2.5 py-1.5">
                            {doc.reviewNote}
                          </p>
                        )}
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          v{doc.version} · Subido: {formatDateTime(doc.uploadedAt)} · Última acción:{' '}
                          {formatDateTime(doc.lastActionAt)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}

      {/* NOTAS */}
      {activeTab === 'notas' && (
        <div className="space-y-4">
          <form
            onSubmit={onAddNote}
            noValidate
            className="rounded-xl border border-line bg-surface p-4 space-y-3"
          >
            <FormField label="Agregar nota" htmlFor="eng-note-body" error={errors.body?.message}>
              <textarea
                id="eng-note-body"
                rows={3}
                maxLength={500}
                placeholder="Escribe avances, bloqueos o referencias para el proyecto."
                className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                {...register('body')}
              />
            </FormField>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-ink-muted tabular-nums">
                {newNoteLength} / 500 caracteres · Solo texto
              </span>
              <Button type="submit" variant="primary" loading={busy}>
                Guardar nota
              </Button>
            </div>
          </form>

          {notes.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState title="Aún no hay notas" description="Agrega la primera nota del proyecto." />
            </div>
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => {
                const isOwn = note.authorId === session?.user.id;
                const isEditing = editingNoteId === note.id;
                return (
                  <li key={note.id} className="rounded-xl border border-line bg-surface p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs text-ink-secondary">
                        <span className="font-semibold text-ink">{note.authorName}</span> ·{' '}
                        <span className="tabular-nums">{formatDateTime(note.updatedAt)}</span>
                      </div>
                      {isOwn && !isEditing && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setEditingBody(note.body);
                            setEditingError('');
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                      )}
                    </div>
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          aria-label="Editar nota"
                          rows={3}
                          maxLength={500}
                          value={editingBody}
                          onChange={(e) => setEditingBody(e.target.value)}
                          className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                        />
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {editingBody.length} / 500 caracteres
                        </p>
                        {editingError && <p className="text-xs text-err">{editingError}</p>}
                        <div className="flex justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => setEditingNoteId(null)}>
                            Cancelar
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            loading={busy}
                            onClick={() => void handleSaveEditedNote(note.id)}
                          >
                            Guardar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{note.body}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(naTarget)}
        title="Proponer No aplica"
        description={`Se enviará una solicitud a la Jefa para «${naTarget?.docTypeName ?? ''}».`}
        confirmLabel="Enviar propuesta"
        loading={busy}
        onCancel={() => setNaTarget(null)}
        onConfirm={() => void handleConfirmProposeNA()}
      >
        <FormField label="Motivo" htmlFor="eng-na-reason" required error={naError}>
          <textarea
            id="eng-na-reason"
            rows={3}
            value={naReason}
            onChange={(e) => {
              setNaReason(e.target.value);
              if (naError) setNaError('');
            }}
            placeholder="Explica por qué este documento no aplica en este proyecto."
            className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
          />
        </FormField>
      </ConfirmDialog>
    </div>
  );
}
