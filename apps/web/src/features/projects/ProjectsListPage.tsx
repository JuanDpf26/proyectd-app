import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectField } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { ProgressBar, ProjectStatusBadge } from '../../components/ui/ProjectBits';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { ApiError, api } from '../../lib/api';
import { KIND_LABEL, type ProjectSummary } from '../../lib/projects';
import { useSession } from '../../lib/session';
import { useAsync } from '../../lib/useAsync';

export interface ProjectsResponse { data: ProjectSummary[]; global: { approved: number; applicable: number; percent: number } }

export default function ProjectsListPage() {
  const { user } = useSession();
  const isHead = user?.role === 'HEAD';
  const [state, retry] = useAsync(() => api<ProjectsResponse>('/projects'));
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);

  const rows = useMemo(() => state.status !== 'ok' ? [] : state.data.data.filter((p) =>
    (!q || p.name.toLowerCase().includes(q.toLowerCase())) && (!status || p.status === status)), [state, q, status]);

  return (
    <>
      <PageHeader title={isHead ? 'Proyectos' : 'Mis proyectos'} description={isHead ? 'Todos los proyectos del área.' : 'Los proyectos donde estás asignado.'}
        action={isHead ? <Button onClick={() => setCreating(true)}><Plus size={18} aria-hidden /> Nuevo proyecto</Button> : undefined} />
      <div className="mb-4 grid gap-2 sm:grid-cols-2">
        <Field label="Buscar" placeholder="Nombre del proyecto" value={q} onChange={(e) => setQ(e.target.value)} />
        <SelectField label="Estado" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos</option><option value="activo">Activo</option><option value="en_pausa">En pausa</option><option value="cerrado">Cerrado</option>
        </SelectField>
      </div>
      {state.status === 'loading' && <Skeleton />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={retry} />}
      {state.status === 'ok' && (rows.length === 0
        ? <EmptyState title={isHead ? 'Aún no hay proyectos' : 'No tienes proyectos asignados'} hint={isHead ? 'Crea el primero con "Nuevo proyecto".' : 'Cuando la Jefa te asigne uno, aparecerá aquí.'} />
        : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {rows.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-white p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/app/proyectos/${p.id}`} className="font-display text-base font-bold text-brand hover:underline">{p.name}</Link>
                  <ProjectStatusBadge status={p.status} />
                </div>
                <p className="mb-3 text-xs text-ink-soft">{KIND_LABEL[p.kind]} · {p.startDate} a {p.endDate}{p.pending > 0 ? ` · ${p.pending} por revisar` : ''}</p>
                <ProgressBar progress={p.progress} />
              </li>
            ))}
          </ul>
        ))}
      {isHead && <CreateProject open={creating} onClose={() => setCreating(false)} />}
    </>
  );
}

const schema = z.object({
  name: z.string().trim().min(3, 'Escribe el nombre del proyecto.').max(120),
  description: z.string().trim().max(500),
  startDate: z.string().min(1, 'Elige la fecha de inicio.'),
  endDate: z.string().min(1, 'Elige la fecha de fin.'),
  kind: z.enum(['software', 'proceso']),
  hasApis: z.boolean(),
  handlesPersonalData: z.boolean(),
}).refine((p) => p.endDate >= p.startDate, { message: 'La fecha de fin no puede ser anterior al inicio.', path: ['endDate'] });
type Form = z.infer<typeof schema>;

function CreateProject({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema), defaultValues: { kind: 'software', hasApis: false, handlesPersonalData: false, description: '' },
  });
  const kind = watch('kind');
  const submit = handleSubmit(async (body) => {
    setErr('');
    try {
      const r = await api<{ data: ProjectSummary }>('/projects', { method: 'POST', body: { ...body, hasApis: body.kind === 'software' && body.hasApis } });
      nav(`/app/proyectos/${r.data.id}`);
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'No se pudo crear el proyecto.'); }
  });
  return (
    <Dialog open={open} title="Nuevo proyecto" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-3">
        <Field label="Nombre" error={errors.name?.message} {...register('name')} />
        <Field label="Descripción (opcional)" error={errors.description?.message} {...register('description')} />
        <div className="grid grid-cols-2 gap-2">
          <Field label="Inicio" type="date" error={errors.startDate?.message} {...register('startDate')} />
          <Field label="Fin" type="date" error={errors.endDate?.message} {...register('endDate')} />
        </div>
        <SelectField label="Tipo" {...register('kind', { onChange: (e) => { if (e.target.value === 'proceso') setValue('hasApis', false); } })}>
          <option value="software">Software</option><option value="proceso">Proceso</option>
        </SelectField>
        {kind === 'software' && (
          <label className="flex min-h-11 items-start gap-2 text-sm"><input type="checkbox" className="mt-1" {...register('hasApis')} />
            <span><b>Tiene APIs.</b> Vuelve obligatoria la documentación de APIs.</span></label>
        )}
        <label className="flex min-h-11 items-start gap-2 text-sm"><input type="checkbox" className="mt-1" {...register('handlesPersonalData')} />
          <span><b>Maneja datos personales o sensibles.</b> Vuelve obligatorio el modelo de amenazas.</span></label>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={isSubmitting}>Crear proyecto</Button></div>
      </form>
    </Dialog>
  );
}
