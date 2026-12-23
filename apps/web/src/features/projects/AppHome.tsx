import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { ProgressBar, ProjectStatusBadge } from '../../components/ui/ProjectBits';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { useAsync } from '../../lib/useAsync';
import type { ProjectsResponse } from './ProjectsListPage';

export default function AppHome() {
  const { user } = useSession();
  const isHead = user?.role === 'HEAD';
  const [state, retry] = useAsync(() => api<ProjectsResponse>('/projects'));
  const first = user?.fullName.split(' ')[0] ?? '';

  if (state.status === 'loading') return <Skeleton />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  const { data, global } = state.data;
  const active = data.filter((p) => p.status === 'activo');
  const paused = data.filter((p) => p.status === 'en_pausa').length;
  const toReview = data.reduce((n, p) => n + p.pending, 0);

  return (
    <>
      <PageHeader title={`Hola, ${first}`} description={isHead ? 'Así va el avance de los proyectos del área.' : 'Estos son tus proyectos y lo que sigue.'} />
      {isHead && (
        <div className="mb-6 grid gap-3 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="rounded-xl border border-line bg-white p-4"><ProgressBar progress={global} label="Avance global (proyectos activos)" /></div>
          <div className="rounded-xl border border-line bg-white p-4"><p className="text-xs text-ink-soft">Proyectos</p><p className="text-2xl font-extrabold">{active.length} <span className="text-sm font-medium text-ink-soft">activos</span></p><p className="text-xs text-ink-soft">{paused} en pausa</p></div>
          <div className="rounded-xl border border-line bg-white p-4"><p className="text-xs text-ink-soft">Por revisar</p><p className="text-2xl font-extrabold">{toReview}</p><p className="text-xs text-ink-soft">documentos pendientes</p></div>
        </div>
      )}
      <h2 className="mb-2 text-lg font-bold">{isHead ? 'Proyectos activos' : 'Mis proyectos'}</h2>
      {active.length === 0
        ? <EmptyState title={isHead ? 'No hay proyectos activos' : 'Estás al día'} hint={isHead ? 'Crea un proyecto desde "Proyectos".' : 'No tienes proyectos activos asignados.'} />
        : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {active.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Link to={`/app/proyectos/${p.id}`} className="font-display font-bold text-brand hover:underline">{p.name}</Link>
                  <ProjectStatusBadge status={p.status} />
                </div>
                <ProgressBar progress={p.progress} />
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
