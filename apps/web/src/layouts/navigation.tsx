import { ClipboardList, FileSearch, FolderKanban, Home, LifeBuoy, ScrollText, Search, Settings, ShieldCheck, Users, Activity, BarChart3, Upload } from 'lucide-react';
import type { Role } from '../lib/roles';
import type { NavItem } from './Shell';

const i = (C: typeof Home) => <C size={18} aria-hidden />;

/** Menús por rol, según la planeación. Las rutas sin pantalla aún muestran "En construcción". */
export const NAV: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [
    { to: '/admin', label: 'Inicio', icon: i(Home), end: true },
    { to: '/admin/usuarios', label: 'Usuarios', icon: i(Users) },
    { to: '/admin/auditoria', label: 'Auditoría', icon: i(ScrollText) },
    { to: '/admin/seguridad', label: 'Seguridad', icon: i(ShieldCheck) },
    { to: '/admin/configuracion', label: 'Configuración', icon: i(Settings) },
  ],
  SUPPORT: [
    { to: '/admin', label: 'Inicio', icon: i(Home), end: true },
    { to: '/admin/tickets', label: 'Tickets', icon: i(LifeBuoy) },
    { to: '/admin/salud', label: 'Salud', icon: i(Activity) },
    { to: '/admin/metricas', label: 'Métricas', icon: i(BarChart3) },
    { to: '/admin/configuracion', label: 'Configuración', icon: i(Settings) },
  ],
  HEAD: [
    { to: '/app', label: 'Inicio', icon: i(Home), end: true },
    { to: '/app/proyectos', label: 'Proyectos', icon: i(FolderKanban) },
    { to: '/app/revision', label: 'Revisión', icon: i(ClipboardList) },
    { to: '/app/reportes', label: 'Reportes', icon: i(BarChart3) },
    { to: '/app/buscar', label: 'Buscar', icon: i(Search) },
  ],
  ENGINEER: [
    { to: '/app', label: 'Inicio', icon: i(Home), end: true },
    { to: '/app/proyectos', label: 'Proyectos', icon: i(FolderKanban) },
    { to: '/app/subir', label: 'Subir', icon: i(Upload) },
    { to: '/app/buscar', label: 'Buscar', icon: i(FileSearch) },
  ],
};
