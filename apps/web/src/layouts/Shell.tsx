import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ROLE_LABEL } from '../lib/roles';
import { useSession } from '../lib/session';

export interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean }

/** Encabezado con filo vino de 3 px, menú lateral en escritorio y barra inferior en móvil. */
export function Shell({ items, surface }: { items: NavItem[]; surface: 'BackOffice' | 'PWA' }) {
  const { user, signOut } = useSession();
  const link = ({ isActive }: { isActive: boolean }) =>
    `press flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium ${isActive ? 'bg-tint text-brand-deep' : 'text-ink-soft hover:bg-canvas'}`;
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b-[3px] border-b-wine bg-brand px-4 text-white">
        <p className="font-display text-lg font-extrabold">ProyecTD <span className="ml-1 text-xs font-medium opacity-80">{surface}</span></p>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:block">{user?.fullName} · {user && ROLE_LABEL[user.role]}</span>
          <button onClick={signOut} className="press inline-flex min-h-11 items-center gap-1 rounded-lg px-2 hover:bg-white/10" aria-label="Cerrar sesión">
            <LogOut size={18} aria-hidden /> <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1400px]">
        <nav aria-label="Principal" className="sticky top-[60px] hidden h-[calc(100dvh-60px)] w-60 shrink-0 space-y-1 border-r border-line bg-white p-3 md:block">
          {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link}>{i.icon}{i.label}</NavLink>)}
        </nav>
        <main className="min-w-0 flex-1 p-4 pb-24 md:p-8"><Outlet /></main>
      </div>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-white p-1 md:hidden">
        {items.slice(0, 5).map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `press flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] ${isActive ? 'text-brand-deep' : 'text-ink-soft'}`}>
            {i.icon}{i.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
