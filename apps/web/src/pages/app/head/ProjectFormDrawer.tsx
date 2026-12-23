import { useEffect, useId, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Code2, FileText, X } from 'lucide-react';
import { Button, ErrorState, FormField, TextInput, ToggleSwitch } from '../../../components/ui';
import { ExtendedProject, SaveProjectInput } from '../../../api/projects';
import { ApiError } from '../../../types';

const projectFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Escribe al menos 3 caracteres.')
      .max(90, 'Máximo 90 caracteres.'),
    description: z
      .string()
      .trim()
      .min(8, 'Describe brevemente el proyecto (mínimo 8 caracteres).')
      .max(400, 'Máximo 400 caracteres.'),
    startDate: z.string().min(1, 'Selecciona la fecha de inicio.'),
    endDate: z.string().min(1, 'Selecciona la fecha de fin.'),
    kind: z.enum(['software', 'proceso']),
    hasApis: z.boolean(),
    handlesPersonalData: z.boolean(),
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    path: ['endDate'],
    message: 'La fecha de fin no puede ser anterior a la fecha de inicio.',
  });

type ProjectFormValues = z.infer<typeof projectFormSchema>;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ProjectFormDrawerProps {
  open: boolean;
  project?: ExtendedProject | null;
  saving: boolean;
  apiError: ApiError | null;
  onClose: () => void;
  onSubmit: (values: SaveProjectInput) => Promise<void>;
}

export function ProjectFormDrawer({
  open,
  project,
  saving,
  apiError,
  onClose,
  onSubmit,
}: ProjectFormDrawerProps) {
  const titleId = useId();
  const isEditing = Boolean(project);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: '',
      description: '',
      startDate: '2026-12-22',
      endDate: '2027-03-31',
      kind: 'software',
      hasApis: false,
      handlesPersonalData: false,
    },
  });

  const selectedKind = watch('kind');
  const hasApis = watch('hasApis');
  const handlesPersonalData = watch('handlesPersonalData');

  useEffect(() => {
    if (!open) return;

    if (project) {
      reset({
        name: project.name,
        description: project.description,
        startDate: project.startDate,
        endDate: project.endDate,
        kind: project.kind,
        hasApis: project.kind === 'software' ? project.hasApis : false,
        handlesPersonalData: project.handlesPersonalData,
      });
    } else {
      reset({
        name: '',
        description: '',
        startDate: '2026-12-22',
        endDate: '2027-03-31',
        kind: 'software',
        hasApis: false,
        handlesPersonalData: false,
      });
    }
  }, [open, project, reset]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const container = panelRef.current;
    const timer = window.setTimeout(() => {
      container?.querySelector<HTMLElement>('input[name="name"]')?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && container) {
        const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey && (active === first || !container.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, saving, onClose]);

  if (!open) return null;

  const mandatoryCount =
    selectedKind === 'software'
      ? 13 + (hasApis ? 1 : 0) + (handlesPersonalData ? 1 : 0)
      : 11 + (handlesPersonalData ? 1 : 0);

  const handleFormSubmit = async (values: ProjectFormValues) => {
    await onSubmit({
      id: project?.id,
      name: values.name,
      description: values.description,
      startDate: values.startDate,
      endDate: values.endDate,
      kind: values.kind,
      hasApis: values.kind === 'software' ? values.hasApis : false,
      handlesPersonalData: values.handlesPersonalData,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-ink/40 animate-backdrop-enter"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full sm:max-w-lg max-h-[92vh] sm:max-h-none flex flex-col rounded-t-xl sm:rounded-none bg-surface border-t sm:border-t-0 sm:border-l border-line shadow-[var(--shadow-popover)] animate-dialog-enter"
      >
        <div className="bg-accent text-white border-b-[3px] border-b-accent-cyan flex items-start justify-between gap-3 px-4 py-4 sm:px-6 shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-white">
              {isEditing ? 'Editar proyecto' : 'Nuevo proyecto'}
            </h2>
            <p className="mt-0.5 text-xs text-white/85 leading-relaxed">
              {isEditing
                ? 'Actualiza los datos generales y las reglas de documentos obligatorios.'
                : 'Se creará en estado Activo con la estructura estándar de categorías.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar formulario"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-white/85 hover:bg-white/15 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
            {apiError && (
              <ErrorState
                compact
                message={apiError.message}
                supportCode={apiError.supportCode}
              />
            )}

            <FormField
              label="Nombre del proyecto"
              htmlFor="project-name"
              required
              error={errors.name?.message}
            >
              <TextInput
                id="project-name"
                type="text"
                placeholder="Ej. Portal de trámites internos"
                hasError={Boolean(errors.name)}
                {...register('name')}
              />
            </FormField>

            <FormField
              label="Descripción"
              htmlFor="project-description"
              required
              error={errors.description?.message}
            >
              <textarea
                id="project-description"
                rows={3}
                aria-invalid={Boolean(errors.description) || undefined}
                placeholder="Objetivo principal y alcance del proyecto."
                className={[
                  'w-full rounded-lg border bg-surface px-3 py-2.5 text-sm text-ink leading-relaxed',
                  'placeholder:text-ink-muted/80 transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent',
                  errors.description
                    ? 'border-err focus-visible:outline-err'
                    : 'border-line-strong hover:border-ink-muted',
                ].join(' ')}
                {...register('description')}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Fecha de inicio"
                htmlFor="project-start-date"
                required
                error={errors.startDate?.message}
              >
                <TextInput
                  id="project-start-date"
                  type="date"
                  hasError={Boolean(errors.startDate)}
                  {...register('startDate')}
                />
              </FormField>

              <FormField
                label="Fecha de fin"
                htmlFor="project-end-date"
                required
                error={errors.endDate?.message}
              >
                <TextInput
                  id="project-end-date"
                  type="date"
                  hasError={Boolean(errors.endDate)}
                  {...register('endDate')}
                />
              </FormField>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-ink">
                Tipo de proyecto
                <span className="ml-1 text-err" aria-hidden="true">
                  *
                </span>
              </legend>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setValue('kind', 'software', { shouldValidate: true })}
                  aria-pressed={selectedKind === 'software'}
                  className={[
                    'min-h-[48px] flex items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors cursor-pointer',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    selectedKind === 'software'
                      ? 'border-accent bg-accent-tint text-accent'
                      : 'border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink',
                  ].join(' ')}
                >
                  <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Software</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue('kind', 'proceso', { shouldValidate: true });
                    setValue('hasApis', false, { shouldValidate: true });
                  }}
                  aria-pressed={selectedKind === 'proceso'}
                  className={[
                    'min-h-[48px] flex items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors cursor-pointer',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    selectedKind === 'proceso'
                      ? 'border-accent bg-accent-tint text-accent'
                      : 'border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink',
                  ].join(' ')}
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Proceso</span>
                </button>
              </div>
              <p className="text-xs text-ink-muted">
                {selectedKind === 'software'
                  ? 'Incluye categoría 05 Desarrollo y código (base de 13 obligatorios).'
                  : 'Omite categoría 05 Desarrollo y código (base de 11 obligatorios).'}
              </p>
            </fieldset>

            <div className="rounded-lg border border-line bg-subtle/60 p-3.5 space-y-3 divide-y divide-line">
              {selectedKind === 'software' && (
                <div className="pb-3">
                  <ToggleSwitch
                    id="project-has-apis"
                    checked={hasApis}
                    onChange={(checked) => setValue('hasApis', checked, { shouldValidate: true })}
                    label="Tiene APIs"
                    description="Activa obligatorio: 05 Documentación de APIs."
                  />
                </div>
              )}

              <div className={selectedKind === 'software' ? 'pt-3' : ''}>
                <ToggleSwitch
                  id="project-personal-data"
                  checked={handlesPersonalData}
                  onChange={(checked) =>
                    setValue('handlesPersonalData', checked, { shouldValidate: true })
                  }
                  label="Maneja datos personales o sensibles"
                  description="Activa obligatorio: 06 Evaluación de seguridad y privacidad."
                />
              </div>

              <div className="pt-3 flex items-center justify-between text-xs text-ink-secondary">
                <span>Documentos obligatorios iniciales</span>
                <span className="font-semibold text-ink tabular-nums">{mandatoryCount}</span>
              </div>
            </div>
          </div>

          <div className="px-4 py-3.5 sm:px-6 border-t border-line bg-surface shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {isEditing ? 'Guardar cambios' : 'Crear proyecto'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
