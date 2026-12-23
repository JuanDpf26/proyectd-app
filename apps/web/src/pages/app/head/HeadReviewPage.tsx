import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  MessageSquareWarning,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  NotApplicableProposal,
  ReviewDocumentItem,
  ReviewQueuePayload,
  approveReviewDocument,
  fetchReviewQueue,
  rejectReviewDocument,
  requestDocumentCorrection,
  resolveNotApplicableProposal,
} from '../../../api/headOps';
import {
  Button,
  ConfirmDialog,
  DocumentViewer,
  EmptyState,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  StatusBadge,
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate, formatDateTime } from '../../../utils/format';

type ReviewTab = 'pendientes' | 'no_aplica';
type DecisionMode = 'none' | 'correction' | 'reject';

const commentSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(5, 'Escribe al menos 5 caracteres.')
    .max(400, 'Máximo 400 caracteres.'),
});

type CommentValues = z.infer<typeof commentSchema>;

export function HeadReviewPage() {
  const { simulationMode } = useSession();

  const [data, setData] = useState<ReviewQueuePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);

  const [tab, setTab] = useState<ReviewTab>('pendientes');
  const [projectFilter, setProjectFilter] = useState('todos');
  const [engineerFilter, setEngineerFilter] = useState('todos');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [decisionMode, setDecisionMode] = useState<DecisionMode>('none');
  const [busy, setBusy] = useState(false);

  // Rechazo de solicitud "No aplica"
  const [rejectProposal, setRejectProposal] = useState<NotApplicableProposal | null>(null);
  const [proposalComment, setProposalComment] = useState('');
  const [proposalCommentError, setProposalCommentError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { comment: '' },
  });

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchReviewQueue();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar la cola de revisión.', 'SUP-REV01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue, simulationMode]);

  const filteredDocs = useMemo(() => {
    if (!data) return [];
    return data.pendingDocuments.filter((doc) => {
      if (projectFilter !== 'todos' && doc.projectId !== projectFilter) return false;
      if (engineerFilter !== 'todos' && doc.uploadedById !== engineerFilter) return false;
      return true;
    });
  }, [data, projectFilter, engineerFilter]);

  const selectedDoc: ReviewDocumentItem | null = useMemo(() => {
    if (!selectedDocId) return null;
    return filteredDocs.find((d) => d.id === selectedDocId) ?? null;
  }, [filteredDocs, selectedDocId]);

  const openDocument = (docId: string) => {
    setSelectedDocId(docId);
    setDecisionMode('none');
    setActionError(null);
    reset({ comment: '' });
  };

  const handleApprove = async (doc: ReviewDocumentItem) => {
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      await approveReviewDocument(doc.id);
      setFeedback(`Aprobado: ${doc.systemName}. El ingeniero fue notificado (${formatDateTime(new Date().toISOString())}).`);
      setSelectedDocId(null);
      setDecisionMode('none');
      await loadQueue();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo aprobar el documento.', 'SUP-REV02', 'ERROR_APROBAR'),
      );
    } finally {
      setBusy(false);
    }
  };

  const onSubmitDecision = async (values: CommentValues) => {
    if (!selectedDoc) return;
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      if (decisionMode === 'correction') {
        await requestDocumentCorrection(selectedDoc.id, values.comment);
        setFeedback(`Corrección pedida en ${selectedDoc.systemName}. Sigue pendiente y se avisó a ${selectedDoc.uploadedByName} (${formatDateTime(new Date().toISOString())}).`);
      } else if (decisionMode === 'reject') {
        await rejectReviewDocument(selectedDoc.id, values.comment);
        setFeedback(`Rechazado: ${selectedDoc.systemName}. ${selectedDoc.uploadedByName} verá el motivo (${formatDateTime(new Date().toISOString())}).`);
        setSelectedDocId(null);
      }
      setDecisionMode('none');
      reset({ comment: '' });
      await loadQueue();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo registrar la decisión.', 'SUP-REV03', 'ERROR_DECISION'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptProposal = async (proposal: NotApplicableProposal) => {
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      await resolveNotApplicableProposal(proposal.id, 'aceptada');
      setFeedback(`Se aceptó "No aplica" para ${proposal.docTypeName} (${proposal.projectName}) · ${formatDateTime(new Date().toISOString())}.`);
      await loadQueue();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo aceptar la solicitud.', 'SUP-REV04', 'ERROR_SOLICITUD'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRejectProposal = async () => {
    if (!rejectProposal) return;
    if (proposalComment.trim().length < 5) {
      setProposalCommentError('Escribe un comentario de al menos 5 caracteres.');
      return;
    }
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      await resolveNotApplicableProposal(rejectProposal.id, 'rechazada', proposalComment.trim());
      setFeedback(`Se rechazó la solicitud "No aplica" de ${rejectProposal.docTypeName} · ${formatDateTime(new Date().toISOString())}.`);
      setRejectProposal(null);
      setProposalComment('');
      setProposalCommentError('');
      await loadQueue();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo rechazar la solicitud.', 'SUP-REV05', 'ERROR_SOLICITUD'),
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando revisión">
        <Skeleton className="h-6 w-40" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudo cargar la bandeja de revisión"
          message={error?.message ?? 'Error inesperado.'}
          supportCode={error?.supportCode ?? 'SUP-REV01'}
          onRetry={loadQueue}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Control documental"
        title="Revisión"
        subtitle="Cola ordenada por antigüedad. Cada decisión queda registrada y notifica al ingeniero."
        icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
        compact
      />

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-xs sm:text-sm text-ok flex items-start gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {actionError && (
        <ErrorState compact message={actionError.message} supportCode={actionError.supportCode} />
      )}

      {/* Pestañas: Pendientes vs Solicitudes No aplica */}
      <div role="tablist" aria-label="Bandeja de revisión" className="flex border-b border-line">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pendientes'}
          onClick={() => setTab('pendientes')}
          className={`min-h-[44px] px-4 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'pendientes'
              ? 'border-accent text-accent'
              : 'border-transparent text-ink-secondary hover:text-ink'
          }`}
        >
          Pendientes ({data.pendingDocuments.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'no_aplica'}
          onClick={() => setTab('no_aplica')}
          className={`min-h-[44px] px-4 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'no_aplica'
              ? 'border-accent text-accent'
              : 'border-transparent text-ink-secondary hover:text-ink'
          }`}
        >
          Solicitudes No aplica ({data.naProposals.length})
        </button>
      </div>

      {tab === 'pendientes' && (
        <div className="space-y-4">
          {/* Filtros */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="review-project-filter" className="sr-only">
                Filtrar por proyecto
              </label>
              <select
                id="review-project-filter"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              >
                <option value="todos">Proyecto: Todos</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="review-engineer-filter" className="sr-only">
                Filtrar por ingeniero
              </label>
              <select
                id="review-engineer-filter"
                value={engineerFilter}
                onChange={(e) => setEngineerFilter(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              >
                <option value="todos">Ingeniero: Todos</option>
                {data.engineers.map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                title="No hay documentos por revisar."
                description="Cuando los ingenieros suban entregables pendientes o cambies los filtros, aparecerán aquí."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {/* Cola de documentos (en móvil se oculta cuando hay uno abierto) */}
              <div
                className={`rounded-xl border border-line bg-surface overflow-hidden ${
                  selectedDoc ? 'hidden lg:block' : 'block'
                }`}
              >
                <ul className="divide-y divide-line">
                  {filteredDocs.map((doc) => {
                    const isSelected = selectedDoc?.id === doc.id;
                    return (
                      <li key={doc.id}>
                        <button
                          type="button"
                          onClick={() => openDocument(doc.id)}
                          aria-pressed={isSelected}
                          className={`w-full text-left p-4 space-y-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent ${
                            isSelected ? 'bg-accent-tint/50' : 'hover:bg-subtle/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-mono font-medium text-ink break-all">
                              {doc.systemName}
                            </p>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-warn tabular-nums shrink-0">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {doc.waitingDays} d
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-ink">{doc.docTypeName}</p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                            <span>{doc.projectName}</span>
                            <span>{doc.uploadedByName}</span>
                            <span className="tabular-nums">v{doc.version}</span>
                          </div>
                          <div className="flex items-center gap-3 pt-0.5">
                            <StatusBadge status="pendiente" />
                            {doc.correctionRequested && (
                              <StatusBadge status="correccion_pedida" />
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Panel de detalle */}
              {selectedDoc ? (
                <article className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]">
                  <button
                    type="button"
                    onClick={() => setSelectedDocId(null)}
                    className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-accent cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Volver a la cola</span>
                  </button>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={selectedDoc.status} />
                      <span className="text-xs text-ink-secondary tabular-nums">
                        Versión {selectedDoc.version} · {selectedDoc.waitingDays}{' '}
                        {selectedDoc.waitingDays === 1 ? 'día' : 'días'} de espera
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-ink">{selectedDoc.docTypeName}</h2>
                    <p className="text-xs font-mono text-ink-secondary break-all">
                      {selectedDoc.systemName}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {selectedDoc.projectName} · Subido por {selectedDoc.uploadedByName} el{' '}
                      {formatDateTime(selectedDoc.uploadedAt)}
                    </p>
                  </div>

                  {/* Visor de documento o enlace HTTPS */}
                  <section aria-label="Visor de documento">
                    <DocumentViewer
                      compact
                      document={{
                        id: selectedDoc.id,
                        title: selectedDoc.docTypeName,
                        systemName: selectedDoc.systemName,
                        projectName: selectedDoc.projectName,
                        projectCode: selectedDoc.projectCode,
                        categoryCode: selectedDoc.categoryCode,
                        categoryName: selectedDoc.categoryName,
                        version: selectedDoc.version,
                        status: selectedDoc.status,
                        correctionRequested: selectedDoc.correctionRequested,
                        deliverableType: selectedDoc.deliverableType,
                        resourceLabel: selectedDoc.resourceLabel,
                        resourceUrl: selectedDoc.resourceUrl,
                        fileFormat: selectedDoc.fileFormat,
                        fileSizeLabel: selectedDoc.fileSizeLabel,
                        authorName: selectedDoc.uploadedByName,
                        uploadedAt: selectedDoc.uploadedAt,
                        summary: selectedDoc.aiSuggestion.summary,
                        tags: selectedDoc.aiSuggestion.tags,
                        reviewNote: selectedDoc.reviewNote,
                        history: selectedDoc.history.map((h) => ({
                          version: h.version,
                          systemName: h.systemName,
                          uploadedAt: h.uploadedAt,
                          uploadedByName: h.uploadedByName,
                          status: h.status,
                          reviewNote: h.reviewNote,
                        })),
                      }}
                    />
                  </section>

                  {/* Metadatos sugeridos por el agente */}
                  <section className="rounded-lg border border-accent-line bg-accent-tint/40 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-accent flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Metadatos del agente de IA</span>
                      </h3>
                    </div>
                    <p className="text-xs font-medium text-ink">
                      Sugerido por el agente. Tú decides.
                    </p>
                    <dl className="space-y-1.5 text-xs text-ink-secondary">
                      <div>
                        <dt className="inline font-medium text-ink">Categoría: </dt>
                        <dd className="inline">{selectedDoc.aiSuggestion.category}</dd>
                      </div>
                      <div>
                        <dt className="inline font-medium text-ink">Tipo: </dt>
                        <dd className="inline">{selectedDoc.aiSuggestion.docType}</dd>
                      </div>
                      <div>
                        <dt className="inline font-medium text-ink">Etiquetas: </dt>
                        <dd className="inline">{selectedDoc.aiSuggestion.tags.join(', ')}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-ink">Resumen: </dt>
                        <dd className="mt-0.5 leading-relaxed">{selectedDoc.aiSuggestion.summary}</dd>
                      </div>
                    </dl>
                  </section>

                  {/* Historial de versiones */}
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-ink uppercase tracking-wide flex items-center gap-1.5">
                      <History className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      <span>Historial de versiones ({selectedDoc.history.length})</span>
                    </h3>
                    <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                      {selectedDoc.history.map((entry) => (
                        <li key={`${selectedDoc.id}-v${entry.version}`} className="p-3 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-ink font-medium break-all">
                              v{entry.version} · {entry.systemName}
                            </span>
                            <StatusBadge status={entry.status} />
                          </div>
                          <p className="text-ink-muted tabular-nums">
                            {entry.uploadedByName} · {formatDate(entry.uploadedAt)}
                          </p>
                          {entry.reviewNote && (
                            <p className="text-ink-secondary bg-subtle rounded px-2 py-1">
                              {entry.reviewNote}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Acciones de revisión */}
                  <div className="pt-2 border-t border-line space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Button
                        variant="primary"
                        loading={busy}
                        onClick={() => void handleApprove(selectedDoc)}
                        className="w-full"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Aprobar</span>
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => {
                          setDecisionMode('correction');
                          reset({ comment: '' });
                        }}
                        className="w-full"
                      >
                        <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                        <span>Pedir corrección</span>
                      </Button>
                      <Button
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                          setDecisionMode('reject');
                          reset({ comment: '' });
                        }}
                        className="w-full"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Rechazar</span>
                      </Button>
                    </div>

                    {decisionMode !== 'none' && (
                      <form
                        onSubmit={handleSubmit(onSubmitDecision)}
                        noValidate
                        className="rounded-lg border border-line bg-subtle/60 p-3.5 space-y-3"
                      >
                        <FormField
                          label={
                            decisionMode === 'correction'
                              ? 'Comentario de corrección (sigue Pendiente)'
                              : 'Motivo obligatorio de rechazo'
                          }
                          htmlFor="review-decision-comment"
                          required
                          error={errors.comment?.message}
                        >
                          <textarea
                            id="review-decision-comment"
                            rows={3}
                            aria-invalid={Boolean(errors.comment) || undefined}
                            placeholder={
                              decisionMode === 'correction'
                                ? 'Indica qué ajustar antes de aprobar.'
                                : 'Explica por qué se rechaza el documento.'
                            }
                            className={[
                              'w-full rounded-lg border bg-surface px-3 py-2 text-sm text-ink',
                              'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent',
                              errors.comment ? 'border-err' : 'border-line-strong',
                            ].join(' ')}
                            {...register('comment')}
                          />
                        </FormField>
                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                              setDecisionMode('none');
                              reset({ comment: '' });
                            }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            type="submit"
                            variant={decisionMode === 'reject' ? 'danger' : 'primary'}
                            size="sm"
                            loading={busy}
                          >
                            {decisionMode === 'correction'
                              ? 'Pedir corrección'
                              : 'Confirmar rechazo'}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                </article>
              ) : (
                <div className="hidden lg:flex rounded-xl border border-dashed border-line-strong bg-surface/60 min-h-[260px] items-center justify-center p-6 text-center text-sm text-ink-secondary">
                  Selecciona un documento de la cola para revisar su vista previa, metadatos sugeridos e historial.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'no_aplica' && (
        <div className="space-y-3">
          {data.naProposals.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                title="No hay solicitudes pendientes"
                description="Cuando un ingeniero proponga marcar un documento obligatorio como No aplica, aparecerá aquí."
              />
            </div>
          ) : (
            <ul className="space-y-3">
              {data.naProposals.map((proposal) => (
                <li
                  key={proposal.id}
                  className="rounded-xl border border-line bg-surface p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{proposal.docTypeName}</p>
                      <p className="text-xs text-ink-secondary">
                        {proposal.projectName} · {proposal.categoryCode} {proposal.categoryName}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        Propuesto por {proposal.requestedByName} el {formatDate(proposal.requestedAt)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-orange shrink-0">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Propuesta
                    </span>
                  </div>
                  <p className="text-sm text-ink-secondary bg-subtle rounded-lg px-3 py-2 leading-relaxed">
                    Motivo: {proposal.reason}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => {
                        setRejectProposal(proposal);
                        setProposalComment('');
                        setProposalCommentError('');
                      }}
                    >
                      Rechazar con comentario
                    </Button>
                    <Button
                      variant="primary"
                      loading={busy}
                      onClick={() => void handleAcceptProposal(proposal)}
                    >
                      Aceptar No aplica
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(rejectProposal)}
        title="Rechazar solicitud No aplica"
        description={`El documento «${rejectProposal?.docTypeName ?? ''}» seguirá siendo obligatorio en ${rejectProposal?.projectName ?? ''}.`}
        confirmLabel="Rechazar solicitud"
        variant="danger"
        loading={busy}
        onCancel={() => setRejectProposal(null)}
        onConfirm={() => void handleConfirmRejectProposal()}
      >
        <FormField
          label="Comentario para el ingeniero"
          htmlFor="na-reject-comment"
          required
          error={proposalCommentError}
        >
          <textarea
            id="na-reject-comment"
            rows={3}
            value={proposalComment}
            onChange={(e) => {
              setProposalComment(e.target.value);
              if (proposalCommentError) setProposalCommentError('');
            }}
            placeholder="Explica por qué sí se requiere entregar este documento."
            className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </FormField>
      </ConfirmDialog>
    </div>
  );
}
