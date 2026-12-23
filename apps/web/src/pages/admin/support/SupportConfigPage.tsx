import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Settings } from 'lucide-react';
import { fetchSupportConfig, saveSupportConfig } from '../../../api/supportOps';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  TextInput,
  ToggleSwitch,
} from '../../../components/ui';

const configSchema = z.object({
  notifyNewTicket: z.boolean(),
  notifyHighPriority: z.boolean(),
  notifyServiceFailure: z.boolean(),
  notifyUnansweredTicket: z.boolean(),
  apiLatencyThresholdMs: z.coerce
    .number({ message: 'Ingresa un número válido.' })
    .int('Usa milisegundos enteros.')
    .min(50, 'Mínimo 50 ms.')
    .max(5000, 'Máximo 5,000 ms.'),
  slaHighHours: z.coerce.number().int().min(1, 'Mínimo 1 hora.').max(72),
  slaMediumDays: z.coerce.number().int().min(1, 'Mínimo 1 día.').max(15),
  slaLowDays: z.coerce.number().int().min(1, 'Mínimo 1 día.').max(30),
});

type SupportConfigValues = z.infer<typeof configSchema>;

export function SupportConfigPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; supportCode: string } | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingValues, setPendingValues] = useState<SupportConfigValues | null>(null);
  const [saving, setSaving] = useState(false);

  const form = useForm<SupportConfigValues>({
    resolver: zodResolver(configSchema) as never,
    defaultValues: {
      notifyNewTicket: true,
      notifyHighPriority: true,
      notifyServiceFailure: true,
      notifyUnansweredTicket: true,
      apiLatencyThresholdMs: 300,
      slaHighHours: 4,
      slaMediumDays: 1,
      slaLowDays: 3,
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchSupportConfig();
      form.reset(data);
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar la configuración de soporte.', supportCode: 'SUP-SCFG-001' },
      );
    } finally {
      setLoading(false);
    }
  }, [form]);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleConfirmSave = async () => {
    if (!pendingValues) return;
    setSaving(true);
    setSaveError(null);
    setFeedback(null);
    try {
      const saved = await saveSupportConfig(pendingValues);
      form.reset(saved);
      setPendingValues(null);
      setFeedback('Configuración de Soporte guardada y registrada en auditoría.');
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible guardar la configuración.', supportCode: 'SUP-SCFG-002' },
      );
      setPendingValues(null);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando configuración de soporte">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          message={loadError.message}
          supportCode={loadError.supportCode}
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

  return (
    <div className="space-y-5 animate-surface-enter">
      <PageBanner
        headingTag="h2"
        eyebrow="Operación"
        title="Configuración de Soporte"
        subtitle="Avisos del equipo, umbral de respuesta de la API y objetivos de primera respuesta."
        icon={<Settings className="h-5 w-5" aria-hidden="true" />}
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

      {saveError && (
        <ErrorState compact message={saveError.message} supportCode={saveError.supportCode} />
      )}

      <form
        onSubmit={form.handleSubmit((values) => {
          setFeedback(null);
          setPendingValues(values);
        })}
        noValidate
        className="space-y-5"
      >
        <section className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-2">
          <h3 className="text-base font-semibold text-accent pb-2 border-b border-line">
            Avisos para Soporte
          </h3>

          <div className="divide-y divide-line">
            <div className="py-2.5">
              <Controller
                control={form.control}
                name="notifyNewTicket"
                render={({ field }) => (
                  <ToggleSwitch
                    id="sup-n-new"
                    checked={field.value}
                    onChange={field.onChange}
                    label="Ticket nuevo"
                    description="Notifica cuando se recibe un nuevo reporte desde la PWA."
                  />
                )}
              />
            </div>

            <div className="py-2.5">
              <Controller
                control={form.control}
                name="notifyHighPriority"
                render={({ field }) => (
                  <ToggleSwitch
                    id="sup-n-high"
                    checked={field.value}
                    onChange={field.onChange}
                    label="Prioridad alta"
                    description="Envía aviso inmediato cuando un ticket se clasifica como Alta."
                  />
                )}
              />
            </div>

            <div className="py-2.5">
              <Controller
                control={form.control}
                name="notifyServiceFailure"
                render={({ field }) => (
                  <ToggleSwitch
                    id="sup-n-fail"
                    checked={field.value}
                    onChange={field.onChange}
                    label="Servicio con fallas"
                    description="Alerta si algún componente supera el umbral o deja de responder."
                  />
                )}
              />
            </div>

            <div className="py-2.5">
              <Controller
                control={form.control}
                name="notifyUnansweredTicket"
                render={({ field }) => (
                  <ToggleSwitch
                    id="sup-n-unans"
                    checked={field.value}
                    onChange={field.onChange}
                    label="Ticket sin respuesta"
                    description="Recuerda cuando un ticket abierto supera 24 horas sin respuesta."
                  />
                )}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-5">
          <h3 className="text-base font-semibold text-ink pb-2 border-b border-line">
            Umbral y tiempos objetivo
          </h3>

          <div className="max-w-xs">
            <FormField
              label="Umbral de respuesta de la API (ms)"
              htmlFor="sup-api-ms"
              hint="Si la API supera este valor en Salud del sistema, se marca como Lenta."
              error={form.formState.errors.apiLatencyThresholdMs?.message}
            >
              <TextInput
                id="sup-api-ms"
                type="number"
                min={50}
                max={5000}
                className="tabular-nums"
                hasError={Boolean(form.formState.errors.apiLatencyThresholdMs)}
                {...form.register('apiLatencyThresholdMs')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-line">
            <FormField
              label="Primera respuesta — Alta (horas)"
              htmlFor="sup-sla-high"
              error={form.formState.errors.slaHighHours?.message}
            >
              <TextInput
                id="sup-sla-high"
                type="number"
                min={1}
                max={72}
                className="tabular-nums"
                hasError={Boolean(form.formState.errors.slaHighHours)}
                {...form.register('slaHighHours')}
              />
            </FormField>

            <FormField
              label="Primera respuesta — Media (días)"
              htmlFor="sup-sla-med"
              error={form.formState.errors.slaMediumDays?.message}
            >
              <TextInput
                id="sup-sla-med"
                type="number"
                min={1}
                max={15}
                className="tabular-nums"
                hasError={Boolean(form.formState.errors.slaMediumDays)}
                {...form.register('slaMediumDays')}
              />
            </FormField>

            <FormField
              label="Primera respuesta — Baja (días)"
              htmlFor="sup-sla-low"
              error={form.formState.errors.slaLowDays?.message}
            >
              <TextInput
                id="sup-sla-low"
                type="number"
                min={1}
                max={30}
                className="tabular-nums"
                hasError={Boolean(form.formState.errors.slaLowDays)}
                {...form.register('slaLowDays')}
              />
            </FormField>
          </div>
        </section>

        <div className="flex justify-end">
          <Button type="submit" disabled={!form.formState.isDirty}>
            Guardar cambios
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(pendingValues)}
        title="¿Guardar configuración de Soporte?"
        description="El nuevo umbral de API y los tiempos objetivo se aplicarán de inmediato."
        confirmLabel="Confirmar y guardar"
        cancelLabel="Cancelar"
        loading={saving}
        auditNotice="Estos cambios quedarán registrados en la auditoría."
        onConfirm={handleConfirmSave}
        onCancel={() => setPendingValues(null)}
      />
    </div>
  );
}
