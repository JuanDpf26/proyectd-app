import { Hammer, ShieldOff } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { homeOf } from '../lib/roles';
import { useSession } from '../lib/session';

export function Forbidden() {
  const { user } = useSession();
  return (
    <div className="mx-auto max-w-md space-y-3 py-16 text-center">
      <ShieldOff aria-hidden className="mx-auto text-bad" size={36} />
      <h1 className="text-xl font-bold">Sin permiso</h1>
      <p className="text-sm text-ink-soft">Tu rol no puede ver esta sección.</p>
      <Link className="text-brand underline" to={user ? homeOf(user.role) : '/login'}>Volver al inicio</Link>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-3 py-16 text-center">
      <h1 className="text-xl font-bold">No encontrado</h1>
      <Link className="text-brand underline" to="/">Ir al inicio</Link>
    </div>
  );
}

export function InConstruction() {
  const { pathname } = useLocation();
  return (
    <>
      <PageHeader title="En construcción" description="Este módulo ya está planeado y se construye en la siguiente etapa." />
      <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-6 text-sm text-ink-soft">
        <Hammer aria-hidden className="text-brand-mid" /> Ruta: <code>{pathname}</code>
      </div>
    </>
  );
}
