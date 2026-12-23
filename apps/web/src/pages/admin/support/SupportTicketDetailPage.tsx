import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Lock,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  SUPPORT_AGENTS,
  SavedReply,
  SupportTicket,
  TICKET_CATEGORIES,
  TicketCategory,
  addTicketMessage,
  escalateTicket,
  fetchSavedReplies,
  fetchTicketById,
  reopenSupportTicket,
  updateTicketMeta,
} from '../../../api/support';
import { useSession } from '../../../context/SessionContext';
import { ApiError, PriorityLevel, TicketStatus } from '../../../types';
import { formatDateTime } from '../../../utils/format';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  Skeleton,
  StatusBadge,
} from '../../../components/ui';

const replySchema = z.object({
  body: z
    .string()
    .trim()
    .min(5, 'Escribe al menos 5 caracteres antes de enviar.'),
});

type ReplyValues = z.infer<typeof replySchema>;

export function SupportTicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { simulationMode, setSimulationMode } = useSession();

  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [templates, setTemplates] = useState<SavedReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [messageKind, setMessageKind] = useState<'respuesta_usuario' | 'nota_interna'>(
    'respuesta_usuario',
  );
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);

  const [reopenConfirm, setReopenConfirm] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [escalateError, setEscalateError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const form = useForm<ReplyValues>({
    resolver: zodResolver(replySchema),
    defaultValues: { body: '' },
  });

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [tck, tpls] = await Promise.all([fetchTicketById(id), fetchSavedReplies()]);
      setTicket(tck);
      setTemplates(tpls);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar el ticket.', supportCode: 'SUP-TCK-002' },
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleMetaUpdate = async (
    patch: Partial<Pick<SupportTicket, 'status' | 'priority' | 'assignedTo' | 'category'>>,
  ) => {
    if (!ticket) return;
    const updated = await updateTicketMeta(ticket.id, patch);
    setTicket(updated);
    setFeedback('Cambio registrado en el hilo del ticket.');
  };

  const handleSendMessage = async (values: ReplyValues) => {
    if (!ticket) return;
    setFeedback(null);
    const updated = await addTicketMessage(ticket.id, messageKind, values.body);
    setTicket(updated);
    form.reset({ body: '' });
    setFeedback(
      messageKind === 'respuesta_usuario'
        ? 'Respuesta enviada al usuario.'
        : 'Nota interna guardada (solo visible para Soporte).',
    );
  };

  const handleReopen = async () => {
    if (!ticket) return;
    setBusy(true);
    try {
      const updated = await reopenSupportTicket(ticket.id);
      setTicket(updated);
      setReopenConfirm(false);
      setFeedback('El ticket fue reabierto.');
    } finally {
      setBusy(false);
    }
  };

  const handleEscalate = async () => {
    if (!ticket) return;
    if (escalateReason.trim().length < 8) {
      setEscalateError('Escribe el motivo del escalamiento (mínimo 8 caracteres).');
      return;
    }
    setBusy(true);
    setEscalateError(null);
    try {
      const updated = await escalateTicket(ticket.id, escalateReason);
      setTicket(updated);
      setEscalateOpen(false);
      setEscalateReason('');
      setFeedback('Ticket marcado como Escalado y notificado al Super Admin.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando detalle del ticket">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/tickets"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Volver a Tickets</span>
        </Link>
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <ErrorState
            message={error?.message ?? 'Ticket no encontrado.'}
            supportCode={error?.supportCode ?? 'SUP-TCK-002'}
            onRetry={() => {
              if (simulationMode === 'error' || simulationMode === 'loading') {
                setSimulationMode('normal');
              } else {
                void load();
              }
            }}
          />
        </div>
      </div>
    );
  }

  const canReopen = ticket.status === 'resuelto' || ticket.status === 'cerrado';

  return (
    <div className="space-y-5 animate-surface-enter">
      <Link
        to="/admin/tickets"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Volver a Tickets</span>
      </Link>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-sm text-ok"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Encabezado editable */}
      <section className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-md bg-accent-tint border border-accent-line px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                {ticket.code}
              </span>
              <StatusBadge status={ticket.status} />
              <StatusBadge status={ticket.priority} />
              {ticket.escalated && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-err">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Escalado</span>
                </span>
              )}
            </div>
            <h2 className="mt-2.5 text-xl font-semibold text-ink">{ticket.title}</h2>
            <p className="mt-1 text-xs text-ink-muted tabular-nums">
              Reportó {ticket.requesterName} · {formatDateTime(ticket.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canReopen && (
              <Button variant="secondary" size="sm" onClick={() => setReopenConfirm(true)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reabrir</span>
              </Button>
            )}
            {!ticket.escalated && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setEscalateReason('');
                  setEscalateError(null);
                  setEscalateOpen(true);
                }}
              >
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                <span>Escalar al Super Admin</span>
              </Button>
            )}
          </div>
        </div>

        {/* Controles editables */}
        <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="tck-status" className="block text-xs font-medium text-ink-muted mb-1">
              Estado
            </label>
            <select
              id="tck-status"
              value={ticket.status}
              onChange={(e) => void handleMetaUpdate({ status: e.target.value as TicketStatus })}
              className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              <option value="abierto">Abierto</option>
              <option value="en_curso">En curso</option>
              <option value="resuelto">Resuelto</option>
              <option value="cerrado">Cerrado</option>
            </select>
          </div>

          <div>
            <label htmlFor="tck-priority" className="block text-xs font-medium text-ink-muted mb-1">
              Prioridad
            </label>
            <select
              id="tck-priority"
              value={ticket.priority}
              onChange={(e) =>
                void handleMetaUpdate({ priority: e.target.value as PriorityLevel })
              }
              className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>

          <div>
            <label htmlFor="tck-assignee" className="block text-xs font-medium text-ink-muted mb-1">
              Asignado a
            </label>
            <select
              id="tck-assignee"
              value={ticket.assignedTo ?? ''}
              onChange={(e) =>
                void handleMetaUpdate({ assignedTo: e.target.value || null })
              }
              className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              <option value="">Sin asignar</option>
              {SUPPORT_AGENTS.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tck-category" className="block text-xs font-medium text-ink-muted mb-1">
              Categoría del problema
            </label>
            <select
              id="tck-category"
              value={ticket.category}
              onChange={(e) =>
                void handleMetaUpdate({ category: e.target.value as TicketCategory })
              }
              className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              {TICKET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hilo único + Caja de respuesta */}
        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-2">
            <h3 className="text-sm font-semibold text-ink">Descripción</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">{ticket.description}</p>
            {ticket.escalated && ticket.escalationReason && (
              <div className="mt-3 rounded-lg border border-err-line bg-err-surface px-3.5 py-2.5 text-xs text-err">
                <span className="font-semibold">Motivo de escalamiento:</span>{' '}
                {ticket.escalationReason}
              </div>
            )}
          </section>

          {/* Hilo */}
          <section className="space-y-3" aria-label="Hilo de conversación y eventos">
            <h3 className="text-sm font-semibold text-ink">Hilo</h3>

            {ticket.thread.length === 0 ? (
              <div className="rounded-xl border border-line bg-surface px-5 py-6 text-sm text-ink-muted">
                Aún no hay mensajes ni eventos registrados. Escribe la primera respuesta abajo.
              </div>
            ) : (
              <ul className="space-y-3">
                {ticket.thread.map((item) => {
                  if (item.kind === 'evento') {
                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-subtle text-xs text-ink-secondary"
                      >
                        <span>
                          <span className="font-medium text-ink">{item.authorName}:</span>{' '}
                          {item.body}
                        </span>
                        <span className="tabular-nums text-ink-muted">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </li>
                    );
                  }

                  const isInternal = item.kind === 'nota_interna';
                  return (
                    <li
                      key={item.id}
                      className={[
                        'rounded-xl border p-4 space-y-2',
                        isInternal
                          ? 'border-warn-line bg-warn-surface'
                          : 'border-accent-line bg-surface shadow-[var(--shadow-card)]',
                      ].join(' ')}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isInternal ? 'text-warn' : 'text-accent'}`}
                          >
                            {isInternal ? (
                              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                              {isInternal
                                ? 'Nota interna · Solo Soporte'
                                : 'Respuesta al usuario'}
                            </span>
                          </span>
                          <span className="text-xs text-ink-muted">· {item.authorName}</span>
                        </div>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                        {item.body}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Caja para responder */}
          <form
            onSubmit={form.handleSubmit(handleSendMessage)}
            noValidate
            className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div
                role="radiogroup"
                aria-label="Tipo de mensaje"
                className="inline-flex items-center gap-1 rounded-lg bg-subtle p-1"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={messageKind === 'respuesta_usuario'}
                  onClick={() => setMessageKind('respuesta_usuario')}
                  className={[
                    'min-h-[38px] sm:min-h-[32px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors',
                    messageKind === 'respuesta_usuario'
                      ? 'bg-surface text-accent shadow-[var(--shadow-card)]'
                      : 'text-ink-secondary hover:text-ink',
                  ].join(' ')}
                >
                  Respuesta al usuario
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={messageKind === 'nota_interna'}
                  onClick={() => setMessageKind('nota_interna')}
                  className={[
                    'min-h-[38px] sm:min-h-[32px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors',
                    messageKind === 'nota_interna'
                      ? 'bg-warn-surface text-warn border border-warn-line'
                      : 'text-ink-secondary hover:text-ink',
                  ].join(' ')}
                >
                  Nota interna
                </button>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowTemplatePicker((prev) => !prev)}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Insertar respuesta guardada</span>
              </Button>
            </div>

            {showTemplatePicker && (
              <div className="rounded-lg border border-line bg-subtle p-3 space-y-2 animate-surface-enter">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    Selecciona una plantilla
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTemplatePicker(false)}
                    aria-label="Cerrar plantillas"
                    className="text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {templates.length === 0 ? (
                  <p className="text-xs text-ink-muted">No hay respuestas guardadas disponibles.</p>
                ) : (
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                    {templates.map((tpl) => (
                      <li key={tpl.id}>
                        <button
                          type="button"
                          onClick={() => {
                            form.setValue('body', tpl.body, { shouldValidate: true });
                            setShowTemplatePicker(false);
                          }}
                          className="w-full text-left rounded-lg border border-line bg-surface px-3 py-2 hover:border-accent-line cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-ink">{tpl.title}</p>
                          <p className="text-xs text-ink-secondary truncate mt-0.5">{tpl.body}</p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <FormField
              label={
                messageKind === 'respuesta_usuario'
                  ? 'Mensaje visible para quien reportó'
                  : 'Nota interna (solo Soporte)'
              }
              htmlFor="tck-reply"
              required
              error={form.formState.errors.body?.message}
            >
              <textarea
                id="tck-reply"
                rows={4}
                placeholder={
                  messageKind === 'respuesta_usuario'
                    ? 'Escribe una respuesta clara para la persona solicitante…'
                    : 'Anota hallazgos técnicos o seguimiento interno…'
                }
                className={[
                  'w-full rounded-lg border px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent',
                  messageKind === 'nota_interna'
                    ? 'border-warn-line bg-warn-surface/60'
                    : 'border-line-strong bg-surface',
                ].join(' ')}
                {...form.register('body')}
              />
            </FormField>

            <div className="flex justify-end">
              <Button type="submit" loading={form.formState.isSubmitting}>
                {messageKind === 'respuesta_usuario' ? 'Responder al usuario' : 'Guardar nota interna'}
              </Button>
            </div>
          </form>
        </div>

        {/* Contexto técnico del error (sin datos de proyectos ni documentos) */}
        <aside className="lg:col-span-4 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4">
          <div className="pb-3 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">Contexto del error</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              No muestra datos de proyectos ni documentos.
            </p>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-ink-muted">Pantalla</dt>
              <dd className="font-mono text-xs text-ink mt-0.5">{ticket.errorContext.screen}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Rol</dt>
              <dd className="text-ink font-medium mt-0.5">{ticket.errorContext.role}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Código de soporte</dt>
              <dd className="font-mono text-xs font-semibold text-accent tabular-nums mt-0.5">
                {ticket.errorContext.supportCode}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <ConfirmDialog
        open={reopenConfirm}
        title={`¿Reabrir ${ticket.code}?`}
        description="El estado volverá a Abierto y el cambio quedará registrado en el hilo."
        confirmLabel="Reabrir ticket"
        cancelLabel="Cancelar"
        loading={busy}
        auditNotice="La reapertura quedará registrada en el historial del ticket."
        onConfirm={handleReopen}
        onCancel={() => setReopenConfirm(false)}
      />

      <ConfirmDialog
        open={escalateOpen}
        title="Escalar al Super Admin"
        description="Indica el motivo (restablecer acceso, desbloqueo o cambio de rol). El ticket quedará marcado como Escalado."
        confirmLabel="Confirmar escalamiento"
        cancelLabel="Cancelar"
        variant="danger"
        loading={busy}
        auditNotice="El escalamiento se registrará en el hilo y en auditoría."
        onConfirm={handleEscalate}
        onCancel={() => setEscalateOpen(false)}
      >
        <FormField
          label="Motivo obligatorio"
          htmlFor="escalate-reason"
          required
          error={escalateError ?? undefined}
        >
          <textarea
            id="escalate-reason"
            rows={3}
            value={escalateReason}
            onChange={(e) => {
              setEscalateReason(e.target.value);
              if (escalateError) setEscalateError(null);
            }}
            placeholder="Describe qué acción requiere el Super Admin…"
            className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </FormField>
      </ConfirmDialog>
    </div>
  );
}
