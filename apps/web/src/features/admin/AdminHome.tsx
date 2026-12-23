import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import { ROLE_LABEL, type AuditEntry, type Role, type User } from '../../lib/roles';
import { useSession } from '../../lib/session';
import { useAsync } from '../../lib/useAsync';

export default function AdminHome() {
  const { user } = useSession();
  const [state, retry] = useAsync(async () => {
    const [u, a] = await Promise.all([api<{ data: User[] }>('/admin/users'), api<{ data: AuditEntry[] }>('/admin/audit')]);
    return { users: u.data, audit: a.data.slice(0, 5) };
  });

  if (user?.role !== 'SUPER_ADMIN') {
    return <PageHeader title={`Hola, ${user?.fullName.split(' ')[0] ?? ''}`} description="Tu inicio de Soporte se construye en la siguiente etapa." />;
  }
  if (state.status === 'loading') return <Skeleton />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;

  const { users, audit } = state.data;
  const count = (f: (u: User) => boolean) => users.filter(f).length;
  const activeAdmins = count((u) => u.role === 'SUPER_ADMIN' && u.status === 'activo');
  const roles: Role[] = ['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER'];

  return (
    <>
      <PageHeader title="Inicio" description="Resumen de usuarios y actividad reciente." />
      {activeAdmins < 2 && <p role="alert" className="mb-4 rounded-lg bg-warn/10 p-3 text-sm text-warn">Solo hay un Super Admin activo. Debe haber al menos dos.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(['activo', 'invitado', 'inactivo'] as const).map((s) => (
          <div key={s} className="rounded-xl border border-line bg-white p-4">
            <StatusBadge kind={s} />
            <p className="mt-2 text-3xl font-extrabold">{count((u) => u.status === s)}</p>
          </div>
        ))}
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="text-xs font-semibold text-ink-soft">Por rol</p>
          <ul className="mt-1 text-sm">{roles.map((r) => <li key={r}>{ROLE_LABEL[r]}: <b>{count((u) => u.role === r)}</b></li>)}</ul>
        </div>
      </div>
      <h2 className="mb-2 mt-8 text-lg font-bold">Últimas acciones</h2>
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {audit.length === 0 && <li className="p-4 text-sm text-ink-soft">Aún no hay acciones registradas.</li>}
        {audit.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <span><b>{e.actorName}</b> · {e.action} · {e.target}</span>
            <span className="text-xs text-ink-soft">{fmtDateTime(e.at)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
