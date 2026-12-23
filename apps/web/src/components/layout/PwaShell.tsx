import { ReactNode, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, MoreHorizontal, X } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import {
  getNavItemsForRole,
  getNavSectionsForRole,
  getOverflowMobileNavItems,
  getPrimaryMobileNavItems,
} from '../../config/navigation';
import { ROLE_LABELS } from '../../types';
import { DemoModeMenu } from './DemoModeMenu';
import { HeaderBrand, HeaderUserLink, SidebarBrand } from './HeaderParts';
import { ConfirmDialog } from '../ui';

/**
 * PWA (/app): barra lateral azul institucional (#004C93) en escritorio,
 * primero celular (360–430 px) con objetivos táctiles >= 44 px, barra inferior de 4 ítems + «Más»,
 * y encabezado blanco con filo vino de 3 px (#63103C).
 */
export function PwaShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useSession();
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const closeMoreButtonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!moreOpen) return;
    const focusTimer = window.setTimeout(() => {
      closeMoreButtonRef.current?.focus();
    }, 10);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const closeMoreSheet = () => {
    setMoreOpen(false);
    moreButtonRef.current?.focus();
  };

  if (!session) return null;

  const allNavItems = getNavItemsForRole(session.user.role);
  const navSections = getNavSectionsForRole(session.user.role);
  const primaryMobileItems = getPrimaryMobileNavItems(session.user.role);
  const overflowMobileItems = getOverflowMobileNavItems(session.user.role);

  const activeItem = allNavItems.find(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
  );
  const isOverflowActive = overflowMobileItems.some(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
  );
  const pageTitle = activeItem?.label ?? 'ProyecTD';

  const handleConfirmSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 bg-canvas text-ink flex">
      {/* Barra lateral azul institucional en escritorio/tablet amplia, ajustada al alto disponible */}
      <aside
        aria-label="Navegación de proyectos"
        className="hidden lg:flex lg:flex-col lg:w-[244px] lg:shrink-0 lg:min-h-0 bg-accent text-white shadow-[2px_0_12px_rgba(0,56,111,0.12)]"
      >
        <SidebarBrand
          homeTo="/app/inicio"
          subtitle={`Transformación Digital · ${ROLE_LABELS[session.user.role]}`}
        />

        <nav className="flex-1 min-h-0 px-2.5 py-3 overflow-y-auto sidebar-scroll space-y-3">
          {navSections.map((section, idx) => (
            <div
              key={section.id}
              role="group"
              aria-labelledby={`pwa-nav-${section.id}`}
              className={idx > 0 ? 'border-t border-white/15 pt-2.5' : undefined}
            >
              <p
                id={`pwa-nav-${section.id}`}
                className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-accent-sky"
              >
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      className={({ isActive }) =>
                        [
                          'flex items-center gap-2.5 min-h-[36px] px-3 rounded-lg text-[13px] xl:text-sm transition-colors duration-150',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                          isActive
                            ? 'bg-surface text-accent font-semibold shadow-sm'
                            : 'text-white/90 hover:bg-white/12 hover:text-white font-normal',
                        ].join(' ')
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/15 p-2.5">
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="w-full flex items-center gap-2.5 min-h-[38px] px-3 rounded-lg text-[13px] xl:text-sm text-white/90 hover:bg-white/12 hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Columna derecha: encabezado blanco con filo vino + contenido */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <header className="sticky top-0 lg:static shrink-0 z-30 h-[56px] lg:h-[60px] bg-surface text-ink border-b border-line shadow-[0_1px_6px_rgba(0,56,111,0.06)] px-3.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2.5 sm:gap-3">
          <HeaderBrand
            homeTo="/app/inicio"
            surfaceLabel="Transformación Digital"
            pageTitle={pageTitle}
            PageIcon={activeItem?.icon}
          />

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <DemoModeMenu />
            <span className="hidden sm:block h-6 w-px bg-line shrink-0" aria-hidden="true" />
            <HeaderUserLink
              profileTo="/app/perfil"
              fullName={session.user.fullName}
              role={session.user.role}
            />
          </div>
        </header>

        {/* Área principal: ancho completo en móvil, máx 1200 px en escritorio */}
        <main className="flex-1 min-h-0 lg:overflow-y-auto app-scroll px-3.5 sm:px-4 lg:px-8 py-4 sm:py-5 pb-[76px] lg:pb-8">
          <div className="mx-auto w-full max-w-[1200px] min-w-0">{children}</div>
        </main>
      </div>

      {/* Barra inferior fija en móvil/tablet: 4 ítems + «Más» (56 px, hitbox >= 44 px) */}
      <nav
        aria-label="Navegación principal móvil"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[56px] bg-surface border-t border-line grid grid-cols-5 items-center px-1"
      >
        {primaryMobileItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150',
                  isActive ? 'text-accent font-semibold' : 'text-ink-muted hover:text-ink',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] leading-tight mt-0.5 truncate max-w-full">
                {item.mobileLabel}
              </span>
            </NavLink>
          );
        })}

        <button
          ref={moreButtonRef}
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={[
            'flex flex-col items-center justify-center min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150 cursor-pointer',
            isOverflowActive || moreOpen ? 'text-accent font-semibold' : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-[11px] leading-tight mt-0.5">Más</span>
        </button>
      </nav>

      {/* Hoja inferior «Más» para las opciones secundarias */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end bg-ink/40 animate-backdrop-enter"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeMoreSheet();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Más opciones"
            className="w-full rounded-t-2xl bg-surface border-t border-line max-h-[80dvh] flex flex-col animate-sheet-enter"
          >
            <div className="shrink-0 px-4 pt-3 pb-2 border-b border-line flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Más opciones</p>
                <p className="text-xs text-ink-muted">
                  {session.user.fullName} · {ROLE_LABELS[session.user.role]}
                </p>
              </div>
              <button
                ref={closeMoreButtonRef}
                type="button"
                onClick={closeMoreSheet}
                aria-label="Cerrar menú"
                className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto app-scroll px-3 py-3 space-y-3">
              {navSections
                .map((sec) => ({
                  ...sec,
                  items: sec.items.filter((i) =>
                    overflowMobileItems.some((over) => over.id === i.id),
                  ),
                }))
                .filter((sec) => sec.items.length > 0)
                .map((sec, idx) => (
                  <div
                    key={sec.id}
                    role="group"
                    aria-labelledby={`pwa-more-${sec.id}`}
                    className={idx > 0 ? 'border-t border-line pt-2.5' : undefined}
                  >
                    <p
                      id={`pwa-more-${sec.id}`}
                      className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-accent"
                    >
                      {sec.title}
                    </p>
                    <div className="space-y-0.5">
                      {sec.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.id}
                            to={item.path}
                            onClick={() => setMoreOpen(false)}
                            className={({ isActive }) =>
                              [
                                'flex items-center gap-3 min-h-[48px] px-3 rounded-lg text-sm',
                                isActive
                                  ? 'bg-accent text-white font-semibold shadow-sm'
                                  : 'text-ink hover:bg-accent-tint/70 hover:text-accent',
                              ].join(' ')
                            }
                          >
                            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </NavLink>
                        );
                      })}
                    </div>
                  </div>
                ))}

              <div className="border-t border-line pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setConfirmSignOut(true);
                  }}
                  className="w-full flex items-center gap-3 min-h-[48px] px-3 rounded-lg text-sm text-err hover:bg-err-surface cursor-pointer"
                >
                  <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSignOut}
        title="¿Cerrar sesión?"
        description="Se eliminará tu token de sesión en memoria y volverás a la pantalla de acceso."
        confirmLabel="Cerrar sesión"
        cancelLabel="Seguir trabajando"
        loading={signingOut}
        auditNotice="El cierre de sesión quedará registrado en la auditoría de solo lectura."
        onConfirm={handleConfirmSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
