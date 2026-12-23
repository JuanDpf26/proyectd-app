import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Lock, ScrollText } from 'lucide-react';
import {
  AuditQueryResult,
  exportAuditEntriesCsv,
  fetchAuditLog,
} from '../../api/admin';
import { useSession } from '../../context/SessionContext';
import {
  AUDIT_CATEGORY_LABELS,
  ApiError,
  AuditActionCategory,
  AuditEntry,
} from '../../types';
import { formatDateTime } from '../../utils/format';
import { Button, DataTable, PageBanner, TableColumn } from '../../components/ui';

const PAGE_SIZE = 8;

const CATEGORY_OPTIONS: { value: AuditActionCategory | 'todas'; label: string }[] = [
  { value: 'todas', label: 'Todas las acciones' },
  { value: 'creo_usuario', label: AUDIT_CATEGORY_LABELS.creo_usuario },
  { value: 'cambio_rol', label: AUDIT_CATEGORY_LABELS.cambio_rol },
  { value: 'activo', label: AUDIT_CATEGORY_LABELS.activo },
  { value: 'desactivo', label: AUDIT_CATEGORY_LABELS.desactivo },
  { value: 'restablecio_acceso', label: AUDIT_CATEGORY_LABELS.restablecio_acceso },
  { value: 'cambio_configuracion', label: AUDIT_CATEGORY_LABELS.cambio_configuracion },
];

export function AdminAuditPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [actorFilter, setActorFilter] = useState('todos');
  const [categoryFilter, setCategoryFilter] = useState<AuditActionCategory | 'todas'>('todas');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [result, setResult] = useState<AuditQueryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAuditLog({
        actorName: actorFilter,
        category: categoryFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setResult(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, supportCode: err.supportCode });
      } else {
        setError({
          message: 'No fue posible consultar el registro de auditoría.',
          supportCode: 'SUP-AUD-001',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [actorFilter, categoryFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit, simulationMode]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const allFiltered = await fetchAuditLog({
        actorName: actorFilter,
        category: categoryFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page: 1,
        pageSize: 1000,
      });
      exportAuditEntriesCsv(allFiltered.items);
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setActorFilter('todos');
    setCategoryFilter('todas');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const hasFilters =
    actorFilter !== 'todos' || categoryFilter !== 'todas' || dateFrom !== '' || dateTo !== '';

  const columns: TableColumn<AuditEntry>[] = [
    {
      key: 'timestamp',
      header: 'Fecha y hora',
      className: 'whitespace-nowrap',
      render: (entry) => (
        <span className="text-xs text-ink-secondary tabular-nums">
          {formatDateTime(entry.timestamp)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Quién',
      className: 'whitespace-nowrap',
      render: (entry) => <span className="font-medium text-ink">{entry.actorName}</span>,
    },
    {
      key: 'action',
      header: 'Acción',
      className: 'whitespace-nowrap',
      render: (entry) => <span className="text-ink">{entry.action}</span>,
    },
    {
      key: 'detail',
      header: 'Detalle',
      render: (entry) => (
        <span className="text-ink-secondary">
          {entry.detail ? `${entry.target} — ${entry.detail}` : entry.target}
        </span>
      ),
    },
  ];

  const total = result?.total ?? 0;
  const currentPage = result?.page ?? 1;
  const totalPages = result?.totalPages ?? 1;
  const startIndex = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, total);

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Encabezado + Exportar CSV */}
      <PageBanner
        headingTag="h2"
        eyebrow="Trazabilidad"
        title="Auditoría"
        icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
        meta={
          <span className="inline-flex items-center gap-1.5 text-accent-sky">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Los registros no se pueden modificar.</span>
          </span>
        }
        actions={
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            loading={exporting}
            disabled={loading || total === 0}
            className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Exportar CSV</span>
          </Button>
        }
      />

      {/* Filtros: persona, acción, rango de fechas */}
      <div className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-3">
          <label htmlFor="audit-actor" className="block text-xs font-medium text-ink mb-1.5">
            Persona
          </label>
          <select
            id="audit-actor"
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            <option value="todos">Todas</option>
            {(result?.actors ?? []).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="audit-category" className="block text-xs font-medium text-ink mb-1.5">
            Acción
          </label>
          <select
            id="audit-category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as AuditActionCategory | 'todas');
              setPage(1);
            }}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="audit-from" className="block text-xs font-medium text-ink mb-1.5">
            Desde
          </label>
          <input
            id="audit-from"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="audit-to" className="block text-xs font-medium text-ink mb-1.5">
            Hasta
          </label>
          <input
            id="audit-to"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>

        <div className="lg:col-span-2 flex justify-end">
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters} className="w-full sm:w-auto">
              Limpiar
            </Button>
          )}
        </div>
      </div>

      {/* Tabla de solo lectura (sin editar ni borrar) */}
      <DataTable
        caption="Registro de auditoría de solo lectura"
        rows={result?.items ?? []}
        columns={columns}
        getRowKey={(entry) => entry.id}
        loading={loading}
        error={error}
        onRetry={() => {
          if (simulationMode === 'error' || simulationMode === 'loading') {
            setSimulationMode('normal');
          } else {
            void loadAudit();
          }
        }}
        emptyTitle={hasFilters ? 'Sin eventos para este filtro' : 'Aún no hay eventos registrados'}
        emptyDescription={
          hasFilters
            ? 'Ajusta la persona, la acción o el rango de fechas para encontrar registros.'
            : 'Cada acción administrativa relevante se anotará aquí automáticamente.'
        }
        emptyActionLabel={
          hasFilters
            ? 'Limpiar filtros'
            : simulationMode === 'empty'
              ? 'Volver a datos de prueba'
              : undefined
        }
        onEmptyAction={
          hasFilters
            ? resetFilters
            : simulationMode === 'empty'
              ? () => setSimulationMode('normal')
              : undefined
        }
        renderMobileRow={(entry) => (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink">{entry.action}</span>
              <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                {formatDateTime(entry.timestamp)}
              </span>
            </div>
            <p className="text-xs font-medium text-ink-secondary">{entry.actorName}</p>
            <p className="text-xs text-ink-secondary leading-relaxed">
              {entry.detail ? `${entry.target} — ${entry.detail}` : entry.target}
            </p>
          </div>
        )}
      />

      {/* Paginación */}
      {!loading && !error && total > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <p className="text-xs text-ink-secondary tabular-nums">
            Mostrando {startIndex}–{endIndex} de {total} registros
          </p>
          <div className="inline-flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Anterior</span>
            </Button>
            <span className="text-xs text-ink-secondary tabular-nums px-2">
              Página {currentPage} de {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span>Siguiente</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
