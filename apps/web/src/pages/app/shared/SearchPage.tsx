import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { SearchResultRow, searchSharedDocuments } from '../../../api/sharedPwa';
import { EmptyState, ErrorState, PageBanner, Skeleton, StatusBadge } from '../../../components/ui';
import { CATALOG_CATEGORIES, CATALOG_DOC_TYPES } from '../../../config/catalog';
import { useSession } from '../../../context/SessionContext';
import { ApiError, DocumentStatus } from '../../../types';
import { formatDateTime } from '../../../utils/format';

export function SearchPage() {
  const { session, simulationMode } = useSession();
  const isHead = session?.user.role === 'HEAD';

  const [query, setQuery] = useState('');
  const [projectId, setProjectId] = useState('todos');
  const [categoryCode, setCategoryCode] = useState('todas');
  const [docTypeId, setDocTypeId] = useState('todos');
  const [status, setStatus] = useState<'todos' | DocumentStatus>('todos');
  const [engineerId, setEngineerId] = useState('todos');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [results, setResults] = useState<SearchResultRow[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [engineers, setEngineers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await searchSharedDocuments({
        query,
        projectId,
        categoryCode,
        docTypeId,
        status,
        engineerId,
        startDate,
        endDate,
      });
      setResults(payload.results);
      setProjects(payload.projects);
      setEngineers(payload.engineers);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo ejecutar la búsqueda.', 'SUP-BUS01', 'ERROR_BUSQUEDA'),
      );
    } finally {
      setLoading(false);
    }
  }, [query, projectId, categoryCode, docTypeId, status, engineerId, startDate, endDate]);

  useEffect(() => {
    void runSearch();
  }, [runSearch, simulationMode]);

  const clearFilters = () => {
    setQuery('');
    setProjectId('todos');
    setCategoryCode('todas');
    setDocTypeId('todos');
    setStatus('todos');
    setEngineerId('todos');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Consulta"
        title="Buscar"
        subtitle="Busca por nombre, etiquetas, resumen o notas sin distinguir tildes."
        icon={<Search className="h-5 w-5" aria-hidden="true" />}
        compact
      />

      {/* Campo siempre visible */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar documentos, etiquetas, resumen o notas..."
          aria-label="Buscar documentos"
          className="w-full min-h-[48px] rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
        />
      </div>

      {/* Filtros */}
      <div className="rounded-xl border border-line bg-surface p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        <select
          aria-label="Filtrar por proyecto"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
        >
          <option value="todos">Proyecto: Todos</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por categoría"
          value={categoryCode}
          onChange={(e) => setCategoryCode(e.target.value)}
          className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
        >
          <option value="todas">Categoría: Todas</option>
          {CATALOG_CATEGORIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} · {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por tipo"
          value={docTypeId}
          onChange={(e) => setDocTypeId(e.target.value)}
          className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
        >
          <option value="todos">Tipo: Todos</option>
          {CATALOG_DOC_TYPES.map((dt) => (
            <option key={dt.id} value={dt.id}>
              {dt.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por estado"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'todos' | DocumentStatus)}
          className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
        >
          <option value="todos">Estado: Todos</option>
          <option value="pendiente">Pendiente</option>
          <option value="aprobado">Aprobado</option>
          <option value="rechazado">Rechazado</option>
        </select>

        {isHead && (
          <select
            aria-label="Filtrar por ingeniero"
            value={engineerId}
            onChange={(e) => setEngineerId(e.target.value)}
            className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
          >
            <option value="todos">Ingeniero: Todos</option>
            {engineers.map((eng) => (
              <option key={eng.id} value={eng.id}>
                {eng.name}
              </option>
            ))}
          </select>
        )}

        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="Fecha desde"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
          />
          <input
            type="date"
            aria-label="Fecha hasta"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
          />
        </div>
      </div>

      {loading && (
        <div className="space-y-3" aria-busy="true" aria-label="Buscando documentos">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-line bg-surface">
          <ErrorState
            title="Error al buscar"
            message={error.message}
            supportCode={error.supportCode}
            onRetry={runSearch}
          />
        </div>
      )}

      {!loading && !error && results.length === 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="No encontramos resultados. Prueba con otras palabras o quita filtros."
            description="La búsqueda revisa nombres generados, etiquetas, resumen y notas de tus proyectos."
            actionLabel="Quitar filtros"
            onAction={clearFilters}
          />
        </div>
      )}

      {!loading && !error && results.length > 0 && (
        <ul className="space-y-2.5">
          {results.map((item) => (
            <li key={item.id}>
              <Link
                to={`/app/documentos/${item.id}`}
                className="block rounded-xl border border-line bg-surface p-4 space-y-1.5 hover:border-accent/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{item.docTypeName}</p>
                    <p className="text-[11px] font-mono text-ink-secondary break-all">
                      {item.systemName}
                    </p>
                  </div>
                  <StatusBadge status={item.status} className="shrink-0 mt-0.5" />
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">{item.snippet}</p>
                <p className="text-[11px] text-ink-muted tabular-nums">
                  {item.projectName} · v{item.version} · {item.ownerName} ·{' '}
                  {formatDateTime(item.uploadedAt)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
