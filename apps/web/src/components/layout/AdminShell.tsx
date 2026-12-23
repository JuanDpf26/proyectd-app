import { ReactNode, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { getNavItemsForRole, getNavSectionsForRole } from '../../config/navigation';
import { ROLE_LABELS } from '../../types';
import { DemoModeMenu } from './DemoModeMenu';
import { HeaderBrand, HeaderUserLink, SidebarBrand } from './HeaderParts';
import { ConfirmDialog } from '../ui';

/**
 * BackOffice (/admin): barra lateral azul institucional (#004C93) fija de 248 px desde arriba,
 * encabezado blanco de 60 px con filo vino de 3 px (#63103C) y contenido máx. 1200 px.
 * Super Admin y Soporte nunca ven proyectos ni documentos.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenuButtonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const focusTimer = window.setTimeout(() => {
      closeMenuButtonRef.current?.focus();
    }, 10);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  if (!session) return null;

  const navItems = getNavItemsForRole(session.user.role);
  const navSections = getNavSectionsForRole(session.user.role);
  const activeItem = navItems.find(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
  );
  const pageTitle = activeItem?.label ?? 'Administración';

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
      {/* Menú lateral azul institucional fijo de 244 px (escritorio), ajustado al alto disponible */}
      <aside
        aria-label="Menú de administración"
        className="hidden lg:flex lg:flex-col lg:w-[244px] lg:shrink-0 lg:min-h-0 bg-accent text-white shadow-[2px_0_12px_rgba(0,56,111,0.12)]"
      >
        <SidebarBrand
          homeTo="/admin/inicio"
          subtitle={`BackOffice · ${ROLE_LABELS[session.user.role]}`}
        />

        <nav className="flex-1 min-h-0 px-2.5 py-3 overflow-y-auto sidebar-scroll space-y-3">
          {navSections.map((section, idx) => (
            <div
              key={section.id}
              role="group"
              aria-labelledby={`adm-nav-${section.id}`}
              className={idx > 0 ? 'border-t border-white/15 pt-2.5' : undefined}
            >
              <p
                id={`adm-nav-${section.id}`}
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
          <div className="flex items-center gap-2 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={mobileMenuOpen}
              aria-haspopup="dialog"
              className="lg:hidden inline-flex min-h-[44px] min-w-[44px] -ml-1.5 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <HeaderBrand
              homeTo="/admin/inicio"
              surfaceLabel="BackOffice"
              pageTitle={pageTitle}
              PageIcon={activeItem?.icon}
              pageTitleAsHeading
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <DemoModeMenu />
            <span className="hidden sm:block h-6 w-px bg-line shrink-0" aria-hidden="true" />
            <HeaderUserLink
              profileTo="/admin/perfil"
              fullName={session.user.fullName}
              role={session.user.role}
            />
          </div>
        </header>

        {/* Contenido principal máx. 1200 px */}
        <main className="flex-1 min-h-0 lg:overflow-y-auto app-scroll px-3.5 sm:px-4 lg:px-8 py-5 sm:py-6">
          <div className="mx-auto w-full max-w-[1200px] min-w-0">{children}</div>
        </main>
      </div>

      {/* Cajón móvil azul institucional para BackOffice en pantallas estrechas */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-ink/40 animate-backdrop-enter"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeMobileMenu();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            className="w-[272px] max-w-[85vw] h-full max-h-dvh bg-accent text-white flex flex-col animate-surface-enter shadow-xl"
          >
            <div className="shrink-0 px-3.5 py-3 border-b border-white/15 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 rounded-lg bg-white px-2.5 py-1.5 shadow-xs">
                  <img
                    src="/assets/aistudio/logo_88feb6da.jpg"
                    alt="Clínica del Country y Clínica La Colina"
                    className="h-6 w-full object-contain"
                  />
                </div>
                <button
                  ref={closeMenuButtonRef}
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Cerrar menú"
                  className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-white/90 hover:bg-white/15 hover:text-white cursor-pointer focus-visible:outline-white shrink-0"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="px-0.5 flex items-baseline justify-between gap-2 leading-tight">
                <span className="font-display text-sm font-bold text-white">ProyecTD</span>
                <span className="text-[11px] text-accent-sky truncate">
                  {ROLE_LABELS[session.user.role]}
                </span>
              </div>
            </div>
            <nav className="flex-1 min-h-0 px-3 py-3 overflow-y-auto sidebar-scroll space-y-3.5">
              {navSections.map((section, idx) => (
                <div
                  key={section.id}
                  role="group"
                  aria-labelledby={`adm-mob-${section.id}`}
                  className={idx > 0 ? 'border-t border-white/15 pt-3' : undefined}
                >
                  <p
                    id={`adm-mob-${section.id}`}
                    className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-accent-sky"
                  >
                    {section.title}
                  </p>
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.id}
                          to={item.path}
                          onClick={() => setMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            [
                              'flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm',
                              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                              isActive
                                ? 'bg-surface text-accent font-semibold shadow-sm'
                                : 'text-white/90 hover:bg-white/12 hover:text-white',
                            ].join(' ')
                          }
                        >
                          <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
            <div className="shrink-0 border-t border-white/15 p-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setConfirmSignOut(true);
                }}
                className="w-full flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-white/90 hover:bg-white/12 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSignOut}
        title="¿Cerrar sesión de administración?"
        description="Se eliminará tu token de sesión en memoria y volverás a la pantalla de acceso."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        loading={signingOut}
        auditNotice="El cierre de sesión quedará registrado en la auditoría de solo lectura."
        onConfirm={handleConfirmSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
