import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ApiError, api } from '../../lib/api';
import { ROLE_LABEL, type Role, type User } from '../../lib/roles';
import { useSession } from '../../lib/session';
import { useAsync } from '../../lib/useAsync';

const ROLES = Object.keys(ROLE_LABEL) as Role[];
const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const createSchema = z.object({
  fullName: z.string().trim().min(3, 'Escribe el nombre completo.').max(120),
  email: z.string().trim().toLowerCase().email('Escribe un correo válido.'),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER']),
});
type CreateForm = z.infer<typeof createSchema>;

type Modal = { kind: 'create' } | { kind: 'status'; user: User } | { kind: 'role'; user: User } | null;

export default function UsersPage() {
  const { user: me } = useSession();
  const [state, retry] = useAsync(() => api<{ data: User[] }>('/admin/users').then((r) => r.data));
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState<Modal>(null);

  const rows = useMemo(() => {
    if (state.status !== 'ok') return [];
    return state.data.filter((u) =>
      (!q || norm(`${u.fullName} ${u.email}`).includes(norm(q))) && (!role || u.role === role) && (!status || u.status === status));
  }, [state, q, role, status]);

  const done = () => { setModal(null); retry(); };

  return (
    <>
      <PageHeader title="Usuarios" description="Crea, cambia el rol, activa o desactiva cuentas. Los usuarios no se eliminan."
        action={<Button onClick={() => setModal({ kind: 'create' })}><UserPlus size={18} aria-hidden /> Nuevo usuario</Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <Field label="Buscar" placeholder="Nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        <SelectField label="Rol" value={role} onChange={(e) => setRole(e.target.value as Role | '')}>
          <option value="">Todos</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </SelectField>
        <SelectField label="Estado" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos</option><option value="activo">Activo</option><option value="invitado">Invitado</option><option value="inactivo">Inactivo</option>
        </SelectField>
      </div>

      {state.status === 'loading' && <Skeleton />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={retry} />}
      {state.status === 'ok' && (rows.length === 0
        ? <EmptyState title="No hay usuarios con esos criterios" hint="Cambia la búsqueda o los filtros." />
        : (
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Usuarios</caption>
              <thead className="bg-canvas text-xs text-ink-soft"><tr>
                <th scope="col" className="p-3">Nombre</th><th scope="col" className="p-3">Correo</th><th scope="col" className="p-3">Rol</th>
                <th scope="col" className="p-3">Estado</th><th scope="col" className="p-3 text-right">Acciones</th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-medium">{u.fullName}</td><td className="p-3">{u.email}</td>
                    <td className="p-3">{ROLE_LABEL[u.role]}</td><td className="p-3"><StatusBadge kind={u.status} /></td>
                    <td className="p-3">
                      {u.id === me?.id ? <span className="block text-right text-xs text-ink-soft">Tu cuenta</span> : (
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" onClick={() => setModal({ kind: 'role', user: u })}>Cambiar rol</Button>
                          {u.status !== 'invitado' && (
                            <Button variant="ghost" onClick={() => setModal({ kind: 'status', user: u })}>{u.status === 'activo' ? 'Desactivar' : 'Activar'}</Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      <CreateDialog open={modal?.kind === 'create'} onClose={() => setModal(null)} onDone={done} />
      <StatusDialog user={modal?.kind === 'status' ? modal.user : null} onClose={() => setModal(null)} onDone={done} />
      <RoleDialog user={modal?.kind === 'role' ? modal.user : null} onClose={() => setModal(null)} onDone={done} />
    </>
  );
}

const msg = (e: unknown) => (e instanceof ApiError ? e.message : 'No se pudo completar la acción.');

function CreateDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [err, setErr] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CreateForm>({ resolver: zodResolver(createSchema), defaultValues: { role: 'ENGINEER' } });
  const submit = handleSubmit(async (body) => {
    setErr('');
    try { await api('/admin/users', { method: 'POST', body }); reset(); onDone(); } catch (e) { setErr(msg(e)); }
  });
  return (
    <Dialog open={open} title="Nuevo usuario" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-3">
        <Field label="Nombre completo" error={errors.fullName?.message} {...register('fullName')} />
        <Field label="Correo" type="email" error={errors.email?.message} {...register('email')} />
        <Field label="Teléfono (opcional)" error={errors.phone?.message} {...register('phone')} />
        <SelectField label="Rol" error={errors.role?.message} {...register('role')}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</SelectField>
        <p className="text-xs text-ink-soft">Queda como Invitado y se registra en auditoría.</p>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={isSubmitting}>Crear usuario</Button></div>
      </form>
    </Dialog>
  );
}

function StatusDialog({ user, onClose, onDone }: { user: User | null; onClose: () => void; onDone: () => void }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return <Dialog open={false} title="" onClose={onClose}>{null}</Dialog>;
  const next = user.status === 'activo' ? 'inactivo' : 'activo';
  const go = async () => {
    setBusy(true); setErr('');
    try { await api(`/admin/users/${user.id}/status`, { method: 'PATCH', body: { status: next } }); onDone(); } catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  };
  return (
    <Dialog open title={next === 'inactivo' ? `Desactivar a ${user.fullName}` : `Activar a ${user.fullName}`} onClose={onClose}>
      <p className="text-sm">{next === 'inactivo' ? `${user.fullName} ya no podrá ingresar. Sus registros se conservan: los usuarios no se eliminan.` : `${user.fullName} podrá ingresar de nuevo.`} Queda en auditoría.</p>
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button variant={next === 'inactivo' ? 'danger' : 'primary'} loading={busy} onClick={go}>{next === 'inactivo' ? 'Desactivar' : 'Activar'}</Button></div>
    </Dialog>
  );
}

function RoleDialog({ user, onClose, onDone }: { user: User | null; onClose: () => void; onDone: () => void }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState<Role | null>(null);
  if (!user) return <Dialog open={false} title="" onClose={onClose}>{null}</Dialog>;
  const current = value ?? user.role;
  const go = async () => {
    setBusy(true); setErr('');
    try { await api(`/admin/users/${user.id}/role`, { method: 'PATCH', body: { role: current } }); setValue(null); onDone(); } catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  };
  return (
    <Dialog open title={`Cambiar rol de ${user.fullName}`} onClose={() => { setValue(null); onClose(); }}>
      <SelectField label="Rol" value={current} onChange={(e) => setValue(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</SelectField>
      <p className="text-xs text-ink-soft">Queda en auditoría.</p>
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={busy} disabled={current === user.role} onClick={go}>Guardar rol</Button></div>
    </Dialog>
  );
}
