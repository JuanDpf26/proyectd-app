import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Package,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  SecurityStatusSnapshot,
  fetchSecuritySettings,
  saveSecurityPolicy,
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
  ToggleSwitch,
} from '../../components/ui';

const securitySchema = z.object({
  mfaRequired: z.boolean(),
  sessionDurationMinutes: z.coerce
    .number({ message: 'Ingresa un número válido.' })
    .int('Usa minutos enteros.')
    .min(5, 'Mínimo 5 minutos.')
    .max(480, 'Máximo 480 minutos (8 horas).'),
  passwordMinLength: z.coerce
    .number({ message: 'Ingresa un número válido.' })
    .int('Usa un número entero.')
    .min(8, 'Mínimo 8 caracteres.')
    .max(64, 'Máximo 64 caracteres.'),
  requireUppercase: z.boolean(),
  requireNumbers: z.boolean(),
  requireSymbols: z.boolean(),
  maxCodeAttempts: z.coerce
    .number({ message: 'Ingresa un número válido.' })
    .int('Usa un número entero.')
    .min(3, 'Mínimo 3 intentos.')
    .max(10, 'Máximo 10 intentos.'),
  lockoutMinutes: z.coerce
    .number({ message: 'Ingresa un número válido.' })
    .int('Usa minutos enteros.')
    .min(5, 'Mínimo 5 minutos.')
    .max(120, 'Máximo 120 minutos.'),
});

type SecurityFormValues = z.infer<typeof securitySchema>;

export function AdminSecurityPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [statusSnapshot, setStatusSnapshot] = useState<SecurityStatusSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; supportCode: string } | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; supportCode: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [pendingValues, setPendingValues] = useState<SecurityFormValues | null>(null);
  const [saving, setSaving] = useState(false);

  const form = useForm<SecurityFormValues>({
    resolver: zodResolver(securitySchema) as never,
    defaultValues: {
      mfaRequired: true,
      sessionDurationMinutes: 60,
      passwordMinLength: 12,
      requireUppercase: true,
      requireNumbers: true,
      requireSymbols: true,
      maxCodeAttempts: 5,
      lockoutMinutes: 15,
    },
    mode: 'onSubmit',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchSecuritySettings();
      form.reset(data.policy);
      setStatusSnapshot(data.status);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError({ message: err.message, supportCode: err.supportCode });
      } else {
        setLoadError({
          message: 'No fue posible cargar la configuración de seguridad.',
          supportCode: 'SUP-SEG-001',
        });
      }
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
    setSuccessMsg(null);
    try {
      const saved = await saveSecurityPolicy(pendingValues);
      form.reset(saved);
      setPendingValues(null);
      setSuccessMsg('Política de seguridad guardada y registrada en auditoría.');
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError({ message: err.message, supportCode: err.supportCode });
      } else {
        setSaveError({
          message: 'No fue posible guardar los cambios de seguridad.',
          supportCode: 'SUP-SEG-002',
        });
      }
      setPendingValues(null);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando seguridad">
        <Skeleton className="h-7 w-40" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-xl border border-line bg-surface p-6 space-y-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
          <div className="lg:col-span-4 rounded-xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-5 w-40" />
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          title="No se pudo cargar Seguridad"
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
        eyebrow="Protección"
        title="Seguridad"
        subtitle="Define las reglas de acceso, sesiones y fortaleza de contraseñas del aplicativo."
        icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
      />

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-sm text-ok"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {saveError && (
        <ErrorState compact message={saveError.message} supportCode={saveError.supportCode} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={form.handleSubmit((values) => {
            setSuccessMsg(null);
            setPendingValues(values);
          })}
          noValidate
          className="lg:col-span-8 rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-6"
        >
          {/* Acceso y sesión */}
          <section className="space-y-4">
            <h3 className="text-base font-semibold text-accent pb-2 border-b border-line">
              Acceso y sesión
            </h3>

            <Controller
              control={form.control}
              name="mfaRequired"
              render={({ field }) => (
                <ToggleSwitch
                  id="sec-mfa"
                  checked={field.value}
                  onChange={field.onChange}
                  label="Verificación en dos pasos obligatoria"
                  description="Solicita el código de 6 dígitos en cada inicio de sesión para todos los roles."
                />
              )}
            />

            <div className="max-w-xs">
              <FormField
                label="Duración de la sesión (minutos)"
                htmlFor="sec-session-duration"
                required
                error={form.formState.errors.sessionDurationMinutes?.message}
              >
                <TextInput
                  id="sec-session-duration"
                  type="number"
                  min={5}
                  max={480}
                  className="tabular-nums"
                  hasError={Boolean(form.formState.errors.sessionDurationMinutes)}
                  {...form.register('sessionDurationMinutes')}
                />
              </FormField>
            </div>
          </section>

          {/* Política de contraseñas */}
          <section className="space-y-4">
            <h3 className="text-base font-semibold text-ink pb-2 border-b border-line">
              Política de contraseñas
            </h3>

            <div className="max-w-xs">
              <FormField
                label="Largo mínimo de caracteres"
                htmlFor="sec-pwd-length"
                required
                hint="Recomendado: 12 o más caracteres."
                error={form.formState.errors.passwordMinLength?.message}
              >
                <TextInput
                  id="sec-pwd-length"
                  type="number"
                  min={8}
                  max={64}
                  className="tabular-nums"
                  hasError={Boolean(form.formState.errors.passwordMinLength)}
                  {...form.register('passwordMinLength')}
                />
              </FormField>
            </div>

            <div className="divide-y divide-line border-t border-b border-line">
              <div className="py-2.5">
                <Controller
                  control={form.control}
                  name="requireUppercase"
                  render={({ field }) => (
                    <ToggleSwitch
                      id="sec-pwd-upper"
                      checked={field.value}
                      onChange={field.onChange}
                      label="Exigir mayúsculas"
                    />
                  )}
                />
              </div>
              <div className="py-2.5">
                <Controller
                  control={form.control}
                  name="requireNumbers"
                  render={({ field }) => (
                    <ToggleSwitch
                      id="sec-pwd-numbers"
                      checked={field.value}
                      onChange={field.onChange}
                      label="Exigir números"
                    />
                  )}
                />
              </div>
              <div className="py-2.5">
                <Controller
                  control={form.control}
                  name="requireSymbols"
                  render={({ field }) => (
                    <ToggleSwitch
                      id="sec-pwd-symbols"
                      checked={field.value}
                      onChange={field.onChange}
                      label="Exigir símbolos"
                    />
                  )}
                />
              </div>
            </div>
          </section>

          {/* Bloqueo por intentos */}
          <section className="space-y-4">
            <h3 className="text-base font-semibold text-ink pb-2 border-b border-line">
              Protección del código de verificación
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Intentos del código antes del bloqueo"
                htmlFor="sec-max-attempts"
                required
                error={form.formState.errors.maxCodeAttempts?.message}
              >
                <TextInput
                  id="sec-max-attempts"
                  type="number"
                  min={3}
                  max={10}
                  className="tabular-nums"
                  hasError={Boolean(form.formState.errors.maxCodeAttempts)}
                  {...form.register('maxCodeAttempts')}
                />
              </FormField>

              <FormField
                label="Tiempo de bloqueo (minutos)"
                htmlFor="sec-lockout-min"
                required
                error={form.formState.errors.lockoutMinutes?.message}
              >
                <TextInput
                  id="sec-lockout-min"
                  type="number"
                  min={5}
                  max={120}
                  className="tabular-nums"
                  hasError={Boolean(form.formState.errors.lockoutMinutes)}
                  {...form.register('lockoutMinutes')}
                />
              </FormField>
            </div>
          </section>

          <div className="pt-3 border-t border-line flex items-center justify-end gap-3">
            <Button type="submit" disabled={!form.formState.isDirty}>
              Guardar cambios
            </Button>
          </div>
        </form>

        {/* Tarjeta de solo lectura: Estado de seguridad */}
        <aside
          aria-labelledby="heading-estado-seguridad"
          className="lg:col-span-4 rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4"
        >
          <div className="pb-3 border-b border-line">
            <h3 id="heading-estado-seguridad" className="text-base font-semibold text-ink">
              Estado de seguridad
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">Solo lectura</p>
          </div>

          {statusSnapshot && (
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-2.5">
                <CalendarClock className="h-4 w-4 text-accent mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-ink-muted">Última revisión</p>
                  <p className="font-medium text-ink tabular-nums">
                    {formatDateTime(statusSnapshot.lastReviewDate)}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                {statusSnapshot.criticalFindings === 0 ? (
                  <ShieldCheck className="h-4 w-4 text-ok mt-0.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-err mt-0.5 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <p className="text-xs text-ink-muted">Hallazgos críticos abiertos</p>
                  <p
                    className={`font-semibold tabular-nums ${statusSnapshot.criticalFindings === 0 ? 'text-ok' : 'text-err'}`}
                  >
                    {statusSnapshot.criticalFindings}{' '}
                    {statusSnapshot.criticalFindings === 0 ? '· Sin pendientes' : '· Atención inmediata'}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`h-4 w-4 mt-0.5 shrink-0 ${statusSnapshot.highFindings > 0 ? 'text-warn' : 'text-ok'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-ink-muted">Hallazgos altos abiertos</p>
                  <p
                    className={`font-semibold tabular-nums ${statusSnapshot.highFindings > 0 ? 'text-warn' : 'text-ok'}`}
                  >
                    {statusSnapshot.highFindings}{' '}
                    {statusSnapshot.highFindings > 0 ? '· En seguimiento' : '· Ninguno'}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Package
                  className={`h-4 w-4 mt-0.5 shrink-0 ${statusSnapshot.pendingPatches > 0 ? 'text-orange' : 'text-ok'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-ink-muted">Parches de dependencias pendientes</p>
                  <p
                    className={`font-semibold tabular-nums ${statusSnapshot.pendingPatches > 0 ? 'text-orange' : 'text-ok'}`}
                  >
                    {statusSnapshot.pendingPatches}{' '}
                    {statusSnapshot.pendingPatches > 0 ? '· Por aplicar' : '· Al día'}
                  </p>
                </div>
              </li>
            </ul>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingValues)}
        title="¿Guardar política de seguridad?"
        description="Los cambios se aplicarán de inmediato para los siguientes inicios de sesión y verificaciones."
        confirmLabel="Confirmar y guardar"
        cancelLabel="Cancelar"
        loading={saving}
        auditNotice="Esta modificación quedará registrada en la auditoría de solo lectura."
        onConfirm={handleConfirmSave}
        onCancel={() => setPendingValues(null)}
      />
    </div>
  );
}
