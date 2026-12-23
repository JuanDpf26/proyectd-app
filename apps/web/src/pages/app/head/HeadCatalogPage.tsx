import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Archive,
  CheckCircle2,
  Edit3,
  FolderPlus,
  Info,
  Layers,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  ConditionKey,
  ManagedCatalogCategory,
  ManagedCatalogDocType,
  MandatoryMode,
  createCatalogCategory,
  fetchCatalog,
  saveCatalogDocType,
  toggleArchiveCatalogCategory,
  toggleArchiveCatalogDocType,
  updateCatalogCategory,
} from '../../../api/headOps';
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
import { useSession } from '../../../context/SessionContext';
import { ApiError, DeliverableMode, ProjectKind } from '../../../types';

const categorySchema = z.object({
  name: z.string().trim().min(3, 'Escribe al menos 3 caracteres.').max(70, 'Máximo 70 caracteres.'),
  shortCode: z.string().trim().min(2, 'Mínimo 2 letras.').max(5, 'Máximo 5 letras.'),
  description: z.string().trim().min(6, 'Describe el alcance de la categoría.').max(200),
  onlySoftware: z.boolean(),
});

const docTypeSchema = z
  .object({
    name: z.string().trim().min(3, 'Escribe al menos 3 caracteres.').max(80, 'Máximo 80 caracteres.'),
    mandatoryMode: z.enum(['si', 'no', 'condicional']),
    condition: z.enum(['has_apis', 'personal_data']).optional(),
    deliverableMode: z.enum(['archivo', 'enlace', 'ambos']),
  })
  .refine((val) => val.mandatoryMode !== 'condicional' || Boolean(val.condition), {
    path: ['condition'],
    message: 'Selecciona la condición que lo activa.',
  });

type CategoryValues = z.infer<typeof categorySchema>;
type DocTypeValues = z.infer<typeof docTypeSchema>;

const DELIVERABLE_LABEL: Record<DeliverableMode, string> = {
  archivo: 'Archivo',
  enlace: 'Enlace',
  ambos: 'Archivo o enlace',
};

const CONDITION_LABEL: Record<ConditionKey, string> = {
  has_apis: 'Tiene APIs',
  personal_data: 'Maneja datos personales',
};

export function HeadCatalogPage() {
  const { simulationMode } = useSession();

  const [categories, setCategories] = useState<ManagedCatalogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Modales categoría
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ManagedCatalogCategory | null>(null);

  // Modales tipo de documento
  const [dtDialogOpen, setDtDialogOpen] = useState(false);
  const [dtCategoryCode, setDtCategoryCode] = useState<string>('01');
  const [editingDocType, setEditingDocType] = useState<ManagedCatalogDocType | null>(null);

  const catForm = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', shortCode: '', description: '', onlySoftware: false },
  });

  const dtForm = useForm<DocTypeValues>({
    resolver: zodResolver(docTypeSchema),
    defaultValues: {
      name: '',
      mandatoryMode: 'si',
      condition: 'has_apis',
      deliverableMode: 'archivo',
    },
  });

  const mandatoryModeWatch = dtForm.watch('mandatoryMode');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCatalog();
      setCategories(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el catálogo.', 'SUP-CAT01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog, simulationMode]);

  const openNewCategory = () => {
    setEditingCat(null);
    catForm.reset({ name: '', shortCode: '', description: '', onlySoftware: false });
    setCatDialogOpen(true);
  };

  const openEditCategory = (cat: ManagedCatalogCategory) => {
    setEditingCat(cat);
    catForm.reset({
      name: cat.name,
      shortCode: cat.shortCode,
      description: cat.description,
      onlySoftware: !cat.appliesTo.includes('proceso'),
    });
    setCatDialogOpen(true);
  };

  const handleSaveCategory = catForm.handleSubmit(async (values) => {
    setBusy(true);
    setFeedback(null);
    try {
      if (editingCat) {
        await updateCatalogCategory(editingCat.code, {
          name: values.name,
          description: values.description,
        });
        setFeedback(`Categoría ${editingCat.code} actualizada.`);
      } else {
        const appliesTo: ProjectKind[] = values.onlySoftware
          ? ['software']
          : ['software', 'proceso'];
        await createCatalogCategory({
          name: values.name,
          shortCode: values.shortCode,
          description: values.description,
          appliesTo,
        });
        setFeedback(`Categoría "${values.name}" creada.`);
      }
      setCatDialogOpen(false);
      await loadCatalog();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo guardar la categoría.', 'SUP-CAT02', 'ERROR_GUARDADO'),
      );
    } finally {
      setBusy(false);
    }
  });

  const openNewDocType = (categoryCode: string) => {
    setDtCategoryCode(categoryCode);
    setEditingDocType(null);
    dtForm.reset({
      name: '',
      mandatoryMode: 'si',
      condition: 'has_apis',
      deliverableMode: 'archivo',
    });
    setDtDialogOpen(true);
  };

  const openEditDocType = (categoryCode: string, dt: ManagedCatalogDocType) => {
    setDtCategoryCode(categoryCode);
    setEditingDocType(dt);
    dtForm.reset({
      name: dt.name,
      mandatoryMode: dt.mandatoryMode,
      condition: dt.condition ?? 'has_apis',
      deliverableMode: dt.deliverableMode,
    });
    setDtDialogOpen(true);
  };

  const handleSaveDocType = dtForm.handleSubmit(async (values) => {
    setBusy(true);
    setFeedback(null);
    try {
      await saveCatalogDocType({
        id: editingDocType?.id,
        categoryCode: dtCategoryCode,
        name: values.name,
        mandatoryMode: values.mandatoryMode as MandatoryMode,
        condition: values.mandatoryMode === 'condicional' ? values.condition : undefined,
        deliverableMode: values.deliverableMode as DeliverableMode,
      });
      setDtDialogOpen(false);
      setFeedback(
        editingDocType
          ? `Tipo "${values.name}" actualizado.`
          : `Tipo "${values.name}" agregado a la categoría ${dtCategoryCode}.`,
      );
      await loadCatalog();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo guardar el tipo de documento.', 'SUP-CAT03', 'ERROR_GUARDADO'),
      );
    } finally {
      setBusy(false);
    }
  });

  const handleToggleArchiveCategory = async (cat: ManagedCatalogCategory) => {
    setBusy(true);
    try {
      await toggleArchiveCatalogCategory(cat.code);
      setFeedback(cat.archived ? `Categoría ${cat.code} restaurada.` : `Categoría ${cat.code} archivada.`);
      await loadCatalog();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleArchiveDocType = async (categoryCode: string, dt: ManagedCatalogDocType) => {
    setBusy(true);
    try {
      await toggleArchiveCatalogDocType(categoryCode, dt.id);
      setFeedback(dt.archived ? `"${dt.name}" restaurado.` : `"${dt.name}" archivado.`);
      await loadCatalog();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando categorías">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudieron cargar las categorías"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={loadCatalog}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Estructura"
        title="Categorías y plantillas"
        subtitle="Estructura estándar documental y reglas de obligatoriedad."
        icon={<Layers className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <Button
            variant="secondary"
            onClick={openNewCategory}
            className="w-full sm:w-auto bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            <span>Nueva categoría</span>
          </Button>
        }
      />

      {/* Aviso obligatorio */}
      <div className="rounded-lg border border-accent-line bg-accent-tint/40 px-3.5 py-2.5 text-xs sm:text-sm text-ink flex items-start gap-2">
        <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
        <span>Los cambios afectan a los proyectos nuevos. Los existentes conservan su estructura.</span>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-xs sm:text-sm text-ok flex items-start gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {categories.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="No hay categorías configuradas"
            description="Crea la primera categoría para definir los tipos de documento obligatorios."
            actionLabel="Nueva categoría"
            onAction={openNewCategory}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map((cat) => (
            <section
              key={cat.code}
              className={`rounded-xl border bg-surface overflow-hidden ${
                cat.archived ? 'border-line opacity-75' : 'border-line shadow-[var(--shadow-card)]'
              }`}
            >
              <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink">
                      {cat.code} · {cat.name}
                    </h2>
                    {cat.archived && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        Archivada
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                    {cat.description}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted tabular-nums">
                    Aplica a: {cat.appliesTo.includes('proceso') ? 'Software y Proceso' : 'Solo Software'} ·{' '}
                    Usada en {cat.projectsUsingCount} {cat.projectsUsingCount === 1 ? 'proyecto' : 'proyectos'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 shrink-0">
                  <Button variant="secondary" size="sm" onClick={() => openNewDocType(cat.code)}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Nuevo tipo</span>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEditCategory(cat)}>
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Renombrar</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleToggleArchiveCategory(cat)}
                  >
                    {cat.archived ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Restaurar</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Archivar</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {cat.docTypes.length === 0 ? (
                <p className="px-4 py-5 text-xs text-ink-muted">
                  Aún no hay tipos de documento en esta categoría.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {cat.docTypes.map((dt) => (
                    <li
                      key={dt.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                        dt.archived ? 'bg-subtle/40 opacity-75' : ''
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">{dt.name}</p>
                          {dt.archived && (
                            <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                              <Archive className="h-3 w-3" aria-hidden="true" />
                              Archivado
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                          <span>
                            Obligatorio:{' '}
                            <strong className="font-medium text-ink">
                              {dt.mandatoryMode === 'si'
                                ? 'Sí'
                                : dt.mandatoryMode === 'no'
                                  ? 'No'
                                  : `Condicional (${dt.condition ? CONDITION_LABEL[dt.condition] : ''})`}
                            </strong>
                          </span>
                          <span>Forma: {DELIVERABLE_LABEL[dt.deliverableMode]}</span>
                          <span className="tabular-nums">
                            {dt.projectsUsingCount} {dt.projectsUsingCount === 1 ? 'proyecto' : 'proyectos'}
                          </span>
                        </div>
                        {dt.uploadedDocsCount > 0 && (
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            {dt.uploadedDocsCount} documento(s) subido(s): solo se puede archivar, no eliminar.
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDocType(cat.code, dt)}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleToggleArchiveDocType(cat.code, dt)}
                        >
                          {dt.archived ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Restaurar</span>
                            </>
                          ) : (
                            <>
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Archivar</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Diálogo crear / renombrar categoría */}
      <ConfirmDialog
        open={catDialogOpen}
        title={editingCat ? `Renombrar categoría ${editingCat.code}` : 'Nueva categoría'}
        description="Los cambios afectan a los proyectos nuevos. Los existentes conservan su estructura."
        confirmLabel={editingCat ? 'Guardar cambios' : 'Crear categoría'}
        loading={busy}
        onCancel={() => setCatDialogOpen(false)}
        onConfirm={() => void handleSaveCategory()}
      >
        <div className="space-y-3">
          <FormField
            label="Nombre"
            htmlFor="cat-name-input"
            required
            error={catForm.formState.errors.name?.message}
          >
            <TextInput
              id="cat-name-input"
              hasError={Boolean(catForm.formState.errors.name)}
              {...catForm.register('name')}
            />
          </FormField>

          {!editingCat && (
            <FormField
              label="Código corto (ej. OPS)"
              htmlFor="cat-short-input"
              required
              error={catForm.formState.errors.shortCode?.message}
            >
              <TextInput
                id="cat-short-input"
                maxLength={5}
                hasError={Boolean(catForm.formState.errors.shortCode)}
                {...catForm.register('shortCode')}
              />
            </FormField>
          )}

          <FormField
            label="Descripción"
            htmlFor="cat-desc-input"
            required
            error={catForm.formState.errors.description?.message}
          >
            <textarea
              id="cat-desc-input"
              rows={2}
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              {...catForm.register('description')}
            />
          </FormField>

          {!editingCat && (
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-accent"
                {...catForm.register('onlySoftware')}
              />
              <span>Aplicar solo a proyectos de Software</span>
            </label>
          )}
        </div>
      </ConfirmDialog>

      {/* Diálogo crear / editar tipo de documento */}
      <ConfirmDialog
        open={dtDialogOpen}
        title={editingDocType ? 'Editar tipo de documento' : 'Nuevo tipo de documento'}
        description="Los cambios afectan a los proyectos nuevos. Los existentes conservan su estructura."
        confirmLabel={editingDocType ? 'Guardar cambios' : 'Agregar tipo'}
        loading={busy}
        onCancel={() => setDtDialogOpen(false)}
        onConfirm={() => void handleSaveDocType()}
      >
        <div className="space-y-3">
          <FormField
            label="Nombre del tipo"
            htmlFor="dt-name-input"
            required
            error={dtForm.formState.errors.name?.message}
          >
            <TextInput
              id="dt-name-input"
              hasError={Boolean(dtForm.formState.errors.name)}
              {...dtForm.register('name')}
            />
          </FormField>

          <FormField
            label="Obligatorio"
            htmlFor="dt-mandatory-select"
            required
            error={dtForm.formState.errors.mandatoryMode?.message}
          >
            <select
              id="dt-mandatory-select"
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              {...dtForm.register('mandatoryMode')}
            >
              <option value="si">Sí</option>
              <option value="no">No</option>
              <option value="condicional">Condicional</option>
            </select>
          </FormField>

          {mandatoryModeWatch === 'condicional' && (
            <FormField
              label="Condición que lo activa"
              htmlFor="dt-condition-select"
              required
              error={dtForm.formState.errors.condition?.message}
            >
              <select
                id="dt-condition-select"
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                {...dtForm.register('condition')}
              >
                <option value="has_apis">Tiene APIs</option>
                <option value="personal_data">Maneja datos personales</option>
              </select>
            </FormField>
          )}

          <FormField
            label="Forma aceptada"
            htmlFor="dt-deliverable-select"
            required
            error={dtForm.formState.errors.deliverableMode?.message}
          >
            <select
              id="dt-deliverable-select"
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              {...dtForm.register('deliverableMode')}
            >
              <option value="archivo">Archivo</option>
              <option value="enlace">Enlace</option>
              <option value="ambos">Archivo o enlace</option>
            </select>
          </FormField>
        </div>
      </ConfirmDialog>
    </div>
  );
}
