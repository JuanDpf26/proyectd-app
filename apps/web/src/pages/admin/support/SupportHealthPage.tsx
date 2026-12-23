import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  HardDrive,
  Megaphone,
  Plus,
  RefreshCw,
  Server,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  IncidentSeverity,
  IncidentStatus,
  ServiceIncident,
  ServiceName,
  SystemHealthPayload,
  createIncident,
  fetchSystemHealth,
  publishServiceBanner,
  runSystemHealthCheck,
  updateIncident,
  withdrawServiceBanner,
} from '../../../api/supportOps';
import { SystemHealthLevel } from '../../../api/support';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDateTime } from '../../../utils/format';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  TextInput,
} from '../../../components/ui';

const incidentSchema = z.object({
  title: z.string().trim().min(5, 'Escribe un título claro (mínimo 5 caracteres).').max(120),
  service: z.enum(['Base de datos', 'API', 'Almacenamiento', 'Agente de IA']),
  severity: z.enum(['baja', 'media', 'alta']),
  description: z.string().trim().min(10, 'Describe qué ocurre (mínimo 10 caracteres).').max(400),
});

type IncidentFormValues = z.infer<typeof incidentSchema>;

const SERVICE_ICONS: Record<ServiceName, typeof Database> = {
  'Base de datos': Database,
  API: Server,
  Almacenamiento: HardDrive,
  'Agente de IA': Sparkles,
};

function HealthStatusText({ status }: { status: SystemHealthLevel }) {
  if (status === 'en_linea') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>En línea</span>
      </span>
    );
  }
  if (status === 'lenta') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warn">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Lenta</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-err">
      <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Con fallas</span>
    </span>
  );
}

function IncidentStatusText({ status }: { status: IncidentStatus }) {
  if (status === 'cerrado') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ok">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Cerrado</span>
      </span>
    );
  }
  if (status === 'mitigado') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warn">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Mitigado</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-err">
      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Abierto</span>
    </span>
  );
}

export function SupportHealthPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [data, setData] = useState<SystemHealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [updateNote, setUpdateNote] = useState('');
  const [updateStatus, setUpdateStatus] = useState<IncidentStatus>('mitigado');
  const [updatingIncident, setUpdatingIncident] = useState(false);

  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [bannerText, setBannerText] = useState(
    'Presentamos demoras temporales en la carga de archivos. Nuestro equipo ya lo está atendiendo.',
  );
  const [bannerIncidentId, setBannerIncidentId] = useState<string>('');
  const [savingBanner, setSavingBanner] = useState(false);
  const [withdrawConfirm, setWithdrawConfirm] = useState(false);

  const form = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentSchema),
    defaultValues: { title: '', service: 'API', severity: 'media', description: '' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchSystemHealth(range);
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible consultar la salud del sistema.', supportCode: 'SUP-SLD-001' },
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleCheckNow = async () => {
    setChecking(true);
    setFeedback(null);
    try {
      const updated = await runSystemHealthCheck(range);
      setData(updated);
      setFeedback('Revisión de servicios completada.');
    } finally {
      setChecking(false);
    }
  };

  const handleCreateIncident = async (values: IncidentFormValues) => {
    const created = await createIncident(values);
    setData((prev) =>
      prev ? { ...prev, incidents: [created, ...prev.incidents] } : prev,
    );
    setShowIncidentForm(false);
    setSelectedIncidentId(created.id);
    form.reset({ title: '', service: 'API', severity: 'media', description: '' });
    setFeedback(`Incidente «${created.title}» registrado.`);
  };

  const handleUpdateIncident = async (incident: ServiceIncident) => {
    if (updateNote.trim().length < 5) return;
    setUpdatingIncident(true);
    try {
      const updated = await updateIncident({
        id: incident.id,
        note: updateNote,
        status: updateStatus,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              incidents: prev.incidents.map((i) => (i.id === updated.id ? updated : i)),
              banner: prev.banner?.incidentId === updated.id && updated.status === 'cerrado' ? null : prev.banner,
            }
          : prev,
      );
      setUpdateNote('');
      setFeedback(`Cronología actualizada (${updated.status}).`);
    } finally {
      setUpdatingIncident(false);
    }
  };

  const handlePublishBanner = async () => {
    if (!bannerText.trim() || !bannerIncidentId) return;
    setSavingBanner(true);
    try {
      const published = await publishServiceBanner(bannerIncidentId, bannerText);
      setData((prev) => (prev ? { ...prev, banner: published } : prev));
      setBannerModalOpen(false);
      setFeedback('Aviso de servicio publicado en la parte superior de toda la app.');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleWithdrawBanner = async () => {
    setSavingBanner(true);
    try {
      await withdrawServiceBanner();
      setData((prev) => (prev ? { ...prev, banner: null } : prev));
      setWithdrawConfirm(false);
      setFeedback('Aviso de servicio retirado.');
    } finally {
      setSavingBanner(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando salud del sistema">
        <Skeleton className="h-7 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-6 w-20" />
            </div>
          ))}
        </div>
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          message={error?.message ?? 'Error al cargar salud del sistema.'}
          supportCode={error?.supportCode ?? 'SUP-SLD-001'}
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

  const openIncidents = data.incidents.filter((i) => i.status !== 'cerrado');
  const selectedIncident = data.incidents.find((i) => i.id === selectedIncidentId) ?? null;

  return (
    <div className="space-y-6 animate-surface-enter">
      {/* Encabezado */}
      <PageBanner
        headingTag="h2"
        eyebrow="Monitoreo"
        title="Salud del sistema"
        icon={<Activity className="h-5 w-5" aria-hidden="true" />}
        meta={
          <span className="tabular-nums text-accent-sky">
            Última revisión: {formatDateTime(data.lastCheckedAt)} · Umbral API: {data.apiThresholdMs} ms
          </span>
        }
        actions={
          <Button
            variant="secondary"
            onClick={handleCheckNow}
            loading={checking}
            className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Revisar ahora</span>
          </Button>
        }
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

      {/* 4 tarjetas de servicio */}
      <section aria-label="Estado de servicios" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.services.map((service) => {
          const Icon = SERVICE_ICONS[service.name];
          return (
            <div
              key={service.id}
              className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">{service.name}</span>
                <Icon className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              </div>
              <HealthStatusText status={service.status} />
              <p className="text-xs text-ink-secondary tabular-nums">
                Respuesta: <span className="font-semibold text-ink">{service.responseMs} ms</span>
                {service.name === 'API' && service.responseMs > data.apiThresholdMs && (
                  <span className="block text-warn mt-0.5">
                    Supera el umbral de {data.apiThresholdMs} ms
                  </span>
                )}
              </p>
            </div>
          );
        })}
      </section>

      {/* Tabla Últimos errores */}
      <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h3 className="text-base font-semibold text-ink">Últimos errores</h3>
          <p className="text-xs text-ink-muted mt-0.5">Mensajes genéricos sin datos sensibles.</p>
        </div>

        {data.recentErrors.length === 0 ? (
          <EmptyState
            title="Sin errores recientes"
            description="Los fallos genéricos detectados en los servicios aparecerán aquí."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-subtle/60">
                  <th scope="col" className="px-5 py-2.5 text-xs font-medium text-ink-secondary whitespace-nowrap">
                    Hora
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-xs font-medium text-ink-secondary whitespace-nowrap">
                    Servicio
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-xs font-medium text-ink-secondary whitespace-nowrap">
                    Código de soporte
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-xs font-medium text-ink-secondary">
                    Mensaje genérico
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.recentErrors.map((err) => (
                  <tr key={err.id} className="hover:bg-subtle/40">
                    <td className="px-5 py-2.5 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatDateTime(err.time)}
                    </td>
                    <td className="px-5 py-2.5 text-sm text-ink whitespace-nowrap">
                      {err.service}
                    </td>
                    <td className="px-5 py-2.5 text-xs font-mono font-semibold text-accent tabular-nums whitespace-nowrap">
                      {err.supportCode}
                    </td>
                    <td className="px-5 py-2.5 text-sm text-ink-secondary">{err.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Incidentes + Aviso global */}
      <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-line">
          <div>
            <h3 className="text-base font-semibold text-ink">Incidentes</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Registro con cronología y aviso global opcional mientras haya un incidente abierto.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.banner ? (
              <Button variant="secondary" size="sm" onClick={() => setWithdrawConfirm(true)}>
                Retirar aviso de servicio
              </Button>
            ) : openIncidents.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setBannerIncidentId(openIncidents[0].id);
                  setBannerModalOpen(true);
                }}
              >
                <Megaphone className="h-4 w-4" aria-hidden="true" />
                <span>Publicar aviso de servicio</span>
              </Button>
            ) : null}

            <Button size="sm" onClick={() => setShowIncidentForm((prev) => !prev)}>
              {showIncidentForm ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Cerrar</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Registrar incidente</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {data.banner && (
          <div className="rounded-lg border border-warn-line bg-warn-surface px-3.5 py-2.5 text-xs text-warn flex items-start gap-2">
            <Megaphone className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <span className="font-semibold">Aviso publicado actualmente:</span> {data.banner.text}
            </span>
          </div>
        )}

        {showIncidentForm && (
          <form
            onSubmit={form.handleSubmit(handleCreateIncident)}
            noValidate
            className="rounded-lg border border-accent-line bg-subtle/40 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <FormField
                  label="Título"
                  htmlFor="inc-title"
                  required
                  error={form.formState.errors.title?.message}
                >
                  <TextInput
                    id="inc-title"
                    placeholder="Ej. Intermitencia en el servicio de correo"
                    hasError={Boolean(form.formState.errors.title)}
                    {...form.register('title')}
                  />
                </FormField>
              </div>
              <FormField label="Servicio afectado" htmlFor="inc-service" required>
                <select
                  id="inc-service"
                  className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
                  {...form.register('service')}
                >
                  <option value="Base de datos">Base de datos</option>
                  <option value="API">API</option>
                  <option value="Almacenamiento">Almacenamiento</option>
                  <option value="Agente de IA">Agente de IA</option>
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField label="Gravedad" htmlFor="inc-severity" required>
                <select
                  id="inc-severity"
                  className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
                  {...form.register('severity')}
                >
                  <option value="baja">Baja</option>
                  <option value="media">Media</option>
                  <option value="alta">Alta</option>
                </select>
              </FormField>
              <div className="sm:col-span-2">
                <FormField
                  label="Descripción"
                  htmlFor="inc-desc"
                  required
                  error={form.formState.errors.description?.message}
                >
                  <TextInput
                    id="inc-desc"
                    placeholder="Resume qué se observa y alcance…"
                    hasError={Boolean(form.formState.errors.description)}
                    {...form.register('description')}
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowIncidentForm(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" loading={form.formState.isSubmitting}>
                Guardar incidente
              </Button>
            </div>
          </form>
        )}

        {data.incidents.length === 0 ? (
          <EmptyState
            title="Sin incidentes registrados"
            description="Registra un incidente cuando algún servicio requiera seguimiento y comunicación."
          />
        ) : (
          <ul className="divide-y divide-line">
            {data.incidents.map((incident) => {
              const isExpanded = selectedIncident?.id === incident.id;
              return (
                <li key={incident.id} className="py-3.5 first:pt-1 last:pb-1 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm font-semibold text-ink">{incident.title}</span>
                        <IncidentStatusText status={incident.status} />
                      </div>
                      <p className="text-xs text-ink-secondary mt-0.5 tabular-nums">
                        {incident.service} · Gravedad {incident.severity} · Inicio{' '}
                        {formatDateTime(incident.startedAt)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedIncidentId(isExpanded ? null : incident.id);
                        setUpdateStatus(incident.status === 'abierto' ? 'mitigado' : 'cerrado');
                        setUpdateNote('');
                      }}
                    >
                      {isExpanded ? 'Ocultar cronología' : 'Ver cronología'}
                    </Button>
                  </div>

                  {isExpanded && (
                    <div className="rounded-lg border border-line bg-subtle/40 p-4 space-y-4">
                      <p className="text-sm text-ink-secondary">{incident.description}</p>
                      <ol className="space-y-2 border-t border-line pt-3">
                        {incident.timeline.map((step) => (
                          <li key={step.id} className="text-xs text-ink-secondary flex flex-col sm:flex-row sm:justify-between gap-1">
                            <span>
                              <span className="font-semibold text-ink">{step.author}</span>{' '}
                              ({step.statusAfter}): {step.note}
                            </span>
                            <span className="tabular-nums text-ink-muted shrink-0">
                              {formatDateTime(step.at)}
                            </span>
                          </li>
                        ))}
                      </ol>

                      {incident.status !== 'cerrado' && (
                        <div className="border-t border-line pt-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                          <div className="sm:col-span-6">
                            <TextInput
                              aria-label="Nueva actualización del incidente"
                              placeholder="Escribe una actualización…"
                              value={updateNote}
                              onChange={(e) => setUpdateNote(e.target.value)}
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <select
                              aria-label="Nuevo estado del incidente"
                              value={updateStatus}
                              onChange={(e) => setUpdateStatus(e.target.value as IncidentStatus)}
                              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
                            >
                              <option value="abierto">Abierto</option>
                              <option value="mitigado">Mitigado</option>
                              <option value="cerrado">Cerrado</option>
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <Button
                              size="sm"
                              className="w-full"
                              loading={updatingIncident}
                              disabled={updateNote.trim().length < 5}
                              onClick={() => handleUpdateIncident(incident)}
                            >
                              Actualizar
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Historial de fallas */}
      <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-line">
          <h3 className="text-base font-semibold text-ink">Historial de fallas</h3>
          <div className="inline-flex items-center gap-1 rounded-lg bg-subtle p-1">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={[
                  'px-3 py-1 rounded-lg text-xs font-medium cursor-pointer',
                  range === r ? 'bg-surface text-accent shadow-[var(--shadow-card)]' : 'text-ink-secondary hover:text-ink',
                ].join(' ')}
              >
                {r === '7d' ? '7 días' : r === '30d' ? '30 días' : '90 días'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold text-ink-secondary mb-3">Por servicio</h4>
            <ul className="space-y-2.5">
              {data.failuresByService.map((row) => {
                const max = Math.max(...data.failuresByService.map((r) => r.count), 1);
                return (
                  <li key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-ink font-medium">{row.label}</span>
                      <span className="tabular-nums text-ink-secondary">{row.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${(row.count / max) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-ink-secondary mb-3">Por categoría de ticket</h4>
            <ul className="space-y-2.5">
              {data.failuresByCategory.map((row) => {
                const max = Math.max(...data.failuresByCategory.map((r) => r.count), 1);
                return (
                  <li key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-ink font-medium">{row.label}</span>
                      <span className="tabular-nums text-ink-secondary">{row.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent-cyan"
                        style={{ width: `${(row.count / max) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Publicar aviso de servicio con vista previa */}
      <ConfirmDialog
        open={bannerModalOpen}
        title="Publicar aviso de servicio"
        description="El texto aparecerá como una banda en la parte superior de toda la app (PWA y BackOffice) hasta que se retire o se cierre el incidente."
        confirmLabel="Publicar aviso"
        cancelLabel="Cancelar"
        loading={savingBanner}
        auditNotice="La publicación del aviso quedará registrada en auditoría."
        onConfirm={handlePublishBanner}
        onCancel={() => setBannerModalOpen(false)}
      >
        <div className="space-y-3">
          <FormField label="Texto corto del aviso" htmlFor="svc-banner-text" required>
            <textarea
              id="svc-banner-text"
              rows={2}
              maxLength={180}
              value={bannerText}
              onChange={(e) => setBannerText(e.target.value)}
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
            />
          </FormField>

          <div className="space-y-1">
            <p className="text-xs font-medium text-ink-muted">Vista previa</p>
            <div className="rounded-lg border border-warn-line bg-warn-surface px-3 py-2 text-xs text-warn flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{bannerText.trim() || 'Escribe un texto para previsualizar.'}</span>
            </div>
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={withdrawConfirm}
        title="¿Retirar aviso de servicio?"
        description="La banda informativa dejará de mostrarse en el BackOffice y en la PWA."
        confirmLabel="Retirar aviso"
        cancelLabel="Cancelar"
        loading={savingBanner}
        auditNotice="El retiro quedará registrado en auditoría."
        onConfirm={handleWithdrawBanner}
        onCancel={() => setWithdrawConfirm(false)}
      />
    </div>
  );
}
