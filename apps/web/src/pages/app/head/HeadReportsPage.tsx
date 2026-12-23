import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { ReportPayload, fetchHeadReports } from '../../../api/headOps';
import { Button, EmptyState, ErrorState, PageBanner, Skeleton, StatusBadge } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDate } from '../../../utils/format';

export function HeadReportsPage() {
  const { simulationMode } = useSession();

  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2027-12-31');
  const [projectId, setProjectId] = useState('global');

  const [data, setData] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchHeadReports({ startDate, endDate, projectId });
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo generar el reporte.', 'SUP-REP01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, projectId]);

  useEffect(() => {
    void loadReports();
  }, [loadReports, simulationMode]);

  const handleExportCsv = () => {
    if (!data || data.rows.length === 0) return;
    const header = ['Proyecto', 'Estado', 'Obligatorios aprobados', 'Aplicables', 'Avance (%)', 'Inicio', 'Fin'];
    const lines = data.rows.map((r) => [
      `"${r.name.replace(/"/g, '""')}"`,
      r.status,
      String(r.approved),
      String(r.applicable),
      String(r.percentage),
      r.startDate,
      r.endDate,
    ]);
    const csvContent = `\uFEFF${[header.join(','), ...lines.map((l) => l.join(','))].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-proyectd-${projectId === 'global' ? 'global' : projectId}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportNotice('Archivo CSV descargado para análisis.');
  };

  const handleExportPdf = () => {
    setExportNotice('Vista preparada para imprimir o guardar como PDF.');
    window.print();
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando reportes">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudo cargar el reporte"
          message={error?.message ?? 'Error inesperado.'}
          supportCode={error?.supportCode ?? 'SUP-REP01'}
          onRetry={loadReports}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Consolidado"
        title="Reportes"
        subtitle="Avance documental por proyecto y consolidado global."
        icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              variant="secondary"
              disabled={data.rows.length === 0}
              onClick={handleExportPdf}
              className="bg-white/15 text-white border-white/25 hover:bg-white/25 hover:text-white"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Exportar PDF</span>
            </Button>
            <Button
              variant="secondary"
              disabled={data.rows.length === 0}
              onClick={handleExportCsv}
              className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Exportar CSV</span>
            </Button>
          </div>
        }
      />

      {exportNotice && (
        <p role="status" className="text-xs text-ok print:hidden">
          {exportNotice}
        </p>
      )}

      {/* Filtros */}
      <div className="rounded-xl border border-line bg-surface p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
        <div>
          <label htmlFor="report-scope-select" className="block text-xs font-medium text-ink mb-1">
            Alcance
          </label>
          <select
            id="report-scope-select"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            <option value="global">Global (todos los proyectos)</option>
            {data.allProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="report-start-date" className="block text-xs font-medium text-ink mb-1">
            Desde
          </label>
          <input
            id="report-start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>
        <div>
          <label htmlFor="report-end-date" className="block text-xs font-medium text-ink mb-1">
            Hasta
          </label>
          <input
            id="report-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>
      </div>

      {data.rows.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="Sin datos para el rango seleccionado"
            description="Ajusta las fechas o selecciona otro proyecto para generar el reporte."
          />
        </div>
      ) : (
        <>
          {/* Resumen global + barras horizontales */}
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 border-b border-line">
              <div>
                <h2 className="text-sm font-medium text-ink-secondary">
                  {projectId === 'global' ? 'Avance global del periodo' : 'Avance del proyecto'}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                  {data.globalApproved} obligatorios aprobados de {data.globalApplicable} aplicables
                </p>
              </div>
              <span className="text-3xl font-semibold text-ink tabular-nums">
                {data.globalPercentage}%
              </span>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
                  <span>Proyecto activo</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-warn" aria-hidden="true" />
                  <span>Proyecto en pausa</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-ink-muted" aria-hidden="true" />
                  <span>Proyecto cerrado</span>
                </span>
              </div>

              <div className="space-y-3" role="list" aria-label="Avance por proyecto">
                {data.rows.map((row) => {
                  const barColor =
                    row.status === 'en_pausa'
                      ? 'bg-warn'
                      : row.status === 'cerrado'
                        ? 'bg-ink-muted'
                        : 'bg-accent';
                  return (
                    <div key={row.id} role="listitem" className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                        <span className="font-medium text-ink">{row.name}</span>
                        <span className="text-xs text-ink-secondary tabular-nums shrink-0">
                          {row.approved}/{row.applicable}
                        </span>
                      </div>
                      <div className="h-7 w-full rounded-md bg-subtle overflow-hidden flex items-center">
                        <div
                          className={`h-full rounded-md transition-[width] duration-200 ease-out flex items-center justify-end pr-2 ${barColor}`}
                          style={{ width: `${Math.max(row.percentage, 0)}%` }}
                        >
                          {row.percentage >= 22 && (
                            <span className="text-xs font-semibold tabular-nums text-white">
                              {row.percentage}%
                            </span>
                          )}
                        </div>
                        {row.percentage < 22 && (
                          <span className="pl-2 text-xs font-semibold tabular-nums text-ink">
                            {row.percentage}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Tabla de apoyo */}
          <section className="rounded-xl border border-line bg-surface overflow-hidden">
            <div className="px-4 py-3.5 border-b border-line">
              <h2 className="text-sm font-semibold text-ink">Tabla de respaldo</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-subtle/50 text-xs font-medium text-ink-secondary">
                    <th className="py-2.5 px-4">Proyecto</th>
                    <th className="py-2.5 px-4">Estado</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Aprobados</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Aplicables</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Avance</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Fechas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-subtle/40">
                      <td className="py-3 px-4 font-medium text-ink">{row.name}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-ink">{row.approved}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-ink-secondary">
                        {row.applicable}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-ink">
                        {row.percentage}%
                      </td>
                      <td className="py-3 px-4 text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                        {formatDate(row.startDate)} – {formatDate(row.endDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
