import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LifeBuoy } from 'lucide-react';
import { UserSupportTicket, fetchMyTickets } from '../../../api/sharedPwa';
import { EmptyState, ErrorState, PageBanner, Skeleton, StatusBadge } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDateTime } from '../../../utils/format';

export function MyTicketsPage() {
  const { simulationMode } = useSession();

  const [tickets, setTickets] = useState<UserSupportTicket[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMyTickets();
      setTickets(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudieron cargar tus tickets.', 'SUP-TCK01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets, simulationMode]);

  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Cargando mis tickets">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudieron cargar tus tickets"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={loadTickets}
        />
      </div>
    );
  }

  if (selected) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-accent cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a Mis tickets</span>
        </button>

        <article className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-md bg-accent-tint border border-accent-line px-2 py-0.5 text-xs font-mono font-semibold text-accent">
              {selected.code}
            </span>
            <StatusBadge status={selected.status} />
          </div>
          <h1 className="text-base font-semibold text-ink">{selected.title}</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">{selected.description}</p>
          <p className="text-[11px] text-ink-muted tabular-nums">
            Categoría: {selected.category} · Creado: {formatDateTime(selected.createdAt)} · Código:{' '}
            {selected.supportCode}
          </p>
        </article>

        <section className="rounded-xl border border-line bg-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h2 className="text-sm font-semibold text-ink">
              Respuestas de Soporte ({selected.publicReplies.length})
            </h2>
          </div>
          {selected.publicReplies.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-secondary">
              Aún no hay respuestas de Soporte para este ticket.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {selected.publicReplies.map((reply) => (
                <li key={reply.id} className="p-4 space-y-1">
                  <div className="flex flex-wrap justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">{reply.authorName}</span>
                    <span className="text-ink-muted tabular-nums">
                      {formatDateTime(reply.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-ink-secondary leading-relaxed">{reply.body}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Soporte"
        title="Mis tickets"
        subtitle="Seguimiento de los problemas que reportaste."
        icon={<LifeBuoy className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <Link
            to="/app/reportar"
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center rounded-lg bg-white px-3.5 text-xs font-semibold text-accent hover:bg-accent-tint active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shrink-0"
          >
            Nuevo reporte
          </Link>
        }
      />

      {tickets.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            icon={<LifeBuoy className="h-5 w-5" aria-hidden="true" />}
            title="Aún no has reportado problemas"
            description="Si encuentras una falla técnica, envíanos un reporte desde Reportar un problema."
          />
        </div>
      ) : (
        <ul className="space-y-2.5">
          {tickets.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setSelectedId(t.id)}
                className="w-full text-left rounded-xl border border-line bg-surface p-4 space-y-1.5 hover:border-accent/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-ink">{t.code}</span>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-sm font-medium text-ink">{t.title}</p>
                <p className="text-[11px] text-ink-muted tabular-nums">
                  Actualizado: {formatDateTime(t.updatedAt)} · {t.publicReplies.length} respuesta
                  {t.publicReplies.length === 1 ? '' : 's'}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
