import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import type { AuditEntry } from '../../lib/roles';
import { useAsync } from '../../lib/useAsync';

export default function AuditPage() {
  const [state, retry] = useAsync(() => api<{ data: AuditEntry[] }>('/admin/audit').then((r) => r.data));
  return (
    <>
      <PageHeader title="Auditoría" description="Los registros no se pueden modificar." />
      {state.status === 'loading' && <Skeleton />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={retry} />}
      {state.status === 'ok' && (state.data.length === 0
        ? <EmptyState title="Aún no hay registros" hint="Las acciones administrativas aparecerán aquí." />
        : (
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Registro de auditoría</caption>
              <thead className="bg-canvas text-xs text-ink-soft">
                <tr><th scope="col" className="p-3">Fecha</th><th scope="col" className="p-3">Quién</th><th scope="col" className="p-3">Acción</th><th scope="col" className="p-3">Detalle</th><th scope="col" className="p-3">Resultado</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {state.data.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap p-3">{fmtDateTime(e.at)}</td><td className="p-3">{e.actorName}</td>
                    <td className="p-3">{e.action}</td><td className="p-3">{e.target}</td><td className="p-3"><StatusBadge kind={e.outcome} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </>
  );
}
