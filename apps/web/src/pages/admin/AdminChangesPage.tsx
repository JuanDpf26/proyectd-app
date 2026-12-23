import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  GitCommitHorizontal,
  Plus,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  CHANGE_TYPE_LABELS,
  ChangeLogRecord,
  ChangeType,
  fetchChangeLog,
  registerChangeLog,
} from '../../api/adminSettings';
import { useSession } from '../../context/SessionContext';
import { ApiError } from '../../types';
import { formatDate } from '../../utils/format';
import {
  Button,
  EmptyState,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  TextInput,
} from '../../components/ui';

const changeSchema = z.object({
  version: z
    .string()
    .trim()
    .min(2, 'Ingresa la versión (ej. 2.5.0).')
    .max(20, 'Máximo 20 caracteres.'),
  type: z.enum(['parche', 'mejora', 'seguridad']),
  summary: z
    .string()
    .trim()
    .min(10, 'Describe brevemente qué cambió (mínimo 10 caracteres).')
    .max(300, 'Máximo 300 caracteres.'),
  shareWithSupport: z.boolean(),
});

type ChangeFormValues = z.infer<typeof changeSchema>;

function ChangeTypeBadge({ type }: { type: ChangeType }) {
  if (type === 'seguridad') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-err whitespace-nowrap">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{CHANGE_TYPE_LABELS[type]}</span>
      </span>
    );
  }
  if (type === 'mejora') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-info whitespace-nowrap">
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{CHANGE_TYPE_LABELS[type]}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warn whitespace-nowrap">
      <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{CHANGE_TYPE_LABELS[type]}</span>
    </span>
  );
}

export function AdminChangesPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [entries, setEntries] = useState<ChangeLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitError, setSubmitError] = useState<{ message: string; supportCode: string } | null>(null);

  const form = useForm<ChangeFormValues>({
    resolver: zodResolver(changeSchema),
    defaultValues: {
      version: '',
      type: 'parche',
      summary: '',
      shareWithSupport: true,
    },
    mode: 'onSubmit',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchChangeLog();
      setEntries(list);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError({ message: err.message, supportCode: err.supportCode });
      } else {
        setLoadError({
          message: 'No fue posible cargar el historial de cambios y versiones.',
          supportCode: 'SUP-CHG-001',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleSubmit = async (values: ChangeFormValues) => {
    setSubmitError(null);
    setFeedback(null);
    try {
      const created = await registerChangeLog(values);
      setEntries((prev) => [created, ...prev]);
      setFormOpen(false);
      form.reset({ version: '', type: 'parche', summary: '', shareWithSupport: true });
      setFeedback(
        `Cambio ${created.version} registrado en auditoría${created.sharedWithSupport ? ' y publicado como novedad para Soporte.' : '.'}`,
      );
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible registrar el cambio.', supportCode: 'SUP-CHG-002' },
      );
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando cambios y versiones">
        <Skeleton className="h-7 w-56" />
        <div className="rounded-xl border border-line bg-surface p-6 space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          title="No se pudo cargar Cambios y versiones"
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
        title="Cambios y versiones"
        subtitle="Historial cronológico de parches, mejoras y cambios de seguridad aprobados."
        icon={<GitCommitHorizontal className="h-5 w-5" aria-hidden="true" />}
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              setSubmitError(null);
              setFormOpen((prev) => !prev);
            }}
            className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            {formOpen ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Cerrar formulario</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Registrar cambio</span>
              </>
            )}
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

      {formOpen && (
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          noValidate
          className="rounded-xl border border-accent-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-4 animate-surface-enter"
        >
          <h3 className="text-base font-semibold text-ink">Nuevo registro de cambio</h3>

          {submitError && (
            <ErrorState compact message={submitError.message} supportCode={submitError.supportCode} />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Versión"
              htmlFor="chg-version"
              required
              error={form.formState.errors.version?.message}
            >
              <TextInput
                id="chg-version"
                placeholder="Ej. 2.5.0"
                className="font-mono"
                hasError={Boolean(form.formState.errors.version)}
                {...form.register('version')}
              />
            </FormField>

            <FormField
              label="Tipo de cambio"
              htmlFor="chg-type"
              required
              error={form.formState.errors.type?.message}
            >
              <select
                id="chg-type"
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                {...form.register('type')}
              >
                <option value="parche">Parche</option>
                <option value="mejora">Mejora</option>
                <option value="seguridad">Cambio de seguridad</option>
              </select>
            </FormField>
          </div>

          <FormField
            label="Descripción"
            htmlFor="chg-summary"
            required
            error={form.formState.errors.summary?.message}
          >
            <textarea
              id="chg-summary"
              rows={3}
              placeholder="Resume qué cambió y su impacto operativo…"
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              {...form.register('summary')}
            />
          </FormField>

          <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-accent rounded"
              {...form.register('shareWithSupport')}
            />
            <span>Ofrecer como novedad para el equipo de Soporte</span>
          </label>

          <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-ink-muted">
              Quedará registrado en la auditoría de solo lectura.
            </span>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setFormOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={form.formState.isSubmitting}>
                Guardar cambio
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Lista cronológica */}
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        {entries.length === 0 ? (
          <EmptyState
            title="Aún no hay cambios registrados"
            description="Pulsa «Registrar cambio» para documentar el primer parche o mejora."
            actionLabel="Registrar cambio"
            onAction={() => setFormOpen(true)}
          />
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((entry) => (
              <li key={entry.id} className="p-5 hover:bg-subtle/40 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-accent tabular-nums">
                      v{entry.version}
                    </span>
                    <ChangeTypeBadge type={entry.type} />
                    <span className="text-xs text-ink-muted tabular-nums">
                      {formatDate(entry.date)}
                    </span>
                  </div>
                  <span className="text-xs text-ink-secondary">
                    Aprobó: <span className="font-medium text-ink">{entry.approvedBy}</span>
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink leading-relaxed">{entry.summary}</p>
                {entry.sharedWithSupport && (
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Disponible como novedad para Soporte
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
