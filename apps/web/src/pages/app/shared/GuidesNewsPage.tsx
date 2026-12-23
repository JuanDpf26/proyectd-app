import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles } from 'lucide-react';
import {
  GuideArticle,
  ReleaseNewsItem,
  fetchGuidesAndNews,
} from '../../../api/sharedPwa';
import { EmptyState, ErrorState, PageBanner, Skeleton } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate, normalizeText } from '../../../utils/format';

type TabMode = 'guias' | 'novedades';

export function GuidesNewsPage() {
  const { simulationMode } = useSession();

  const [tab, setTab] = useState<TabMode>('guias');
  const [query, setQuery] = useState('');
  const [guides, setGuides] = useState<GuideArticle[]>([]);
  const [news, setNews] = useState<ReleaseNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchGuidesAndNews();
      setGuides(payload.guides);
      setNews(payload.news);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo cargar el contenido.', 'SUP-GUI01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadContent();
  }, [loadContent, simulationMode]);

  const filteredGuides = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return guides;
    return guides.filter((g) =>
      normalizeText(`${g.title} ${g.category} ${g.summary} ${g.steps.join(' ')}`).includes(q),
    );
  }, [guides, query]);

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Cargando guías y novedades">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudieron cargar las guías"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={loadContent}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Ayuda"
        title="Guías y novedades"
        subtitle="Ayuda rápida y mejoras recientes de la plataforma."
        icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        compact
      />

      <div role="tablist" aria-label="Guías y novedades" className="flex border-b border-line">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'guias'}
          onClick={() => setTab('guias')}
          className={`min-h-[44px] px-4 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            tab === 'guias'
              ? 'border-accent text-accent'
              : 'border-transparent text-ink-secondary hover:text-ink'
          }`}
        >
          Guías ({guides.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'novedades'}
          onClick={() => setTab('novedades')}
          className={`min-h-[44px] px-4 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            tab === 'novedades'
              ? 'border-accent text-accent'
              : 'border-transparent text-ink-secondary hover:text-ink'
          }`}
        >
          Novedades ({news.length})
        </button>
      </div>

      {tab === 'guias' && (
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en guías..."
              aria-label="Buscar en guías"
              className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink"
            />
          </div>

          {filteredGuides.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
                title="No hay guías que coincidan"
                description="Prueba con otra palabra clave."
              />
            </div>
          ) : (
            <div className="space-y-3">
              {filteredGuides.map((guide) => (
                <article
                  key={guide.id}
                  className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-2.5"
                >
                  <div className="max-w-[65ch] space-y-2">
                    <p className="text-xs font-medium text-accent">{guide.category}</p>
                    <h2 className="text-base font-semibold text-ink leading-snug">{guide.title}</h2>
                    <p className="text-sm text-ink-secondary leading-relaxed">{guide.summary}</p>
                    <ol className="list-decimal list-inside space-y-1.5 text-sm text-ink leading-relaxed pt-1">
                      {guide.steps.map((stepText, idx) => (
                        <li key={idx}>{stepText}</li>
                      ))}
                    </ol>
                    <p className="text-[11px] text-ink-muted tabular-nums pt-1">
                      Actualizado: {formatDate(guide.updatedAt)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'novedades' && (
        <div className="space-y-3">
          {news.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface">
              <EmptyState
                icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
                title="No hay novedades registradas"
                description="Aquí publicaremos las mejoras y cambios recientes."
              />
            </div>
          ) : (
            news.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-line bg-surface p-4 sm:p-5"
              >
                <div className="max-w-[65ch] space-y-1.5">
                  <p className="text-xs font-mono text-accent tabular-nums">
                    {item.version} · {formatDate(item.date)}
                  </p>
                  <h2 className="text-base font-semibold text-ink leading-snug">{item.title}</h2>
                  <p className="text-sm text-ink-secondary leading-relaxed">{item.description}</p>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
