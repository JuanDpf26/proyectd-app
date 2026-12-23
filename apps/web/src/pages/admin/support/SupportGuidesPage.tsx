import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  BookOpen,
  CheckCircle2,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import {
  SupportGuide,
  SupportNewsAnnouncement,
  fetchSupportGuides,
  fetchSupportNews,
  saveNewsAnnouncement,
  saveSupportGuide,
  toggleGuidePublished,
} from '../../../api/supportOps';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate } from '../../../utils/format';
import {
  Button,
  EmptyState,
  ErrorState,
  FormField,
  PageBanner,
  Skeleton,
  TextInput,
} from '../../../components/ui';

const guideSchema = z.object({
  title: z.string().trim().min(4, 'Escribe un título (mínimo 4 caracteres).').max(90),
  category: z.string().trim().min(2, 'Escribe una categoría.').max(40),
  body: z.string().trim().min(15, 'Escribe el contenido de la guía (mínimo 15 caracteres).').max(1200),
});

type GuideFormValues = z.infer<typeof guideSchema>;

export function SupportGuidesPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [tab, setTab] = useState<'guias' | 'novedades'>('guias');
  const [guides, setGuides] = useState<SupportGuide[]>([]);
  const [news, setNews] = useState<SupportNewsAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingGuide, setEditingGuide] = useState<SupportGuide | null>(null);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsDraftText, setNewsDraftText] = useState('');
  const [newsDraftDate, setNewsDraftDate] = useState('');

  const form = useForm<GuideFormValues>({
    resolver: zodResolver(guideSchema),
    defaultValues: { title: '', category: '', body: '' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [gList, nList] = await Promise.all([fetchSupportGuides(), fetchSupportNews()]);
      setGuides(gList);
      setNews(nList);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar guías y novedades.', supportCode: 'SUP-GUI-001' },
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const handleSaveGuide = async (values: GuideFormValues) => {
    const saved = await saveSupportGuide({ id: editingGuide?.id, ...values });
    setGuides((prev) =>
      editingGuide ? prev.map((g) => (g.id === saved.id ? saved : g)) : [saved, ...prev],
    );
    setEditorOpen(false);
    setEditingGuide(null);
    form.reset({ title: '', category: '', body: '' });
    setFeedback(`Guía «${saved.title}» guardada.`);
  };

  const handleToggleGuide = async (guide: SupportGuide) => {
    const updated = await toggleGuidePublished(guide.id, !guide.published);
    setGuides((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    setFeedback(
      updated.published
        ? `Guía «${updated.title}» publicada para la PWA.`
        : `Guía «${updated.title}» despublicada.`,
    );
  };

  const handleSaveNews = async (item: SupportNewsAnnouncement, nextAnnounced: boolean) => {
    await saveNewsAnnouncement({
      changeId: item.changeId,
      announced: nextAnnounced,
      announcementText: newsDraftText || item.announcementText,
      announcementDate: newsDraftDate || item.announcementDate,
    });
    setNews((prev) =>
      prev.map((n) =>
        n.changeId === item.changeId
          ? {
              ...n,
              announced: nextAnnounced,
              announcementText: newsDraftText || n.announcementText,
              announcementDate: newsDraftDate || n.announcementDate,
            }
          : n,
      ),
    );
    setEditingNewsId(null);
    setFeedback(nextAnnounced ? `Novedad v${item.version} anunciada.` : `Anuncio v${item.version} retirado.`);
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando guías y novedades">
        <Skeleton className="h-7 w-52" />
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
        eyebrow="Conocimiento"
        title="Guías y novedades"
        subtitle="Artículos de ayuda para la PWA y anuncios basados en cambios del Super Admin."
        icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        actions={
          tab === 'guias' ? (
            <Button
              variant="secondary"
              onClick={() => {
                setEditingGuide(null);
                form.reset({ title: '', category: '', body: '' });
                setEditorOpen(true);
              }}
              className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Nueva guía</span>
            </Button>
          ) : undefined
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

      {/* Pestañas */}
      <div role="tablist" aria-label="Secciones de guías" className="inline-flex items-center gap-1 rounded-lg bg-subtle p-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'guias'}
          onClick={() => setTab('guias')}
          className={[
            'min-h-[38px] sm:min-h-[32px] px-3.5 rounded-lg text-xs font-medium cursor-pointer',
            tab === 'guias' ? 'bg-surface text-accent shadow-[var(--shadow-card)]' : 'text-ink-secondary hover:text-ink',
          ].join(' ')}
        >
          Guías
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'novedades'}
          onClick={() => setTab('novedades')}
          className={[
            'min-h-[38px] sm:min-h-[32px] px-3.5 rounded-lg text-xs font-medium cursor-pointer',
            tab === 'novedades' ? 'bg-surface text-accent shadow-[var(--shadow-card)]' : 'text-ink-secondary hover:text-ink',
          ].join(' ')}
        >
          Novedades
        </button>
      </div>

      {tab === 'guias' ? (
        <div className="space-y-4">
          {editorOpen && (
            <form
              onSubmit={form.handleSubmit(handleSaveGuide)}
              noValidate
              className="rounded-xl border border-accent-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-ink">
                  {editingGuide ? 'Editar guía' : 'Nueva guía'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  aria-label="Cerrar editor"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:bg-subtle cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <FormField
                    label="Título"
                    htmlFor="guide-title"
                    required
                    error={form.formState.errors.title?.message}
                  >
                    <TextInput
                      id="guide-title"
                      hasError={Boolean(form.formState.errors.title)}
                      {...form.register('title')}
                    />
                  </FormField>
                </div>
                <FormField
                  label="Categoría"
                  htmlFor="guide-cat"
                  required
                  error={form.formState.errors.category?.message}
                >
                  <TextInput
                    id="guide-cat"
                    placeholder="Ej. Documentos"
                    hasError={Boolean(form.formState.errors.category)}
                    {...form.register('category')}
                  />
                </FormField>
              </div>

              <FormField
                label="Texto"
                htmlFor="guide-body"
                required
                hint="Se publican sin revisión previa."
                error={form.formState.errors.body?.message}
              >
                <textarea
                  id="guide-body"
                  rows={4}
                  className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                  {...form.register('body')}
                />
              </FormField>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setEditorOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={form.formState.isSubmitting}>
                  Guardar guía
                </Button>
              </div>
            </form>
          )}

          <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
            {guides.length === 0 ? (
              <EmptyState
                title="No hay guías todavía"
                description="Crea un artículo breve de «cómo hacer» para ayudar a quienes usan la PWA."
                actionLabel={simulationMode === 'empty' ? 'Volver a datos de prueba' : 'Nueva guía'}
                onAction={() => {
                  if (simulationMode === 'empty') setSimulationMode('normal');
                  else setEditorOpen(true);
                }}
              />
            ) : (
              <ul className="divide-y divide-line">
                {guides.map((guide) => (
                  <li key={guide.id} className="p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-sm font-semibold text-ink">{guide.title}</h3>
                        {guide.published ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-ok">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Publicada</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Borrador</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {guide.category} · Actualizada {formatDate(guide.updatedAt)}
                      </p>
                      <p className="text-sm text-ink-secondary leading-relaxed pt-1">{guide.body}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingGuide(guide);
                          form.reset({
                            title: guide.title,
                            category: guide.category,
                            body: guide.body,
                          });
                          setEditorOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleToggleGuide(guide)}
                      >
                        {guide.published ? 'Despublicar' : 'Publicar'}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
          {news.length === 0 ? (
            <EmptyState
              title="Sin cambios disponibles"
              description="Cuando el Super Admin comparta cambios en Cambios y versiones aparecerán aquí para anunciar."
              actionLabel={simulationMode === 'empty' ? 'Volver a datos de prueba' : undefined}
              onAction={simulationMode === 'empty' ? () => setSimulationMode('normal') : undefined}
            />
          ) : (
            <ul className="divide-y divide-line">
              {news.map((item) => {
                const isEditing = editingNewsId === item.changeId;
                return (
                  <li key={item.changeId} className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono text-sm font-semibold text-accent">
                            v{item.version}
                          </span>
                          {item.announced ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-ok">
                              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Anunciada ({item.announcementDate})</span>
                            </span>
                          ) : (
                            <span className="text-xs text-ink-muted">Sin anunciar</span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-ink">{item.announcementText}</p>
                        <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                          Cambio registrado el {formatDate(item.changeDate)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.announced && !isEditing && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleSaveNews(item, false)}
                          >
                            Retirar
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            if (isEditing) {
                              setEditingNewsId(null);
                            } else {
                              setEditingNewsId(item.changeId);
                              setNewsDraftText(item.announcementText);
                              setNewsDraftDate(item.announcementDate);
                            }
                          }}
                        >
                          {isEditing ? 'Cancelar' : item.announced ? 'Editar anuncio' : 'Anunciar'}
                        </Button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="rounded-lg border border-line bg-subtle/40 p-4 space-y-3">
                        <FormField label="Texto corto para usuarios" htmlFor={`news-txt-${item.changeId}`}>
                          <TextInput
                            id={`news-txt-${item.changeId}`}
                            value={newsDraftText}
                            onChange={(e) => setNewsDraftText(e.target.value)}
                          />
                        </FormField>
                        <div className="max-w-xs">
                          <FormField label="Fecha de anuncio" htmlFor={`news-dt-${item.changeId}`}>
                            <TextInput
                              id={`news-dt-${item.changeId}`}
                              type="date"
                              value={newsDraftDate}
                              onChange={(e) => setNewsDraftDate(e.target.value)}
                            />
                          </FormField>
                        </div>
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            disabled={!newsDraftText.trim() || !newsDraftDate}
                            onClick={() => void handleSaveNews(item, true)}
                          >
                            Publicar novedad
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
