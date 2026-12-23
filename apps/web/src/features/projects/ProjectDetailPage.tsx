import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { PageHeader } from '../../components/ui/PageHeader';
import { ProgressBar, ProjectStatusBadge, RequirementBadge } from '../../components/ui/ProjectBits';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { ApiError, api } from '../../lib/api';
import { KIND_LABEL, PROJECT_STATUS_LABEL, type ProjectDetail, type ProjectStatus, type Requirement } from '../../lib/projects';
import { useSession } from '../../lib/session';
import { useAsync } from '../../lib/useAsync';

const msg = (e: unknown) => (e instanceof ApiError ? e.message : 'No se pudo completar la acción.');

export default function ProjectDetailPage() {
  const { id = '' } = useParams();
  const { user } = useSession();
  const isHead = user?.role === 'HEAD';
  const [state, retry] = useAsync(() => api<{ data: ProjectDetail }>(`/projects/${id}`).then((r) => r.data));
  const [na, setNa] = useState<Requirement | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);

  if (state.status === 'loading') return <Skeleton />;
  if (state.status === 'error') {
    return state.error instanceof ApiError && state.error.status === 404
      ? <div className="py-16 text-center"><h1 className="text-xl font-bold">Proyecto no encontrado</h1><Link className="text-brand underline" to="/app/proyectos">Volver a proyectos</Link></div>
      : <ErrorState error={state.error} onRetry={retry} />;
  }
  const p = state.data;
  const done = () => { setNa(null); setStatusOpen(false); setTeamOpen(false); retry(); };

  return (
    <>
      <Link to="/app/proyectos" className="mb-2 inline-block text-sm text-brand underline">← Proyectos</Link>
      <PageHeader title={p.name} description={p.description}
        action={isHead ? <div className="flex gap-2"><Button variant="secondary" onClick={() => setTeamOpen(true)}>Equipo</Button><Button variant="secondary" onClick={() => setStatusOpen(true)}>Cambiar estado</Button></div> : undefined} />
      <div className="mb-6 grid gap-4 rounded-xl border border-line bg-white p-4 lg:grid-cols-[2fr_1fr]">
        <ProgressBar progress={p.progress} label="Avance del proyecto" />
        <dl className="space-y-1 text-sm">
          <div className="flex items-center justify-between"><dt className="text-ink-soft">Estado</dt><dd><ProjectStatusBadge status={p.status} /></dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Tipo</dt><dd>{KIND_LABEL[p.kind]}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">APIs</dt><dd>{p.hasApis ? 'Sí' : 'No'}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Datos personales</dt><dd>{p.handlesPersonalData ? 'Sí' : 'No'}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Fechas</dt><dd>{p.startDate} a {p.endDate}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-ink-soft">Equipo</dt><dd className="text-right">{p.engineers.length ? p.engineers.map((e) => e.fullName).join(', ') : 'Sin ingenieros'}</dd></div>
        </dl>
      </div>
      {p.progress.applicable > 0 && p.engineers.length === 0 && <p className="mb-4 rounded-lg bg-tint p-3 text-sm">Este proyecto no tiene ingenieros asignados. Asigna a alguien desde "Equipo".</p>}
      {p.closure && <p className="mb-4 rounded-lg bg-warn/10 p-3 text-sm"><b>Cerrado con {p.closure.missing.length} documentos faltantes.</b> Motivo: {p.closure.reason}</p>}

      <h2 className="mb-2 text-lg font-bold">Documentos obligatorios por categoría</h2>
      <div className="space-y-4">
        {p.categories.map((c) => (
          <section key={c.code} className="rounded-xl border border-line bg-white" aria-labelledby={`cat-${c.code}`}>
            <div className="border-b border-line p-3">
              <h3 id={`cat-${c.code}`} className="mb-2 font-display font-bold">{c.code} · {c.name}</h3>
              <ProgressBar progress={c.progress} label="Categoría" />
            </div>
            <ul className="divide-y divide-line">
              {c.requirements.map((q) => (
                <li key={q.typeId} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <span>{q.name}{q.notApplicableReason && <span className="block text-xs text-ink-soft">Motivo: {q.notApplicableReason}</span>}</span>
                  <span className="flex items-center gap-2">
                    <RequirementBadge status={q.status} />
                    {isHead && q.status !== 'no_aplica' && <Button variant="ghost" onClick={() => setNa(q)}>No aplica</Button>}
                    {isHead && q.status === 'no_aplica' && <Button variant="ghost" onClick={() => api(`/projects/${p.id}/not-applicable/${q.typeId}`, { method: 'DELETE' }).then(retry)}>Quitar</Button>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {isHead && <NotApplicableDialog projectId={p.id} req={na} onClose={() => setNa(null)} onDone={done} />}
      {isHead && <StatusDialog project={p} open={statusOpen} onClose={() => setStatusOpen(false)} onDone={done} />}
      {isHead && <TeamDialog project={p} open={teamOpen} onClose={() => setTeamOpen(false)} onDone={done} />}
    </>
  );
}

function NotApplicableDialog({ projectId, req, onClose, onDone }: { projectId: string; req: Requirement | null; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  return (
    <Dialog open={!!req} title={`Marcar como "No aplica"`} onClose={() => { setReason(''); setErr(''); onClose(); }}>
      <p className="text-sm">{req?.name} saldrá del total de obligatorios. Escribe el motivo; queda en auditoría.</p>
      <label className="block space-y-1 text-sm font-medium">Motivo
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="w-full rounded-lg border border-line p-2 text-sm font-normal" />
      </label>
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button onClick={async () => { try { await api(`/projects/${projectId}/not-applicable`, { method: 'POST', body: { typeId: req?.typeId, reason } }); setReason(''); onDone(); } catch (e) { setErr(reason.trim().length < 10 ? 'Escribe el motivo (mínimo 10 caracteres).' : msg(e)); } }}>Confirmar</Button></div>
    </Dialog>
  );
}

function StatusDialog({ project, open, onClose, onDone }: { project: ProjectDetail; open: boolean; onClose: () => void; onDone: () => void }) {
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const missing = project.categories.flatMap((c) => c.requirements).filter((q) => q.status !== 'aprobado' && q.status !== 'no_aplica');
  const needsReason = status === 'cerrado' && missing.length > 0;
  return (
    <Dialog open={open} title="Cambiar estado del proyecto" onClose={onClose}>
      <fieldset className="space-y-1">
        <legend className="sr-only">Estado</legend>
        {(Object.keys(PROJECT_STATUS_LABEL) as ProjectStatus[]).map((s) => (
          <label key={s} className="flex min-h-11 items-center gap-2 text-sm"><input type="radio" name="st" checked={status === s} onChange={() => setStatus(s)} /> {PROJECT_STATUS_LABEL[s]}</label>
        ))}
      </fieldset>
      {needsReason && (
        <div className="space-y-2">
          <p className="text-sm">Faltan {missing.length} documentos obligatorios: {missing.map((m) => m.name).join(', ')}. Para cerrar, escribe el motivo; quedan registrados en el cierre.</p>
          <textarea aria-label="Motivo del cierre" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="w-full rounded-lg border border-line p-2 text-sm" />
        </div>
      )}
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button disabled={status === project.status} onClick={async () => { try { await api(`/projects/${project.id}/status`, { method: 'PATCH', body: { status, ...(needsReason ? { reason } : {}) } }); onDone(); } catch (e) { setErr(msg(e)); } }}>Guardar</Button></div>
    </Dialog>
  );
}

function TeamDialog({ project, open, onClose, onDone }: { project: ProjectDetail; open: boolean; onClose: () => void; onDone: () => void }) {
  const [engineers] = useAsync(() => api<{ data: { id: string; fullName: string }[] }>('/projects/engineers').then((r) => r.data));
  const [picked, setPicked] = useState<string[]>(project.engineerIds);
  const [err, setErr] = useState('');
  return (
    <Dialog open={open} title="Equipo del proyecto" onClose={onClose}>
      {engineers.status === 'loading' && <Skeleton rows={2} />}
      {engineers.status === 'ok' && (
        <fieldset className="space-y-1">
          <legend className="mb-1 text-sm">Ingenieros activos</legend>
          {engineers.data.length === 0 && <p className="text-sm text-ink-soft">No hay ingenieros activos.</p>}
          {engineers.data.map((e) => (
            <label key={e.id} className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={picked.includes(e.id)} onChange={(ev) => setPicked((l) => ev.target.checked ? [...l, e.id] : l.filter((x) => x !== e.id))} /> {e.fullName}
            </label>
          ))}
        </fieldset>
      )}
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button onClick={async () => { try { await api(`/projects/${project.id}/engineers`, { method: 'PUT', body: { engineerIds: picked } }); onDone(); } catch (e) { setErr(msg(e)); } }}>Guardar equipo</Button></div>
    </Dialog>
  );
}
