import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, CheckCircle2, Plus, Settings, X } from 'lucide-react';
import { fetchGlobalConfig, saveGlobalConfig } from '../../api/adminSettings';
import { useSession } from '../../context/SessionContext';
import { ApiError } from '../../types';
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

const configSchema = z.object({
  maxFileSizeMb: z.coerce
    .number({ message: 'Ingresa un tamaño válido.' })
    .int('Usa un número entero.')
    .min(1, 'Mínimo 1 MB.')
    .max(200, 'Máximo 200 MB.'),
  allowedFileTypes: z.array(z.string()).min(1, 'Debe haber al menos un tipo permitido.'),
  allowedEmailDomains: z.array(z.string()).min(1, 'Debe haber al menos un dominio de correo.'),
  allowedLinkDomains: z.array(z.string()).min(1, 'Debe haber al menos un dominio para enlaces.'),
  maintenanceEnabled: z.boolean(),
  maintenanceMessage: z
    .string()
    .trim()
    .min(10, 'Escribe un mensaje claro (mínimo 10 caracteres).')
    .max(280, 'Máximo 280 caracteres.'),
  auditRetentionMonths: z.coerce.number().int().min(6).max(120),
});

type ConfigFormValues = z.infer<typeof configSchema>;

export function AdminConfigPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; supportCode: string } | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; supportCode: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingValues, setPendingValues] = useState<ConfigFormValues | null>(null);
  const [saving, setSaving] = useState(false);

  const [newFileType, setNewFileType] = useState('');
  const [newEmailDomain, setNewEmailDomain] = useState('');
  const [newLinkDomain, setNewLinkDomain] = useState('');

  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configSchema) as never,
    defaultValues: {
      maxFileSizeMb: 25,
      allowedFileTypes: [],
      allowedEmailDomains: [],
      allowedLinkDomains: [],
      maintenanceEnabled: false,
      maintenanceMessage: '',
      auditRetentionMonths: 24,
    },
    mode: 'onSubmit',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchGlobalConfig();
      form.reset(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError({ message: err.message, supportCode: err.supportCode });
      } else {
        setLoadError({
          message: 'No fue posible cargar la configuración global.',
          supportCode: 'SUP-CFG-001',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [form]);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const fileTypes = form.watch('allowedFileTypes');
  const emailDomains = form.watch('allowedEmailDomains');
  const linkDomains = form.watch('allowedLinkDomains');
  const maintenanceEnabled = form.watch('maintenanceEnabled');
  const maintenanceMessage = form.watch('maintenanceMessage');

  const addChip = (
    field: 'allowedFileTypes' | 'allowedEmailDomains' | 'allowedLinkDomains',
    raw: string,
    transform: (s: string) => string,
    clear: () => void,
  ) => {
    const cleaned = transform(raw.trim());
    if (!cleaned) return;
    const current = form.getValues(field);
    if (!current.includes(cleaned)) {
      form.setValue(field, [...current, cleaned], { shouldDirty: true, shouldValidate: true });
    }
    clear();
  };

  const removeChip = (
    field: 'allowedFileTypes' | 'allowedEmailDomains' | 'allowedLinkDomains',
    target: string,
  ) => {
    const current = form.getValues(field);
    form.setValue(
      field,
      current.filter((item) => item !== target),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const handleConfirmSave = async () => {
    if (!pendingValues) return;
    setSaving(true);
    setSaveError(null);
    setSuccessMsg(null);
    try {
      const saved = await saveGlobalConfig(pendingValues);
      form.reset(saved);
      setPendingValues(null);
      setSuccessMsg('Configuración global guardada y registrada en auditoría.');
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError({ message: err.message, supportCode: err.supportCode });
      } else {
        setSaveError({
          message: 'No fue posible guardar la configuración global.',
          supportCode: 'SUP-CFG-002',
        });
      }
      setPendingValues(null);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando configuración global">
        <Skeleton className="h-7 w-52" />
        <div className="rounded-xl border border-line bg-surface p-6 space-y-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          title="No se pudo cargar Configuración"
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
        eyebrow="Sistema"
        title="Configuración global"
        subtitle="Parámetros de archivos, dominios permitidos, mantenimiento y retención de auditoría."
        icon={<Settings className="h-5 w-5" aria-hidden="true" />}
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

      <form
        onSubmit={form.handleSubmit((values) => {
          setSuccessMsg(null);
          setPendingValues(values);
        })}
        noValidate
        className="space-y-5"
      >
        {/* Archivos */}
        <section className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-semibold text-accent pb-2 border-b border-line">Archivos</h3>

          <div className="max-w-xs">
            <FormField
              label="Tamaño máximo por archivo (MB)"
              htmlFor="cfg-max-mb"
              required
              error={form.formState.errors.maxFileSizeMb?.message}
            >
              <TextInput
                id="cfg-max-mb"
                type="number"
                min={1}
                max={200}
                className="tabular-nums"
                hasError={Boolean(form.formState.errors.maxFileSizeMb)}
                {...form.register('maxFileSizeMb')}
              />
            </FormField>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink">Tipos permitidos</span>
            <div className="flex flex-wrap gap-2">
              {fileTypes.map((ext) => (
                <span
                  key={ext}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-subtle px-2.5 py-1 text-xs font-mono font-medium text-ink"
                >
                  <span>{ext}</span>
                  <button
                    type="button"
                    aria-label={`Quitar tipo ${ext}`}
                    onClick={() => removeChip('allowedFileTypes', ext)}
                    className="text-ink-muted hover:text-err cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            {form.formState.errors.allowedFileTypes && (
              <p role="alert" className="text-xs text-err">
                {form.formState.errors.allowedFileTypes.message}
              </p>
            )}
            <div className="flex gap-2 max-w-sm pt-1">
              <TextInput
                aria-label="Agregar extensión de archivo"
                placeholder="Ej. SVG o CSV"
                value={newFileType}
                onChange={(e) => setNewFileType(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addChip(
                      'allowedFileTypes',
                      newFileType,
                      (s) => s.replace(/^\./, '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
                      () => setNewFileType(''),
                    );
                  }
                }}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  addChip(
                    'allowedFileTypes',
                    newFileType,
                    (s) => s.replace(/^\./, '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
                    () => setNewFileType(''),
                  )
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Agregar</span>
              </Button>
            </div>
          </div>
        </section>

        {/* Dominios */}
        <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <h3 className="text-base font-semibold text-ink">Dominios de correo permitidos</h3>
            <p className="text-xs text-ink-secondary">
              Solo se podrán crear usuarios con correos de estos dominios.
            </p>
            <div className="flex flex-wrap gap-2">
              {emailDomains.map((dom) => (
                <span
                  key={dom}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-subtle px-2.5 py-1 text-xs font-mono text-ink"
                >
                  <span>@{dom}</span>
                  <button
                    type="button"
                    aria-label={`Quitar dominio ${dom}`}
                    onClick={() => removeChip('allowedEmailDomains', dom)}
                    className="text-ink-muted hover:text-err cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            {form.formState.errors.allowedEmailDomains && (
              <p role="alert" className="text-xs text-err">
                {form.formState.errors.allowedEmailDomains.message}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <TextInput
                aria-label="Agregar dominio de correo"
                placeholder="organizacion.test"
                value={newEmailDomain}
                onChange={(e) => setNewEmailDomain(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  addChip(
                    'allowedEmailDomains',
                    newEmailDomain,
                    (s) => s.replace(/^@/, '').toLowerCase(),
                    () => setNewEmailDomain(''),
                  )
                }
              >
                Agregar
              </Button>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-base font-semibold text-ink">Dominios permitidos para enlaces</h3>
            <p className="text-xs text-ink-secondary">
              Los enlaces de repositorios y documentos solo se aceptan con <span className="font-mono text-ink">https://</span>.
            </p>
            <div className="flex flex-wrap gap-2">
              {linkDomains.map((dom) => (
                <span
                  key={dom}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-subtle px-2.5 py-1 text-xs font-mono text-ink"
                >
                  <span>{dom}</span>
                  <button
                    type="button"
                    aria-label={`Quitar dominio de enlace ${dom}`}
                    onClick={() => removeChip('allowedLinkDomains', dom)}
                    className="text-ink-muted hover:text-err cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            {form.formState.errors.allowedLinkDomains && (
              <p role="alert" className="text-xs text-err">
                {form.formState.errors.allowedLinkDomains.message}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <TextInput
                aria-label="Agregar dominio para enlaces https"
                placeholder="git.ejemplo.test"
                value={newLinkDomain}
                onChange={(e) => setNewLinkDomain(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  addChip(
                    'allowedLinkDomains',
                    newLinkDomain,
                    (s) => s.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase(),
                    () => setNewLinkDomain(''),
                  )
                }
              >
                Agregar
              </Button>
            </div>
          </div>
        </section>

        {/* Mensaje de mantenimiento con vista previa */}
        <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-semibold text-ink pb-2 border-b border-line">
            Mensaje de mantenimiento
          </h3>

          <Controller
            control={form.control}
            name="maintenanceEnabled"
            render={({ field }) => (
              <ToggleSwitch
                id="cfg-maint-toggle"
                checked={field.value}
                onChange={field.onChange}
                label="Mostrar aviso de mantenimiento a todos los usuarios"
                description="Al activarlo, el banner será visible en el BackOffice y en la PWA."
              />
            )}
          />

          <FormField
            label="Texto del aviso"
            htmlFor="cfg-maint-msg"
            required
            error={form.formState.errors.maintenanceMessage?.message}
          >
            <textarea
              id="cfg-maint-msg"
              rows={2}
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              {...form.register('maintenanceMessage')}
            />
          </FormField>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-ink-muted">Vista previa del aviso</p>
            <div
              className={[
                'rounded-lg border px-3.5 py-2.5 flex items-start gap-2.5 text-sm',
                maintenanceEnabled
                  ? 'border-warn-line bg-warn-surface text-warn'
                  : 'border-line bg-subtle text-ink-secondary',
              ].join(' ')}
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {maintenanceMessage?.trim() || 'Escribe el mensaje de mantenimiento para previsualizarlo.'}
                {!maintenanceEnabled && (
                  <span className="ml-2 text-xs text-ink-muted">(Oculto actualmente)</span>
                )}
              </span>
            </div>
          </div>
        </section>

        {/* Retención y convención de nombres */}
        <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="max-w-xs">
            <FormField
              label="Retención de auditoría"
              htmlFor="cfg-retention"
              hint="Periodo mínimo de conservación de eventos de solo lectura."
              error={form.formState.errors.auditRetentionMonths?.message}
            >
              <select
                id="cfg-retention"
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                {...form.register('auditRetentionMonths')}
              >
                <option value={12}>12 meses</option>
                <option value={24}>24 meses</option>
                <option value={36}>36 meses</option>
                <option value={60}>60 meses (5 años)</option>
              </select>
            </FormField>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-ink">
              Convención de nombres de documento (solo lectura)
            </p>
            <div className="rounded-lg border border-line bg-subtle px-3.5 py-3 space-y-1">
              <p className="font-mono text-xs sm:text-sm font-medium text-ink break-all">
                PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN
              </p>
              <p className="text-xs text-ink-secondary">
                Ejemplo:{' '}
                <code className="font-mono text-accent">CITAS_04_MOCKUPS_2026-12-22_v2</code>
              </p>
            </div>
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
        title="¿Guardar configuración global?"
        description="Estos parámetros se aplicarán a la carga de archivos, altas de usuarios y visualización de avisos."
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
