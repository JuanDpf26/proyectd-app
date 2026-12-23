import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, MessageSquareText, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  SavedReply,
  createSavedReply,
  deleteSavedReply,
  fetchSavedReplies,
  updateSavedReply,
} from '../../../api/support';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate, normalizeText } from '../../../utils/format';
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

const replySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Escribe un título breve (mínimo 3 caracteres).')
    .max(80, 'Máximo 80 caracteres.'),
  body: z
    .string()
    .trim()
    .min(10, 'Escribe el texto de la plantilla (mínimo 10 caracteres).')
    .max(800, 'Máximo 800 caracteres.'),
});

type SavedReplyValues = z.infer<typeof replySchema>;

export function SupportSavedRepliesPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [items, setItems] = useState<SavedReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SavedReply | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedReply | null>(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm<SavedReplyValues>({
    resolver: zodResolver(replySchema),
    defaultValues: { title: '', body: '' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchSavedReplies();
      setItems(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar las respuestas guardadas.', supportCode: 'SUP-RSP-001' },
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    if (!q) return items;
    return items.filter((tpl) => normalizeText(tpl.title).includes(q));
  }, [items, search]);

  const openCreate = () => {
    setEditingItem(null);
    form.reset({ title: '', body: '' });
    setFormOpen(true);
  };

  const openEdit = (tpl: SavedReply) => {
    setEditingItem(tpl);
    form.reset({ title: tpl.title, body: tpl.body });
    setFormOpen(true);
  };

  const handleSubmit = async (values: SavedReplyValues) => {
    setFeedback(null);
    if (editingItem) {
      const updated = await updateSavedReply(editingItem.id, values);
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback(`Plantilla «${updated.title}» actualizada.`);
    } else {
      const created = await createSavedReply(values);
      setItems((prev) => [created, ...prev]);
      setFeedback(`Plantilla «${created.title}» creada.`);
    }
    setFormOpen(false);
    setEditingItem(null);
    form.reset({ title: '', body: '' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSavedReply(deleteTarget.id);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setFeedback(`Plantilla «${deleteTarget.title}» eliminada.`);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando respuestas guardadas">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          message={error.message}
          supportCode={error.supportCode}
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
        eyebrow="Mesa de ayuda"
        title="Respuestas guardadas"
        subtitle="Plantillas reutilizables para responder tickets con consistencia."
        icon={<MessageSquareText className="h-5 w-5" aria-hidden="true" />}
        actions={
          <Button
            variant="secondary"
            onClick={openCreate}
            className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nueva plantilla</span>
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
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">
              {editingItem ? 'Editar plantilla' : 'Nueva plantilla'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Cerrar formulario"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <FormField
            label="Título"
            htmlFor="tpl-title"
            required
            error={form.formState.errors.title?.message}
          >
            <TextInput
              id="tpl-title"
              placeholder="Ej. Acuse de recibo inicial"
              hasError={Boolean(form.formState.errors.title)}
              {...form.register('title')}
            />
          </FormField>

          <FormField
            label="Texto de la respuesta"
            htmlFor="tpl-body"
            required
            error={form.formState.errors.body?.message}
          >
            <textarea
              id="tpl-body"
              rows={4}
              placeholder="Redacta el texto reutilizable…"
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              {...form.register('body')}
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              {editingItem ? 'Guardar cambios' : 'Crear plantilla'}
            </Button>
          </div>
        </form>
      )}

      {/* Búsqueda por título */}
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Buscar plantilla por título"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título…"
          className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
        />
      </div>

      {/* Lista */}
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title={search.trim() ? 'Sin coincidencias' : 'No hay respuestas guardadas'}
            description={
              search.trim()
                ? 'Prueba con otro título o limpia la búsqueda.'
                : 'Crea la primera plantilla para agilizar la atención de tickets.'
            }
            actionLabel={
              search.trim()
                ? 'Limpiar búsqueda'
                : simulationMode === 'empty'
                  ? 'Volver a datos de prueba'
                  : 'Nueva plantilla'
            }
            onAction={() => {
              if (search.trim()) setSearch('');
              else if (simulationMode === 'empty') setSimulationMode('normal');
              else openCreate();
            }}
          />
        ) : (
          <ul className="divide-y divide-line">
            {filtered.map((tpl) => (
              <li
                key={tpl.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 hover:bg-subtle/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="text-sm font-semibold text-ink">{tpl.title}</h3>
                    <span className="text-xs text-ink-muted tabular-nums">
                      Actualizada {formatDate(tpl.updatedAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">{tpl.body}</p>
                </div>

                <div className="inline-flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(tpl)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-err hover:bg-err-surface hover:text-err"
                    onClick={() => setDeleteTarget(tpl)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Eliminar</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`¿Eliminar plantilla «${deleteTarget?.title ?? ''}»?`}
        description="Esta plantilla dejará de estar disponible al responder tickets."
        confirmLabel="Eliminar plantilla"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleting}
        auditNotice="Se conservarán los mensajes ya enviados que utilizaron este texto."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
