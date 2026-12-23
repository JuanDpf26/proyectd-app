import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Clock, RotateCcw, Timer } from 'lucide-react';
import { MetricsPayload, fetchSupportMetrics } from '../../../api/supportOps';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { EmptyState, ErrorState, PageBanner, Skeleton } from '../../../components/ui';

export function SupportMetricsPage() {
  const { simulationMode, setSimulationMode } = useSession();

  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [data, setData] = useState<MetricsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchSupportMetrics(range);
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar las métricas de atención.', supportCode: 'SUP-MET-001' },
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Cargando métricas de atención">
        <Skeleton className="h-7 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <ErrorState
          message={error?.message ?? 'Error al cargar métricas.'}
          supportCode={error?.supportCode ?? 'SUP-MET-001'}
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

  const maxTimeline = Math.max(
    ...data.timelineSeries.flatMap((d) => [d.abiertos, d.resueltos]),
    1,
  );
  const maxCategory = Math.max(...data.byCategory.map((c) => c.count), 1);

  return (
    <div className="space-y-6 animate-surface-enter">
      {/* Encabezado + rango de fechas */}
      <PageBanner
        headingTag="h2"
        eyebrow="Indicadores"
        title="Métricas de atención"
        subtitle="Indicadores de volumen, tiempos de respuesta y categorías de tickets."
        icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
        actions={
          <div
            role="group"
            aria-label="Rango de fechas"
            className="inline-flex items-center gap-1 rounded-xl bg-white/15 border border-white/20 p-1"
          >
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={[
                  'min-h-[38px] sm:min-h-[32px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  range === r
                    ? 'bg-white text-accent shadow-xs'
                    : 'text-white/90 hover:bg-white/15 hover:text-white',
                ].join(' ')}
              >
                {r === '7d' ? '7 días' : r === '30d' ? '30 días' : '90 días'}
              </button>
            ))}
          </div>
        }
      />

      {data.timelineSeries.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <EmptyState
            title="Sin datos para este periodo"
            description="Cambia el rango de fechas o vuelve al modo normal para visualizar las gráficas."
            actionLabel={simulationMode === 'empty' ? 'Volver a datos de prueba' : undefined}
            onAction={simulationMode === 'empty' ? () => setSimulationMode('normal') : undefined}
          />
        </div>
      ) : (
        <>
          {/* KPIs principales */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Tiempo medio de primera respuesta</span>
              </p>
              <p className="mt-2.5 text-2xl font-semibold text-ink tabular-nums">
                {data.avgFirstResponseLabel}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                <Timer className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Tiempo medio de resolución</span>
              </p>
              <p className="mt-2.5 text-2xl font-semibold text-ink tabular-nums">
                {data.avgResolutionLabel}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                <RotateCcw className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
                <span>Tickets reabiertos</span>
              </p>
              <p className="mt-2.5 text-2xl font-semibold text-ink tabular-nums">
                {data.reopenedCount}
              </p>
            </div>
          </div>

          {/* Tickets por estado */}
          <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5">
            <h3 className="text-sm font-semibold text-ink mb-3">Tickets por estado</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {data.byStatus.map((item) => (
                <div key={item.label} className="border-t border-line pt-3">
                  <p className="text-xs text-ink-muted">{item.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{item.count}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Gráfica 1: Abiertos y resueltos en el tiempo (eje único + tabla visible) */}
          <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-base font-semibold text-ink">
                Tickets abiertos y resueltos en el tiempo
              </h3>
              <div className="flex items-center gap-4 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
                  <span>Tickets abiertos</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-ok" aria-hidden="true" />
                  <span>Tickets resueltos</span>
                </span>
              </div>
            </div>

            <div className="h-[180px] flex items-end gap-3 sm:gap-5 px-2 pt-4 pb-2 border-b border-line" aria-hidden="true">
              {data.timelineSeries.map((point) => (
                <div key={point.period} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="flex items-end gap-1 h-[140px] w-full justify-center">
                    <div
                      className="w-3.5 sm:w-5 rounded-t bg-accent"
                      style={{ height: `${Math.max((point.abiertos / maxTimeline) * 100, 4)}%` }}
                    />
                    <div
                      className="w-3.5 sm:w-5 rounded-t bg-ok"
                      style={{ height: `${Math.max((point.resueltos / maxTimeline) * 100, 4)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-ink-muted whitespace-nowrap">
                    {point.period}
                  </span>
                </div>
              ))}
            </div>

            {/* Tabla alterna visible */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">Tabla de tickets abiertos y resueltos en el tiempo</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-4 font-medium text-ink-secondary">Periodo</th>
                    <th scope="col" className="py-2 px-4 text-right font-medium text-ink-secondary">Tickets abiertos</th>
                    <th scope="col" className="py-2 pl-4 text-right font-medium text-ink-secondary">Tickets resueltos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.timelineSeries.map((point) => (
                    <tr key={point.period}>
                      <td className="py-1.5 pr-4 text-ink">{point.period}</td>
                      <td className="py-1.5 px-4 text-right tabular-nums text-ink">{point.abiertos}</td>
                      <td className="py-1.5 pl-4 text-right tabular-nums text-ink">{point.resueltos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Gráfica 2: Tickets por categoría (eje único + tabla visible) */}
          <section className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-base font-semibold text-ink">Tickets por categoría</h3>
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent-mid" aria-hidden="true" />
                <span>Cantidad total de tickets en el periodo</span>
              </span>
            </div>

            <div className="space-y-2.5" aria-hidden="true">
              {data.byCategory.map((row) => (
                <div key={row.category} className="grid grid-cols-12 items-center gap-3">
                  <span className="col-span-5 sm:col-span-3 text-xs text-ink truncate">
                    {row.category}
                  </span>
                  <div className="col-span-6 sm:col-span-8 h-3 rounded bg-subtle overflow-hidden">
                    <div
                      className="h-full rounded bg-accent-mid"
                      style={{ width: `${Math.max((row.count / maxCategory) * 100, 4)}%` }}
                    />
                  </div>
                  <span className="col-span-1 text-right text-xs font-medium text-ink tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>

            {/* Tabla alterna visible */}
            <div className="overflow-x-auto border-t border-line pt-3">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">Tabla de tickets por categoría</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-4 font-medium text-ink-secondary">Categoría</th>
                    <th scope="col" className="py-2 pl-4 text-right font-medium text-ink-secondary">Total de tickets</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.byCategory.map((row) => (
                    <tr key={row.category}>
                      <td className="py-1.5 pr-4 text-ink">{row.category}</td>
                      <td className="py-1.5 pl-4 text-right tabular-nums text-ink">{row.count}</td>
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
