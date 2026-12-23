import { Link } from 'react-router-dom';
import { LucideIcon, UserCircle } from 'lucide-react';
import { ROLE_LABELS, Role } from '../../types';

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface SidebarBrandProps {
  homeTo: string;
  subtitle: string;
}

/**
 * Cabecera superior compacta (60 px) de la barra lateral azul (#004C93):
 * alineada con el encabezado blanco superior.
 */
export function SidebarBrand({ homeTo, subtitle }: SidebarBrandProps) {
  return (
    <div className="h-[60px] px-4 flex items-center border-b border-white/15 shrink-0">
      <Link
        to={homeTo}
        className="group flex items-center gap-3 min-w-0 w-full rounded-lg py-1 -mx-1 px-1 hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        aria-label={`ProyecTD — Ir al inicio (${subtitle})`}
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-accent font-display text-xs font-extrabold tracking-tight shadow-xs group-hover:bg-accent-tint transition-colors"
        >
          PT
        </span>
        <span className="min-w-0 flex flex-col leading-tight">
          <span className="font-display text-[15px] font-bold tracking-tight text-white truncate">
            ProyecTD
          </span>
          <span className="text-[11px] font-medium text-accent-sky truncate mt-0.5">
            {subtitle}
          </span>
        </span>
      </Link>
    </div>
  );
}

export interface HeaderBrandProps {
  homeTo: string;
  surfaceLabel: string;
  pageTitle?: string;
  PageIcon?: LucideIcon;
  pageTitleAsHeading?: boolean;
}

/**
 * Bloque izquierdo del encabezado blanco superior en todas las pantallas:
 * muestra siempre el logo institucional y, según ancho, la marca o sección activa.
 */
export function HeaderBrand({
  homeTo,
  surfaceLabel,
  pageTitle,
  PageIcon,
  pageTitleAsHeading = false,
}: HeaderBrandProps) {
  const TitleTag = pageTitleAsHeading ? 'h1' : 'span';

  return (
    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
      <Link
        to={homeTo}
        className="group inline-flex items-center gap-2.5 rounded-lg py-1 pr-1 -ml-1 hover:bg-subtle/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent shrink-0"
        aria-label={`ProyecTD — Ir al inicio de ${surfaceLabel}`}
      >
        <img
          src="/assets/aistudio/logo_88feb6da.jpg"
          alt="Clínica del Country y Clínica La Colina"
          className="h-6 sm:h-7 w-auto max-w-[126px] sm:max-w-[162px] object-contain"
        />
        <span className="hidden sm:flex lg:hidden border-l border-line pl-2.5 flex-col leading-none">
          <span className="font-display text-[15px] font-bold tracking-tight text-accent whitespace-nowrap">
            ProyecTD
          </span>
          <span className="text-[10px] font-medium text-ink-secondary tracking-wide mt-0.5 whitespace-nowrap">
            {surfaceLabel}
          </span>
        </span>
      </Link>

      {/* Indicador de sección activa junto al logo en escritorio */}
      {pageTitle && (
        <div className="hidden lg:flex items-center gap-2.5 min-w-0 border-l border-line pl-3">
          <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-subtle/70 px-2.5 py-1 min-w-0">
            {PageIcon && <PageIcon className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />}
            <TitleTag className="text-xs xl:text-sm font-semibold text-ink truncate whitespace-nowrap">
              {pageTitle}
            </TitleTag>
          </div>
          <span className="hidden xl:inline text-xs font-medium text-ink-muted whitespace-nowrap">
            {surfaceLabel}
          </span>
        </div>
      )}
    </div>
  );
}

export interface HeaderUserLinkProps {
  profileTo: string;
  fullName: string;
  role: Role;
}

/**
 * Identidad de usuario en el extremo derecho del encabezado blanco con acceso directo a Mi perfil.
 */
export function HeaderUserLink({ profileTo, fullName, role }: HeaderUserLinkProps) {
  const initials = getInitials(fullName);

  return (
    <Link
      to={profileTo}
      aria-label={`Mi perfil: ${fullName} (${ROLE_LABELS[role]})`}
      className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] rounded-lg px-1.5 sm:px-2 py-1 hover:bg-subtle transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent shrink-0"
    >
      <span
        aria-hidden="true"
        className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-tint border border-accent-line text-accent font-display text-xs font-bold tracking-tight shrink-0"
        title={initials}
      >
        <UserCircle className="h-4.5 w-4.5" />
      </span>
      <span className="hidden md:flex flex-col items-start leading-tight text-left">
        <span className="text-xs font-semibold text-ink whitespace-nowrap">{fullName}</span>
        <span className="text-[11px] text-ink-secondary whitespace-nowrap">
          {ROLE_LABELS[role]}
        </span>
      </span>
    </Link>
  );
}
