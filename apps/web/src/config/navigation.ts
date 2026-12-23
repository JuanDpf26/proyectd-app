import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  FolderKanban,
  FolderTree,
  GitBranch,
  History,
  Home,
  LifeBuoy,
  MessageSquareText,
  PlugZap,
  Search,
  Settings,
  Shield,
  Ticket,
  TrendingUp,
  UserCircle,
  Users,
} from 'lucide-react';
import { AppSurface, ROLE_SURFACE, Role } from '../types';

export interface NavItem {
  id: string;
  path: string;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
  surface: AppSurface;
  roles: Role[];
  /** Si true en PWA móvil, aparece directamente en la barra inferior (4 máx + «Más»). */
  primaryMobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  // ---- BACKOFFICE (/admin) — SUPER ADMIN ----
  {
    id: 'adm-inicio',
    path: '/admin/inicio',
    label: 'Inicio',
    mobileLabel: 'Inicio',
    icon: Home,
    surface: 'admin',
    roles: ['SUPER_ADMIN', 'SUPPORT'],
  },
  {
    id: 'adm-usuarios',
    path: '/admin/usuarios',
    label: 'Usuarios',
    mobileLabel: 'Usuarios',
    icon: Users,
    surface: 'admin',
    roles: ['SUPER_ADMIN'],
  },
  {
    id: 'adm-auditoria',
    path: '/admin/auditoria',
    label: 'Auditoría',
    mobileLabel: 'Auditoría',
    icon: History,
    surface: 'admin',
    roles: ['SUPER_ADMIN'],
  },
  {
    id: 'adm-seguridad',
    path: '/admin/seguridad',
    label: 'Seguridad',
    mobileLabel: 'Seguridad',
    icon: Shield,
    surface: 'admin',
    roles: ['SUPER_ADMIN'],
  },

  // ---- BACKOFFICE (/admin) — SOPORTE ----
  {
    id: 'sup-tickets',
    path: '/admin/tickets',
    label: 'Tickets',
    mobileLabel: 'Tickets',
    icon: Ticket,
    surface: 'admin',
    roles: ['SUPPORT'],
  },
  {
    id: 'sup-respuestas',
    path: '/admin/respuestas',
    label: 'Respuestas guardadas',
    mobileLabel: 'Respuestas',
    icon: MessageSquareText,
    surface: 'admin',
    roles: ['SUPPORT'],
  },
  {
    id: 'sup-guias',
    path: '/admin/guias',
    label: 'Guías y novedades',
    mobileLabel: 'Guías',
    icon: BookOpen,
    surface: 'admin',
    roles: ['SUPPORT'],
  },
  {
    id: 'sup-salud',
    path: '/admin/salud',
    label: 'Salud del sistema',
    mobileLabel: 'Salud',
    icon: Activity,
    surface: 'admin',
    roles: ['SUPPORT'],
  },
  {
    id: 'sup-metricas',
    path: '/admin/metricas',
    label: 'Métricas',
    mobileLabel: 'Métricas',
    icon: BarChart3,
    surface: 'admin',
    roles: ['SUPPORT'],
  },

  // ---- BACKOFFICE (/admin) — COMPARTIDOS ----
  {
    id: 'adm-configuracion',
    path: '/admin/configuracion',
    label: 'Configuración',
    mobileLabel: 'Config.',
    icon: Settings,
    surface: 'admin',
    roles: ['SUPER_ADMIN', 'SUPPORT'],
  },
  {
    id: 'adm-integraciones',
    path: '/admin/integraciones',
    label: 'Integraciones y continuidad',
    mobileLabel: 'Integraciones',
    icon: PlugZap,
    surface: 'admin',
    roles: ['SUPER_ADMIN'],
  },
  {
    id: 'adm-versiones',
    path: '/admin/versiones',
    label: 'Cambios y versiones',
    mobileLabel: 'Versiones',
    icon: GitBranch,
    surface: 'admin',
    roles: ['SUPER_ADMIN'],
  },
  {
    id: 'adm-perfil',
    path: '/admin/perfil',
    label: 'Mi perfil',
    mobileLabel: 'Perfil',
    icon: UserCircle,
    surface: 'admin',
    roles: ['SUPER_ADMIN', 'SUPPORT'],
  },

  // ---- PWA (/app) — JEFA e INGENIERO ----
  {
    id: 'app-inicio',
    path: '/app/inicio',
    label: 'Inicio',
    mobileLabel: 'Inicio',
    icon: Home,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
    primaryMobile: true,
  },
  {
    id: 'app-proyectos',
    path: '/app/proyectos',
    label: 'Proyectos',
    mobileLabel: 'Proyectos',
    icon: FolderKanban,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
    primaryMobile: true,
  },
  {
    id: 'app-revision',
    path: '/app/revision',
    label: 'Revisión',
    mobileLabel: 'Revisión',
    icon: ClipboardCheck,
    surface: 'app',
    roles: ['HEAD'],
    primaryMobile: true,
  },
  {
    id: 'app-seguimiento',
    path: '/app/seguimiento',
    label: 'Seguimiento',
    mobileLabel: 'Avance',
    icon: TrendingUp,
    surface: 'app',
    roles: ['HEAD'],
  },
  {
    id: 'app-reportes',
    path: '/app/reportes',
    label: 'Reportes',
    mobileLabel: 'Reportes',
    icon: FileSpreadsheet,
    surface: 'app',
    roles: ['HEAD'],
  },
  {
    id: 'app-categorias',
    path: '/app/categorias',
    label: 'Categorías y plantillas',
    mobileLabel: 'Catálogo',
    icon: FolderTree,
    surface: 'app',
    roles: ['HEAD'],
  },
  {
    id: 'app-buscar',
    path: '/app/buscar',
    label: 'Buscar',
    mobileLabel: 'Buscar',
    icon: Search,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
    primaryMobile: true,
  },
  {
    id: 'app-avisos',
    path: '/app/avisos',
    label: 'Avisos',
    mobileLabel: 'Avisos',
    icon: Bell,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
  },
  {
    id: 'app-reportar',
    path: '/app/reportar',
    label: 'Reportar un problema',
    mobileLabel: 'Reportar',
    icon: LifeBuoy,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
  },
  {
    id: 'app-guias',
    path: '/app/guias',
    label: 'Guías y novedades',
    mobileLabel: 'Guías',
    icon: BookOpen,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
  },
  {
    id: 'app-perfil',
    path: '/app/perfil',
    label: 'Mi perfil',
    mobileLabel: 'Perfil',
    icon: UserCircle,
    surface: 'app',
    roles: ['HEAD', 'ENGINEER'],
  },
];

export interface NavSection {
  id: string;
  title: string;
  items: NavItem[];
}

export function getNavItemsForRole(role: Role): NavItem[] {
  const ordered = NAV_ITEMS.filter((item) => item.roles.includes(role)).map((item) => {
    if (item.id === 'app-proyectos' && role === 'ENGINEER') {
      return { ...item, label: 'Mis proyectos', mobileLabel: 'Proyectos' };
    }
    return item;
  });

  // Orden exacto pedido para Soporte
  if (role === 'SUPPORT') {
    const order = [
      'adm-inicio',
      'sup-tickets',
      'sup-respuestas',
      'sup-guias',
      'sup-salud',
      'sup-metricas',
      'adm-configuracion',
      'adm-perfil',
    ];
    return order
      .map((id) => ordered.find((item) => item.id === id))
      .filter((item): item is NavItem => Boolean(item));
  }

  return ordered;
}

const ROLE_SECTION_DEFS: Record<Role, { id: string; title: string; itemIds: string[] }[]> = {
  SUPER_ADMIN: [
    { id: 'sec-principal', title: 'Principal', itemIds: ['adm-inicio'] },
    {
      id: 'sec-accesos',
      title: 'Accesos y control',
      itemIds: ['adm-usuarios', 'adm-auditoria', 'adm-seguridad'],
    },
    {
      id: 'sec-sistema',
      title: 'Sistema',
      itemIds: ['adm-configuracion', 'adm-integraciones', 'adm-versiones'],
    },
    { id: 'sec-cuenta', title: 'Cuenta', itemIds: ['adm-perfil'] },
  ],
  SUPPORT: [
    { id: 'sec-principal', title: 'Principal', itemIds: ['adm-inicio'] },
    {
      id: 'sec-mesa',
      title: 'Mesa de ayuda',
      itemIds: ['sup-tickets', 'sup-respuestas', 'sup-guias'],
    },
    {
      id: 'sec-monitoreo',
      title: 'Monitoreo',
      itemIds: ['sup-salud', 'sup-metricas'],
    },
    {
      id: 'sec-cuenta',
      title: 'Sistema y cuenta',
      itemIds: ['adm-configuracion', 'adm-perfil'],
    },
  ],
  HEAD: [
    { id: 'sec-principal', title: 'Principal', itemIds: ['app-inicio'] },
    {
      id: 'sec-gestion',
      title: 'Proyectos y revisión',
      itemIds: [
        'app-proyectos',
        'app-revision',
        'app-seguimiento',
        'app-reportes',
        'app-categorias',
      ],
    },
    {
      id: 'sec-soporte',
      title: 'Consulta y soporte',
      itemIds: ['app-buscar', 'app-avisos', 'app-reportar', 'app-guias'],
    },
    { id: 'sec-cuenta', title: 'Cuenta', itemIds: ['app-perfil'] },
  ],
  ENGINEER: [
    {
      id: 'sec-principal',
      title: 'Principal',
      itemIds: ['app-inicio', 'app-proyectos'],
    },
    {
      id: 'sec-soporte',
      title: 'Consulta y soporte',
      itemIds: ['app-buscar', 'app-avisos', 'app-reportar', 'app-guias'],
    },
    { id: 'sec-cuenta', title: 'Cuenta', itemIds: ['app-perfil'] },
  ],
};

export function getNavSectionsForRole(role: Role): NavSection[] {
  const items = getNavItemsForRole(role);
  const byId = new Map(items.map((item) => [item.id, item]));
  const defs = ROLE_SECTION_DEFS[role];

  return defs
    .map((sec) => ({
      id: sec.id,
      title: sec.title,
      items: sec.itemIds
        .map((id) => byId.get(id))
        .filter((item): item is NavItem => Boolean(item)),
    }))
    .filter((sec) => sec.items.length > 0);
}

export function getPrimaryMobileNavItems(role: Role): NavItem[] {
  const items = getNavItemsForRole(role);
  if (role === 'ENGINEER') {
    // Barra inferior de 4 ítems + «Más»
    const ids = ['app-inicio', 'app-proyectos', 'app-buscar', 'app-avisos'];
    return ids
      .map((id) => items.find((i) => i.id === id))
      .filter((i): i is NavItem => Boolean(i));
  }
  return items.filter((item) => item.primaryMobile).slice(0, 4);
}

export function getOverflowMobileNavItems(role: Role): NavItem[] {
  const primaryIds = new Set(getPrimaryMobileNavItems(role).map((i) => i.id));
  return getNavItemsForRole(role).filter((item) => !primaryIds.has(item.id));
}

export function getDefaultPathForRole(role: Role): string {
  return ROLE_SURFACE[role] === 'admin' ? '/admin/inicio' : '/app/inicio';
}

export function canRoleAccessPath(role: Role, pathname: string): boolean {
  const match = NAV_ITEMS.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  if (!match) return false;
  return match.surface === ROLE_SURFACE[role] && match.roles.includes(role);
}
