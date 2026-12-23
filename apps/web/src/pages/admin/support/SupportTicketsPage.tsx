import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, LifeBuoy, Search } from 'lucide-react';
import {
  SUPPORT_AGENTS,
  SupportTicket,
  TICKET_CATEGORIES,
  TicketCategory,
  fetchSupportTickets,
} from '../../../api/support';
import { useSession } from '../../../context/SessionContext';
import { ApiError, PriorityLevel, TicketStatus } from '../../../types';
import { formatDate, normalizeText } from '../../../utils/format';
import { DataTable, PageBanner, StatusBadge, TableColumn } from '../../../components/ui';

type QuickTab = 'todos' | 'mis_tickets' | 'sin_asignar';

export function SupportTicketsPage() {
  const { session, simulationMode, setSimulationMode } = useSession();
  const [searchParams] = useSearchParams();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);

  const [tab, setTab] = useState<QuickTab>(() => {
    const t = searchParams.get('tab');
    if (t === 'mis_tickets' || t === 'sin_asignar') return t;
    return 'todos';
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'todos'>(() => {
    const s = searchParams.get('estado');
    if (s === 'abierto' || s === 'en_curso' || s === 'resuelto' || s === 'cerrado') return s;
    return 'todos';
  });
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'todas'>(() => {
    const p = searchParams.get('prioridad');
    if (p === 'baja' || p === 'media' || p === 'alta') return p;
    return 'todas';
  });
  const [requesterFilter, setRequesterFilter] = useState('todos');
  const [assigneeFilter, setAssigneeFilter] = useState('todos');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | 'todas'>('todas');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchSupportTickets();
      setTickets(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? { message: err.message, supportCode: err.supportCode }
          : { message: 'No fue posible cargar los tickets.', supportCode: 'SUP-TCK-001' },
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, simulationMode]);

  const requesters = useMemo(
    () => Array.from(new Set(tickets.map((t) => t.requesterName))).sort((a, b) => a.localeCompare(b, 'es')),
    [tickets],
  );

  const filtered = useMemo(() => {
    const query = normalizeText(search);
    const currentName = session?.user.fullName ?? '';
    return tickets.filter((t) => {
      if (tab === 'mis_tickets' && t.assignedTo !== currentName) return false;
      if (tab === 'sin_asignar' && t.assignedTo !== null) return false;
      if (statusFilter !== 'todos' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'todas' && t.priority !== priorityFilter) return false;
      if (requesterFilter !== 'todos' && t.requesterName !== requesterFilter) return false;
      if (assigneeFilter === 'sin_asignar' && t.assignedTo !== null) return false;
      if (assigneeFilter !== 'todos' && assigneeFilter !== 'sin_asignar' && t.assignedTo !== assigneeFilter) return false;
      if (categoryFilter !== 'todas' && t.category !== categoryFilter) return false;
      if (query) {
        const haystack = normalizeText(`${t.code} ${t.title} ${t.requesterName} ${t.category}`);
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [tickets, tab, search, statusFilter, priorityFilter, requesterFilter, assigneeFilter, categoryFilter, session?.user.fullName]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
    setPriorityFilter('todas');
    setRequesterFilter('todos');
    setAssigneeFilter('todos');
    setCategoryFilter('todas');
    setTab('todos');
  };

  const columns: TableColumn<SupportTicket>[] = [
    {
      key: 'code',
      header: 'Número',
      className: 'whitespace-nowrap',
      render: (t) => (
        <Link
          to={`/admin/tickets/${t.id}`}
          className="font-mono text-xs font-semibold text-accent hover:underline"
        >
          {t.code}
        </Link>
      ),
    },
    {
      key: 'title',
      header: 'Título',
      render: (t) => (
        <div className="min-w-0 max-w-xs">
          <Link to={`/admin/tickets/${t.id}`} className="font-medium text-ink hover:text-accent block truncate">
            {t.title}
          </Link>
          {t.escalated && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-err mt-0.5">
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Escalado</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'requester',
      header: 'Reportó',
      className: 'whitespace-nowrap',
      render: (t) => <span className="text-ink-secondary">{t.requesterName}</span>,
    },
    {
      key: 'priority',
      header: 'Prioridad',
      render: (t) => <StatusBadge status={t.priority} />,
    },
    {
      key: 'status',
      header: 'Estado',
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: 'assignee',
      header: 'Asignado a',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className={t.assignedTo ? 'text-ink' : 'text-ink-muted'}>
          {t.assignedTo ?? 'Sin asignar'}
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Categoría',
      className: 'whitespace-nowrap',
      render: (t) => <span className="text-xs text-ink-secondary">{t.category}</span>,
    },
    {
      key: 'date',
      header: 'Fecha',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-xs text-ink-muted tabular-nums">{formatDate(t.createdAt)}</span>
      ),
    },
  ];

  const tabs: { id: QuickTab; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'mis_tickets', label: 'Mis tickets' },
    { id: 'sin_asignar', label: 'Sin asignar' },
  ];

  return (
    <div className="space-y-5 animate-surface-enter">
      <PageBanner
        headingTag="h2"
        eyebrow="Mesa de ayuda"
        title="Tickets"
        subtitle="Mesa de ayuda operativa. No incluye proyectos ni contenido documental."
        icon={<LifeBuoy className="h-5 w-5" aria-hidden="true" />}
      />

      {/* Pestañas rápidas */}
      <div
        role="tablist"
        aria-label="Vistas rápidas de tickets"
        className="inline-flex items-center gap-1 rounded-xl border border-line bg-subtle p-1"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={[
                'min-h-[40px] sm:min-h-[32px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                active
                  ? 'bg-accent text-white shadow-[var(--shadow-card)]'
                  : 'text-ink-secondary hover:text-accent hover:bg-surface/60',
              ].join(' ')}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Búsqueda y filtros */}
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar tickets por texto"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por número, título, persona o categoría…"
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TicketStatus | 'todos')}
            className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
          >
            <option value="todos">Estado: Todos</option>
            <option value="abierto">Abierto</option>
            <option value="en_curso">En curso</option>
            <option value="resuelto">Resuelto</option>
            <option value="cerrado">Cerrado</option>
          </select>

          <select
            aria-label="Filtrar por prioridad"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as PriorityLevel | 'todas')}
            className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
          >
            <option value="todas">Prioridad: Todas</option>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>

          <select
            aria-label="Filtrar por quién reportó"
            value={requesterFilter}
            onChange={(e) => setRequesterFilter(e.target.value)}
            className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
          >
            <option value="todos">Reportó: Todos</option>
            {requesters.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por asignado"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
          >
            <option value="todos">Asignado: Todos</option>
            <option value="sin_asignar">Sin asignar</option>
            {SUPPORT_AGENTS.map((agent) => (
              <option key={agent} value={agent}>
                {agent}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TicketCategory | 'todas')}
            className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
          >
            <option value="todas">Categoría: Todas</option>
            {TICKET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        caption="Listado de tickets de soporte"
        rows={filtered}
        columns={columns}
        getRowKey={(t) => t.id}
        loading={loading}
        error={error}
        onRetry={() => {
          if (simulationMode === 'error' || simulationMode === 'loading') {
            setSimulationMode('normal');
          } else {
            void load();
          }
        }}
        emptyTitle="Sin tickets"
        emptyDescription="No hay tickets con esos criterios. Cambia la búsqueda o los filtros."
        emptyActionLabel={simulationMode === 'empty' ? 'Volver a datos de prueba' : 'Limpiar filtros'}
        onEmptyAction={() => {
          if (simulationMode === 'empty') {
            setSimulationMode('normal');
          } else {
            clearFilters();
          }
        }}
        renderMobileRow={(t) => (
          <Link to={`/admin/tickets/${t.id}`} className="block space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-accent">{t.code}</span>
              <StatusBadge status={t.status} />
            </div>
            <p className="text-sm font-medium text-ink">{t.title}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
              <StatusBadge status={t.priority} />
              <span>{t.requesterName}</span>
              <span>{t.assignedTo ?? 'Sin asignar'}</span>
            </div>
          </Link>
        )}
      />
    </div>
  );
}
