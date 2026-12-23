import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  History,
  MessageSquare,
  MessageSquareWarning,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  SharedDocumentRecord,
  TimelineEventType,
  fetchSharedDocument,
  headDecideDocument,
  respondToCorrection,
  withdrawPendingDocument,
} from '../../../api/sharedPwa';
import {
  Button,
  ConfirmDialog,
  DocumentViewer,
  ErrorState,
  FormField,
  Skeleton,
  StatusBadge,
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDateTime } from '../../../utils/format';

const commentSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(5, 'Escribe al menos 5 caracteres.')
    .max(400, 'Máximo 400 caracteres.'),
});

type CommentValues = z.infer<typeof commentSchema>;

const TIMELINE_LABELS: Record<TimelineEventType, string> = {
  subido: 'Subido',
  correccion_pedida: 'Corrección pedida',
  respondido: 'Respondido',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  retirado: 'Retirado',
};

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session, simulationMode } = useSession();

  const [doc, setDoc] = useState<SharedDocumentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<'none' | 'respond' | 'correction' | 'reject'>('none');
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const form = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { comment: '' },
  });

  const loadDoc = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const record = await fetchSharedDocument(id);
      setDoc(record);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el documento.', 'SUP-DOC01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDoc();
  }, [loadDoc, simulationMode]);

  const role = session?.user.role;
  const isOwner = role === 'ENGINEER' && doc?.ownerId === session?.user.id;
  const isHead = role === 'HEAD';

  const handleHeadApprove = async () => {
    if (!doc) return;
    setBusy(true);
    try {
      const updated = await headDecideDocument(doc.id, 'aprobado');
      setDoc(updated);
      setFeedback(`Documento aprobado el ${formatDateTime(updated.lastActionAt)}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Error al aprobar.', 'SUP-DOC02'));
    } finally {
      setBusy(false);
    }
  };

  const onSubmitComment = form.handleSubmit(async (values) => {
    if (!doc) return;
    setBusy(true);
    try {
      if (actionMode === 'respond') {
        const updated = await respondToCorrection(doc.id, values.comment);
        setDoc(updated);
        setFeedback(`Respuesta enviada a la Jefa (${formatDateTime(updated.lastActionAt)}).`);
      } else if (actionMode === 'correction') {
        const updated = await headDecideDocument(doc.id, 'correccion_pedida', values.comment);
        setDoc(updated);
        setFeedback(`Corrección solicitada (${formatDateTime(updated.lastActionAt)}).`);
      } else if (actionMode === 'reject') {
        const updated = await headDecideDocument(doc.id, 'rechazado', values.comment);
        setDoc(updated);
        setFeedback(`Documento rechazado (${formatDateTime(updated.lastActionAt)}).`);
      }
      setActionMode('none');
      form.reset({ comment: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('No se pudo guardar la acción.', 'SUP-DOC03'));
    } finally {
      setBusy(false);
    }
  });

  const handleWithdraw = async () => {
    if (!doc) return;
    setBusy(true);
    try {
      const updated = await withdrawPendingDocument(doc.id);
      setDoc(updated);
      setWithdrawOpen(false);
      setFeedback(`Documento retirado el ${formatDateTime(updated.lastActionAt)}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('No se pudo retirar.', 'SUP-DOC04'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando documento">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-accent cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver</span>
        </button>
        <div className="rounded-xl border border-line bg-surface">
          <ErrorState
            title={error?.code === 'FORBIDDEN_403' ? 'Acceso restringido (403)' : 'No se pudo abrir el documento'}
            message={error?.message ?? 'Documento no disponible.'}
            supportCode={error?.supportCode ?? 'SUP-DOC01'}
            onRetry={error?.code === 'FORBIDDEN_403' ? undefined : loadDoc}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        to={`/app/proyectos/${doc.projectId}`}
        className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 text-sm font-medium text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver a {doc.projectName}</span>
      </Link>

      {/* Encabezado */}
      <section className="rounded-2xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]">
        <div className="bg-accent text-white border-b-[3px] border-b-accent-cyan px-4 py-4 sm:px-5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white px-2.5 py-1 shadow-xs">
              <StatusBadge status={doc.status} />
              {doc.correctionRequested && <StatusBadge status="correccion_pedida" />}
            </div>
            <span className="rounded-md bg-white/15 border border-white/20 px-2.5 py-0.5 text-xs font-medium text-white tabular-nums">
              Versión vigente: v{doc.version}
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-white break-words pt-1">
            {doc.docTypeName}
          </h1>
          <p className="text-xs font-mono text-accent-sky break-all">{doc.systemName}</p>
        </div>
        <div className="px-4 py-2.5 sm:px-5 bg-subtle/50 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
          <span>
            {doc.projectName} · {doc.categoryCode} {doc.categoryName} · Autor: {doc.ownerName}
          </span>
          <span className="text-[11px] text-ink-muted tabular-nums">
            Última acción: {formatDateTime(doc.lastActionAt)}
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

      {/* Motivo visible de rechazo o corrección */}
      {doc.reviewNote && (doc.status === 'rechazado' || doc.correctionRequested) && (
        <div
          className={`rounded-xl border p-4 text-sm space-y-1 ${
            doc.status === 'rechazado'
              ? 'border-err-line bg-err-surface text-err'
              : 'border-warn-line bg-warn-surface text-warn'
          }`}
        >
          <p className="font-semibold flex items-center gap-1.5">
            {doc.status === 'rechazado' ? (
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {doc.status === 'rechazado' ? 'Motivo de rechazo' : 'Observación de corrección'}
            </span>
          </p>
          <p className="text-ink leading-relaxed">{doc.reviewNote}</p>
        </div>
      )}

      {/* Visor de documento / Enlace HTTPS */}
      <section aria-label="Visor de documento">
        <DocumentViewer
          document={{
            id: doc.id,
            title: doc.docTypeName,
            systemName: doc.systemName,
            projectName: doc.projectName,
            projectCode: doc.projectCode,
            categoryCode: doc.categoryCode,
            categoryName: doc.categoryName,
            version: doc.version,
            status: doc.status,
            correctionRequested: doc.correctionRequested,
            deliverableType: doc.deliverableType,
            resourceLabel: doc.resourceLabel,
            resourceUrl: doc.resourceUrl,
            fileFormat: doc.fileFormat,
            fileSizeLabel: doc.fileSizeLabel,
            authorName: doc.ownerName,
            uploadedAt: doc.uploadedAt,
            summary: doc.summary || doc.aiSuggestion.summary,
            tags: doc.tags.length > 0 ? doc.tags : doc.aiSuggestion.tags,
            notesText: doc.notesText,
            reviewNote: doc.reviewNote,
            history: doc.versions.map((v) => ({
              version: v.version,
              systemName: v.systemName,
              uploadedAt: v.uploadedAt,
              uploadedByName: v.uploadedByName,
              status: v.status,
            })),
          }}
        />
      </section>

      {/* Metadatos sugeridos por el agente */}
      <section className="rounded-xl border border-accent-line bg-accent-tint/40 p-4 space-y-2">
        <h2 className="text-xs font-semibold text-accent flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Metadatos del agente de IA</span>
        </h2>
        <p className="text-xs font-medium text-ink">Sugerido por el agente. Tú decides.</p>
        <dl className="space-y-1 text-xs text-ink-secondary">
          <div>
            <dt className="inline font-medium text-ink">Categoría: </dt>
            <dd className="inline">{doc.aiSuggestion.category}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-ink">Tipo: </dt>
            <dd className="inline">{doc.aiSuggestion.docType}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-ink">Etiquetas: </dt>
            <dd className="inline">{doc.aiSuggestion.tags.join(', ')}</dd>
          </div>
          <div>
            <dt className="font-medium text-ink">Resumen: </dt>
            <dd className="mt-0.5 leading-relaxed">{doc.aiSuggestion.summary}</dd>
          </div>
        </dl>
      </section>

      {/* Acciones por rol */}
      {(isOwner || isHead) && (
        <section className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <h2 className="text-sm font-semibold text-ink">Acciones</h2>

          {isOwner && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="primary"
                className="min-h-[44px]"
                onClick={() =>
                  navigate(
                    `/app/subir?proyecto=${doc.projectId}&categoria=${doc.categoryCode}&tipo=${doc.docTypeId}`,
                  )
                }
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Subir nueva versión</span>
              </Button>
              <Button
                variant="secondary"
                className="min-h-[44px]"
                onClick={() => {
                  setActionMode('respond');
                  form.reset({ comment: '' });
                }}
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Responder corrección</span>
              </Button>
              {doc.status === 'pendiente' && (
                <Button
                  variant="ghost"
                  className="min-h-[44px] text-err hover:bg-err-surface hover:text-err"
                  onClick={() => setWithdrawOpen(true)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Retirar documento</span>
                </Button>
              )}
            </div>
          )}

          {isHead && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                variant="primary"
                className="min-h-[44px]"
                loading={busy}
                onClick={() => void handleHeadApprove()}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Aprobar</span>
              </Button>
              <Button
                variant="secondary"
                className="min-h-[44px]"
                disabled={busy}
                onClick={() => {
                  setActionMode('correction');
                  form.reset({ comment: '' });
                }}
              >
                <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                <span>Pedir corrección</span>
              </Button>
              <Button
                variant="danger"
                className="min-h-[44px]"
                disabled={busy}
                onClick={() => {
                  setActionMode('reject');
                  form.reset({ comment: '' });
                }}
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>Rechazar</span>
              </Button>
            </div>
          )}

          {actionMode !== 'none' && (
            <form
              onSubmit={onSubmitComment}
              noValidate
              className="rounded-lg border border-line bg-subtle/60 p-3.5 space-y-3"
            >
              <FormField
                label={
                  actionMode === 'respond'
                    ? 'Respuesta a la corrección'
                    : actionMode === 'correction'
                      ? 'Comentario de corrección'
                      : 'Motivo de rechazo'
                }
                htmlFor="doc-action-comment"
                required
                error={form.formState.errors.comment?.message}
              >
                <textarea
                  id="doc-action-comment"
                  rows={3}
                  className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                  {...form.register('comment')}
                />
              </FormField>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setActionMode('none')}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant={actionMode === 'reject' ? 'danger' : 'primary'}
                  size="sm"
                  loading={busy}
                >
                  Confirmar
                </Button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Línea de tiempo */}
      <section className="rounded-xl border border-line bg-surface overflow-hidden">
        <div className="px-4 py-3.5 border-b border-line flex items-center gap-2">
          <History className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Línea de tiempo</h2>
        </div>
        <ol className="divide-y divide-line">
          {doc.timeline.map((ev) => (
            <li key={ev.id} className="p-4 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">
                  {TIMELINE_LABELS[ev.type]} · {ev.authorName} ({ev.authorRoleLabel})
                </span>
                <span className="text-ink-muted tabular-nums">
                  {formatDateTime(ev.timestamp)}
                </span>
              </div>
              {ev.comment && (
                <p className="text-sm text-ink-secondary leading-relaxed">{ev.comment}</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Versiones */}
      <section className="rounded-xl border border-line bg-surface overflow-hidden">
        <div className="px-4 py-3.5 border-b border-line">
          <h2 className="text-sm font-semibold text-ink">Versiones ({doc.versions.length})</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Solo cuenta para el avance la versión vigente aprobada.
          </p>
        </div>
        <ul className="divide-y divide-line">
          {doc.versions.map((ver) => (
            <li key={ver.version} className="p-4 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-medium text-ink break-all">
                    v{ver.version} {ver.isCurrent ? '(Vigente)' : ''} · {ver.systemName}
                  </p>
                  <p className="text-[11px] text-ink-muted tabular-nums mt-0.5">
                    {ver.uploadedByName} · {formatDateTime(ver.uploadedAt)}
                  </p>
                </div>
                <StatusBadge status={ver.status} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmDialog
        open={withdrawOpen}
        title="Retirar documento pendiente"
        description={`Se retirará «${doc.systemName}» de la cola de revisión.`}
        confirmLabel="Retirar documento"
        variant="danger"
        loading={busy}
        onCancel={() => setWithdrawOpen(false)}
        onConfirm={() => void handleWithdraw()}
      />
    </div>
  );
}
