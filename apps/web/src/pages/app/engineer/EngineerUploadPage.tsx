import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Link2,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  ALLOWED_FILE_EXTENSIONS,
  EngineerDocument,
  EngineerProject,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  analyzeDocumentWithAgent,
  fetchUploadOptions,
  getPreviewSystemName,
  submitEngineerDocument,
} from '../../../api/engineer';
import {
  Button,
  EmptyState,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  TextInput,
} from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { CATALOG_CATEGORIES, CATALOG_DOC_TYPES } from '../../../config/catalog';
import { ApiError } from '../../../types';
import { formatDateTime } from '../../../utils/format';

type StepNumber = 1 | 2 | 3 | 4 | 5;

const confirmSchema = z.object({
  projectId: z.string().min(1, 'Selecciona un proyecto.'),
  categoryCode: z.string().min(1, 'Selecciona una categoría.'),
  docTypeId: z.string().min(1, 'Selecciona un tipo de documento.'),
  tagsText: z.string().max(180, 'Máximo 180 caracteres.'),
  summary: z.string().trim().min(8, 'Escribe un resumen de al menos 8 caracteres.').max(400),
});

type ConfirmValues = z.infer<typeof confirmSchema>;

const STEP_LABELS = ['Origen', 'Validación', 'Análisis', 'Confirmar'];

export function EngineerUploadPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { simulationMode } = useSession();

  const paramProject = searchParams.get('proyecto') ?? '';
  const paramCategory = searchParams.get('categoria') ?? '';
  const paramDocType = searchParams.get('tipo') ?? '';

  const [step, setStep] = useState<StepNumber>(1);
  const [projects, setProjects] = useState<EngineerProject[]>([]);
  const [docTypes, setDocTypes] = useState<
    (typeof CATALOG_DOC_TYPES[number] & { displayName: string })[]
  >([]);
  const [loadingOpts, setLoadingOpts] = useState(true);
  const [loadError, setLoadError] = useState<ApiError | null>(null);

  // Paso 1: Origen
  const [sourceMode, setSourceMode] = useState<'archivo' | 'enlace'>('archivo');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [sourceError, setSourceError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  // Paso 2 y 3
  const [validationMessage, setValidationMessage] = useState('');
  const [validationOk, setValidationOk] = useState(false);
  const [validatedAt, setValidatedAt] = useState('');
  const [agentFailed, setAgentFailed] = useState(false);
  const [agentWarning, setAgentWarning] = useState('');
  const [agentAt, setAgentAt] = useState('');
  const [simulateAgentFail, setSimulateAgentFail] = useState(false);

  // Paso 4 / resultado
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ApiError | null>(null);
  const [resultDoc, setResultDoc] = useState<EngineerDocument | null>(null);

  const form = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: {
      projectId: paramProject || 'prj-citas',
      categoryCode: paramCategory || '05',
      docTypeId: paramDocType || 'dt-05-inst',
      tagsText: '',
      summary: '',
    },
  });

  const watchProject = form.watch('projectId');
  const watchCategory = form.watch('categoryCode');
  const watchDocType = form.watch('docTypeId');

  const loadOptions = useCallback(async () => {
    setLoadingOpts(true);
    setLoadError(null);
    try {
      const opts = await fetchUploadOptions();
      setProjects(opts.projects);
      setDocTypes(opts.docTypes);
      const defaultProj =
        opts.projects.find((p) => p.id === paramProject)?.id ?? opts.projects[0]?.id ?? '';
      form.setValue('projectId', defaultProj);
      if (paramCategory) form.setValue('categoryCode', paramCategory);
      if (paramDocType) form.setValue('docTypeId', paramDocType);
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo preparar la subida.', 'SUP-SUB01', 'ERROR_CARGA'),
      );
    } finally {
      setLoadingOpts(false);
    }
  }, [paramProject, paramCategory, paramDocType, form]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions, simulationMode]);

  const previewSystemName = useMemo(
    () => getPreviewSystemName(watchProject, watchCategory, watchDocType),
    [watchProject, watchCategory, watchDocType],
  );

  const filteredDocTypes = useMemo(
    () => docTypes.filter((dt) => dt.categoryCode === watchCategory),
    [docTypes, watchCategory],
  );

  const resourceLabel =
    sourceMode === 'archivo' ? selectedFile?.name ?? '' : linkUrl.trim();

  const handleFileSelect = (file: File | undefined) => {
    setSourceError('');
    if (!file) return;
    setSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelect(file);
  };

  const handleContinueFromOrigin = async () => {
    setSourceError('');
    setValidationMessage('');
    setAgentFailed(false);
    setAgentWarning('');

    const chosenProjectId = (document.getElementById('up-origin-project') as HTMLSelectElement)?.value || projects[0]?.id || '';
    form.setValue('projectId', chosenProjectId);

    if (sourceMode === 'archivo') {
      if (!selectedFile) {
        setSourceError('Elige un archivo para continuar.');
        return;
      }
      setStep(2);
      const ext = selectedFile.name.split('.').pop()?.toUpperCase() ?? '';
      const now = new Date().toISOString();
      setValidatedAt(now);

      if (!ALLOWED_FILE_EXTENSIONS.includes(ext as typeof ALLOWED_FILE_EXTENSIONS[number])) {
        setValidationOk(false);
        setValidationMessage(
          `Este tipo de archivo no está permitido. Los permitidos son: ${ALLOWED_FILE_EXTENSIONS.join(', ')}.`,
        );
        return;
      }
      if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
        setValidationOk(false);
        setValidationMessage(
          `El archivo supera el tamaño máximo permitido de ${MAX_FILE_SIZE_MB} MB.`,
        );
        return;
      }
      setValidationOk(true);
      setValidationMessage(
        `Archivo válido (${ext}, ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB).`,
      );
    } else {
      const trimmed = linkUrl.trim();
      if (!trimmed.startsWith('https://')) {
        setSourceError('Ingresa un enlace válido que comience con https://.');
        return;
      }
      setStep(2);
      setValidatedAt(new Date().toISOString());
      setValidationOk(true);
      setValidationMessage('Enlace HTTPS verificado correctamente.');
    }

    // Avanzar al paso 3: Análisis del agente
    window.setTimeout(() => {
      void runAgentAnalysis(chosenProjectId);
    }, 350);
  };

  const runAgentAnalysis = async (targetProjectId: string) => {
    setStep(3);
    try {
      const suggestion = await analyzeDocumentWithAgent({
        projectId: targetProjectId,
        resourceLabel: sourceMode === 'archivo' ? selectedFile?.name ?? '' : linkUrl.trim(),
        preferredCategoryCode: paramCategory || undefined,
        preferredDocTypeId: paramDocType || undefined,
        simulateFailure: simulateAgentFail,
      });
      form.setValue('projectId', targetProjectId);
      form.setValue('categoryCode', suggestion.categoryCode);
      form.setValue('docTypeId', suggestion.docTypeId);
      form.setValue('tagsText', suggestion.tags.join(', '));
      form.setValue('summary', suggestion.summary);
      setAgentAt(suggestion.analyzedAt);
      setAgentFailed(false);
      setStep(4);
    } catch (err) {
      setAgentFailed(true);
      setAgentAt(new Date().toISOString());
      setAgentWarning(
        err instanceof ApiError
          ? err.message
          : 'No se pudo analizar el documento. Completa los campos manualmente.',
      );
      setStep(4);
    }
  };

  const onConfirmSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const tags = values.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const created = await submitEngineerDocument({
        projectId: values.projectId,
        categoryCode: values.categoryCode,
        docTypeId: values.docTypeId,
        deliverableType: sourceMode,
        resourceLabel: resourceLabel || 'enlace-entregable',
        resourceUrl: sourceMode === 'enlace' ? linkUrl.trim() : undefined,
        tags,
        summary: values.summary,
      });
      setResultDoc(created);
      setStep(5);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo subir el documento.', 'SUP-SUB02', 'ERROR_SUBIDA'),
      );
    } finally {
      setSubmitting(false);
    }
  });

  if (loadingOpts) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando asistente de subida">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudo iniciar la subida"
          message={loadError.message}
          supportCode={loadError.supportCode}
          onRetry={loadOptions}
        />
      </div>
    );
  }

  if (!loadingOpts && !loadError && (simulationMode === 'empty' || projects.length === 0)) {
    return (
      <div className="space-y-4 animate-surface-enter">
        <PageBanner
          eyebrow="Entrega"
          title="Subir documento"
          subtitle="Requiere al menos un proyecto asignado para cargar entregables."
          icon={<Upload className="h-5 w-5" aria-hidden="true" />}
          compact
        />
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <EmptyState
            title="No tienes proyectos asignados"
            description="No puedes subir documentos hasta que tu Jefa te asigne a un proyecto activo."
            actionLabel="Volver a Inicio"
            onAction={() => navigate('/app/inicio')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Encabezado + Cancelar siempre visible */}
      <PageBanner
        eyebrow="Entrega"
        title="Subir documento"
        subtitle="Carga un archivo o enlace y valida los metadatos antes de enviar a revisión."
        icon={<Upload className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="min-h-[44px] sm:min-h-[36px] bg-white/15 text-white border-white/25 hover:bg-white/25 hover:text-white"
            onClick={() => navigate(watchProject ? `/app/proyectos/${watchProject}` : '/app/inicio')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Cancelar</span>
          </Button>
        }
      />

      {/* Indicador de pasos */}
      {step <= 4 && (
        <ol
          aria-label="Pasos para subir documento"
          className="grid grid-cols-4 gap-1.5 text-center"
        >
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const current = step === num;
            const done = step > num;
            return (
              <li
                key={label}
                aria-current={current ? 'step' : undefined}
                className="space-y-1"
              >
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done ? 'bg-ok' : current ? 'bg-accent' : 'bg-line-strong'
                  }`}
                />
                <span
                  className={`block text-[11px] font-medium ${
                    current ? 'text-accent' : done ? 'text-ok' : 'text-ink-muted'
                  }`}
                >
                  {num}. {label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {/* PASO 1: ORIGEN */}
      {step === 1 && (
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]">
          <FormField label="Proyecto destino" htmlFor="up-origin-project" required>
            <select
              id="up-origin-project"
              value={watchProject}
              onChange={(e) => form.setValue('projectId', e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>

          <p className="text-sm text-ink-secondary">
            Sube un solo archivo a la vez o pega un enlace HTTPS si el tipo lo permite.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={sourceMode === 'archivo'}
              onClick={() => {
                setSourceMode('archivo');
                setSourceError('');
              }}
              className={`min-h-[48px] flex items-center justify-center gap-2 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                sourceMode === 'archivo'
                  ? 'border-accent bg-accent-tint text-accent'
                  : 'border-line-strong bg-surface text-ink-secondary hover:bg-subtle'
              }`}
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              <span>Archivo</span>
            </button>
            <button
              type="button"
              aria-pressed={sourceMode === 'enlace'}
              onClick={() => {
                setSourceMode('enlace');
                setSourceError('');
              }}
              className={`min-h-[48px] flex items-center justify-center gap-2 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                sourceMode === 'enlace'
                  ? 'border-accent bg-accent-tint text-accent'
                  : 'border-line-strong bg-surface text-ink-secondary hover:bg-subtle'
              }`}
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>Enlace HTTPS</span>
            </button>
          </div>

          {sourceMode === 'archivo' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-6 text-center space-y-3 transition-colors ${
                dragActive ? 'border-accent bg-accent-tint/40' : 'border-line-strong bg-subtle/40'
              }`}
            >
              <Upload className="h-7 w-7 mx-auto text-accent" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-ink">
                  {selectedFile ? selectedFile.name : 'Arrastra tu archivo o elígelo aquí'}
                </p>
                <p className="text-xs text-ink-muted">
                  Permitidos: {ALLOWED_FILE_EXTENSIONS.join(', ')} · Máx. {MAX_FILE_SIZE_MB} MB
                </p>
              </div>
              <label className="min-h-[44px] inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-subtle cursor-pointer">
                <span>Elegir archivo</span>
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    handleFileSelect(e.target.files?.[0])
                  }
                />
              </label>
            </div>
          ) : (
            <FormField
              label="Enlace HTTPS"
              htmlFor="upload-link-url"
              hint="Ejemplo: https://repo.ejemplo.test/td/proyecto"
            >
              <TextInput
                id="upload-link-url"
                type="url"
                placeholder="https://..."
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  if (sourceError) setSourceError('');
                }}
              />
            </FormField>
          )}

          {sourceError && (
            <p role="alert" className="text-xs text-err flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{sourceError}</span>
            </p>
          )}

          <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={simulateAgentFail}
              onChange={(e) => setSimulateAgentFail(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            <span>Probar modo manual si falla el agente de IA</span>
          </label>

          <Button
            variant="primary"
            className="w-full min-h-[48px]"
            onClick={() => void handleContinueFromOrigin()}
          >
            Validar y analizar
          </Button>
        </section>
      )}

      {/* PASO 2: VALIDACIÓN */}
      {step === 2 && (
        <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
          <div className="flex items-start gap-3">
            {validationOk ? (
              <CheckCircle2 className="h-5 w-5 text-ok shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-err shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-ink">
                {validationOk ? 'Validación superada' : 'No se puede continuar con este archivo'}
              </h2>
              <p className="text-sm text-ink-secondary">{validationMessage}</p>
              <p className="text-[11px] text-ink-muted tabular-nums">
                Validado: {formatDateTime(validatedAt)}
              </p>
            </div>
          </div>

          {!validationOk && (
            <Button
              variant="secondary"
              className="w-full min-h-[44px]"
              onClick={() => {
                setSelectedFile(null);
                setStep(1);
              }}
            >
              Elegir otro archivo
            </Button>
          )}
        </section>
      )}

      {/* PASO 3: ANÁLISIS DEL AGENTE */}
      {step === 3 && (
        <section className="rounded-xl border border-line bg-surface p-8 text-center space-y-3">
          <Loader2 className="h-7 w-7 mx-auto text-accent animate-spin" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Analizando documento con el agente...</h2>
          <p className="text-xs text-ink-secondary">
            Proponiendo categoría, tipo, etiquetas y resumen. Sugerido por el agente. Tú decides.
          </p>
        </section>
      )}

      {/* PASO 4: CONFIRMAR O CORREGIR */}
      {step === 4 && (
        <form
          onSubmit={onConfirmSubmit}
          noValidate
          className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]"
        >
          {agentFailed ? (
            <div className="rounded-lg border border-warn-line bg-warn-surface p-3 text-xs text-warn flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Captura manual habilitada</p>
                <p className="text-ink-secondary mt-0.5">{agentWarning}</p>
                <p className="text-[11px] text-ink-muted mt-1 tabular-nums">
                  Intento registrado: {formatDateTime(agentAt)}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-accent-line bg-accent-tint/40 p-3 text-xs text-ink flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Sugerido por el agente. Tú decides.</p>
                <p className="text-ink-secondary mt-0.5 tabular-nums">
                  Analizado: {formatDateTime(agentAt)}. Revisa o ajusta cualquier campo antes de enviar.
                </p>
              </div>
            </div>
          )}

          {submitError && (
            <ErrorState compact message={submitError.message} supportCode={submitError.supportCode} />
          )}

          <FormField
            label="Proyecto"
            htmlFor="up-project"
            required
            error={form.formState.errors.projectId?.message}
          >
            <select
              id="up-project"
              className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              {...form.register('projectId')}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Categoría"
            htmlFor="up-category"
            required
            error={form.formState.errors.categoryCode?.message}
          >
            <select
              id="up-category"
              className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              {...form.register('categoryCode', {
                onChange: (e) => {
                  const firstDt = docTypes.find((d) => d.categoryCode === e.target.value);
                  if (firstDt) form.setValue('docTypeId', firstDt.id);
                },
              })}
            >
              {CATALOG_CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Tipo de documento"
            htmlFor="up-doctype"
            required
            error={form.formState.errors.docTypeId?.message}
          >
            <select
              id="up-doctype"
              className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              {...form.register('docTypeId')}
            >
              {(filteredDocTypes.length > 0 ? filteredDocTypes : docTypes).map((dt) => (
                <option key={dt.id} value={dt.id}>
                  {dt.displayName}
                </option>
              ))}
            </select>
          </FormField>

          <div className="rounded-lg bg-subtle px-3 py-2.5 space-y-1">
            <p className="text-[11px] font-medium text-ink-secondary">
              Nombre generado por el sistema
            </p>
            <p className="text-xs font-mono font-medium text-ink break-all">
              {previewSystemName}
            </p>
          </div>

          <FormField
            label="Etiquetas (separadas por coma)"
            htmlFor="up-tags"
            error={form.formState.errors.tagsText?.message}
          >
            <TextInput id="up-tags" {...form.register('tagsText')} />
          </FormField>

          <FormField
            label="Resumen"
            htmlFor="up-summary"
            required
            error={form.formState.errors.summary?.message}
          >
            <textarea
              id="up-summary"
              rows={3}
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
              {...form.register('summary')}
            />
          </FormField>

          <Button type="submit" variant="primary" loading={submitting} className="w-full min-h-[48px]">
            Confirmar y enviar a revisión
          </Button>
        </form>
      )}

      {/* PASO 5: RESULTADO */}
      {step === 5 && resultDoc && (
        <section className="rounded-xl border border-ok-line bg-surface p-5 space-y-4 shadow-[var(--shadow-card)]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-ok shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <h2 className="text-base font-semibold text-ink">
                Documento enviado a revisión
              </h2>
              <p className="text-xs font-mono text-ink-secondary break-all">
                {resultDoc.systemName}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                Registrado: {formatDateTime(resultDoc.uploadedAt)}
              </p>
            </div>
          </div>

          <p className="text-sm text-ink-secondary leading-relaxed">
            Quedó en estado <strong>Pendiente</strong> y se avisó a la Jefa. El avance del proyecto
            no cambia hasta que el documento se apruebe.
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <Link
              to={`/app/proyectos/${resultDoc.projectId}`}
              className="min-h-[44px] inline-flex items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Ver documento en el proyecto
            </Link>
            <Button variant="secondary" className="min-h-[44px]" onClick={() => navigate('/app/inicio')}>
              Volver a Inicio
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
