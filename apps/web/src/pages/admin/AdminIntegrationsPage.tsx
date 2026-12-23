import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Mail,
  Plug,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  IntegrationsState,
  fetchIntegrationsState,
  saveAiAgentSettings,
  submitRestorationRequest,
  triggerManualBackup,
} from '../../api/adminSettings';
import { useSession } from '../../context/SessionContext';
import { ApiError } from '../../types';
import { formatDateTime } from '../../utils/format';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  TextInput,
} from '../../components/ui';

const aiSchema = z.object({
  mode: z.enum(['simulado', 'real']),
  textLimitChars: z.coerce
    .number({ message: 'Ingresa un número válido.' })
    .int('Usa un número entero.')
    .min(1000, 'Mínimo 1,000 caracteres.')
    .max(50000, 'Máximo 50,000 caracteres.'),
});

type AiFormValues = z.infer<typeof aiSchema>;

export function AdminIntegrationsPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [data, setData] = useState<IntegrationsState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; supportCode: string } | null>(null);
  const [actionError, setActionError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [pendingAiValues, setPendingAiValues] = useState<AiFormValues | null>(null);
  const [savingAi, setSavingAi] = useState(false);

  const [backupConfirmOpen, setBackupConfirmOpen] = useState(false);
  const [runningBackup, setRunningBackup] = useState(false);

  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreReason, setRestoreReason] = useState('');
  const [restoreReasonError, setRestoreReasonError] = useState<string | null>(null);
  const [submittingRestore, setSubmittingRestore] = useState(false);

  const aiForm = useForm<AiFormValues>({
    resolver: zodResolver(aiSchema) as never,
    defaultValues: { mode: 'simulado', textLimitChars: 8000 },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const state = await fetchIntegrationsState();
      setData(state);
      aiForm.reset({
        mode: state.aiAgent.mode,
        textLimitChars: state.aiAgent.textLimitChars,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError({ message: err.message, supportCode: err.supportCode });
      } else {
        setLoadError({
          message: 'No fue posible cargar el estado de integraciones.',
          supportCode: 'SUP-INT-001',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [aiForm]);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleConfirmAiSave = async () => {
    if (!pendingAiValues) return;
    setSavingAi(true);
    setActionError(null);
    setFeedback(null);
    try {
      const updated = await saveAiAgentSettings(pendingAiValues);
      setData((prev) => (prev ? { ...prev, aiAgent: updated } : prev));
      aiForm.reset({ mode: updated.mode, textLimitChars: updated.textLimitChars });
      setPendingAiValues(null);
      setFeedback('Configuración del agente de IA guardada y registrada en auditoría.');
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible actualizar el agente de IA.', supportCode: 'SUP-INT-002' },
      );
      setPendingAiValues(null);
    } finally {
      setSavingAi(false);
    }
  };

  const handleConfirmBackup = async () => {
    setRunningBackup(true);
    setActionError(null);
    setFeedback(null);
    try {
      const run = await triggerManualBackup();
      setData((prev) => (prev ? { ...prev, backups: [run, ...prev.backups] } : prev));
      setBackupConfirmOpen(false);
      setFeedback(`Respaldo manual completado (${run.sizeLabel}) y registrado en auditoría.`);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible lanzar el respaldo manual.', supportCode: 'SUP-INT-003' },
      );
      setBackupConfirmOpen(false);
    } finally {
      setRunningBackup(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (restoreReason.trim().length < 10) {
      setRestoreReasonError('Escribe un motivo claro (mínimo 10 caracteres).');
      return;
    }
    setSubmittingRestore(true);
    setRestoreReasonError(null);
    setActionError(null);
    setFeedback(null);
    try {
      const { supportCode } = await submitRestorationRequest(restoreReason);
      setRestoreOpen(false);
      setRestoreReason('');
      setFeedback(
        `Solicitud de restauración registrada en auditoría. Referencia: ${supportCode}.`,
      );
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible registrar la solicitud.', supportCode: 'SUP-INT-004' },
      );
      setRestoreOpen(false);
    } finally {
      setSubmittingRestore(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando integraciones">
        <Skeleton className="h-7 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-6 space-y-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          title="No se pudo cargar Integraciones y continuidad"
          message={loadError?.message ?? 'Error inesperado al cargar los datos.'}
          supportCode={loadError?.supportCode ?? 'SUP-INT-001'}
          onRetry={() => {
            if (simulationMode === 'error' || simulationMode === 'loading') {
              setSimulationMode('normal');
            } else {
              void load();
            }
          }}
        />
      </div>
    );
  }

  const latestBackup = data.backups[0];

  return (
    <div className="space-y-5 animate-surface-enter">
      <PageBanner
        headingTag="h2"
        eyebrow="Continuidad"
        title="Integraciones y continuidad"
        subtitle="Configuración del agente de IA, correo de avisos, respaldos y solicitudes de restauración."
        icon={<Plug className="h-5 w-5" aria-hidden="true" />}
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-sm text-ok"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {actionError && (
        <ErrorState compact message={actionError.message} supportCode={actionError.supportCode} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Agente de IA */}
        <form
          onSubmit={aiForm.handleSubmit((values) => {
            setFeedback(null);
            setPendingAiValues(values);
          })}
          noValidate
          className="lg:col-span-7 rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-line">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <h3 className="text-base font-semibold text-accent">Agente de IA</h3>
            </div>
            {data.aiAgent.status === 'conectado' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ok">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Conectado</span>
              </span>
            ) : data.aiAgent.status === 'simulado' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-info">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Modo simulado</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-err">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sin conexión</span>
              </span>
            )}
          </div>

          <p className="text-xs text-ink-secondary leading-relaxed">
            Sugiere categoría, etiquetas y resumen al subir un documento. La persona siempre decide.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Modo de operación"
              htmlFor="ai-mode"
              error={aiForm.formState.errors.mode?.message}
            >
              <select
                id="ai-mode"
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                {...aiForm.register('mode')}
              >
                <option value="simulado">Simulado</option>
                <option value="real">Real</option>
              </select>
            </FormField>

            <FormField
              label="Límite de texto enviado (caracteres)"
              htmlFor="ai-limit"
              error={aiForm.formState.errors.textLimitChars?.message}
            >
              <TextInput
                id="ai-limit"
                type="number"
                min={1000}
                max={50000}
                className="tabular-nums"
                hasError={Boolean(aiForm.formState.errors.textLimitChars)}
                {...aiForm.register('textLimitChars')}
              />
            </FormField>
          </div>

          <div className="pt-2 border-t border-line flex justify-end">
            <Button type="submit" disabled={!aiForm.formState.isDirty}>
              Guardar cambios
            </Button>
          </div>
        </form>

        {/* Correo de avisos */}
        <section className="lg:col-span-5 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <h3 className="text-base font-semibold text-ink">Correo de avisos</h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${data.emailService.status === 'operativo' ? 'text-ok' : 'text-warn'}`}
            >
              {data.emailService.status === 'operativo' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{data.emailService.status === 'operativo' ? 'Operativo' : 'Degradado'}</span>
            </span>
          </div>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-ink-muted">Remitente configurado</dt>
              <dd className="font-mono text-ink mt-0.5">{data.emailService.sender}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Uso</dt>
              <dd className="text-ink-secondary text-xs mt-0.5 leading-relaxed">
                Invitaciones, restablecimiento de acceso y notificaciones de revisión documental.
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Respaldos y Restauración */}
      <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <DatabaseBackup className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
            <h3 className="text-base font-semibold text-ink">Respaldos y restauración</h3>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setBackupConfirmOpen(true)}>
              Lanzar respaldo ahora
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setRestoreReason('');
                setRestoreReasonError(null);
                setRestoreOpen(true);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Solicitar restauración</span>
            </Button>
          </div>
        </div>

        {latestBackup && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-ink-muted">Último respaldo</p>
              <p className="font-medium text-ink tabular-nums mt-0.5">
                {formatDateTime(latestBackup.at)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Resultado</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-ok">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {latestBackup.result === 'exitoso' ? 'Exitoso' : 'Con fallos'} ({latestBackup.trigger})
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Tamaño estimado</p>
              <p className="font-medium text-ink tabular-nums mt-0.5">{latestBackup.sizeLabel}</p>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingAiValues)}
        title="¿Guardar configuración del agente de IA?"
        description="El modo y límite de texto se aplicarán en las próximas sugerencias al subir archivos."
        confirmLabel="Confirmar y guardar"
        cancelLabel="Cancelar"
        loading={savingAi}
        auditNotice="Esta modificación quedará registrada en la auditoría de solo lectura."
        onConfirm={handleConfirmAiSave}
        onCancel={() => setPendingAiValues(null)}
      />

      <ConfirmDialog
        open={backupConfirmOpen}
        title="¿Lanzar respaldo manual ahora?"
        description="Se generará una copia de seguridad inmediata de la configuración y metadatos del aplicativo."
        confirmLabel="Ejecutar respaldo"
        cancelLabel="Cancelar"
        loading={runningBackup}
        auditNotice="La ejecución del respaldo quedará registrada en la auditoría de solo lectura."
        onConfirm={handleConfirmBackup}
        onCancel={() => setBackupConfirmOpen(false)}
      />

      <ConfirmDialog
        open={restoreOpen}
        title="Solicitar restauración"
        description="Esta solicitud requiere autorización explícita y quedará documentada para revisión operativa."
        confirmLabel="Enviar solicitud de restauración"
        cancelLabel="Cancelar"
        variant="danger"
        loading={submittingRestore}
        auditNotice="La solicitud y su motivo quedarán registrados en la auditoría de solo lectura."
        onConfirm={handleConfirmRestore}
        onCancel={() => setRestoreOpen(false)}
      >
        <FormField
          label="Motivo obligatorio"
          htmlFor="restore-reason"
          required
          error={restoreReasonError ?? undefined}
        >
          <textarea
            id="restore-reason"
            rows={3}
            value={restoreReason}
            onChange={(e) => {
              setRestoreReason(e.target.value);
              if (restoreReasonError) setRestoreReasonError(null);
            }}
            placeholder="Describe qué incidente o cambio motiva la restauración…"
            className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </FormField>
      </ConfirmDialog>
    </div>
  );
}
