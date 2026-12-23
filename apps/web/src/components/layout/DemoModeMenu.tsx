import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../../context/SessionContext';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, Role, SimulationMode } from '../../types';
import { canRoleAccessPath, getDefaultPathForRole } from '../../config/navigation';

const ROLES: Role[] = ['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER'];

const SIMULATION_OPTIONS: { value: SimulationMode; label: string }[] = [
  { value: 'normal', label: 'Normal (con datos)' },
  { value: 'loading', label: 'Cargando (esqueletos)' },
  { value: 'empty', label: 'Vacío' },
  { value: 'error', label: 'Error con soporte' },
];

/**
 * El cambio de rol para demostración vive EXCLUSIVAMENTE en este menú del encabezado,
 * nunca en el menú lateral.
 */
export function DemoModeMenu() {
  const { session, simulationMode, roleSwitching, switchRole, setSimulationMode } = useSession();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!session) return null;

  const handleRoleChange = async (role: Role) => {
    if (role === session.user.role) {
      setOpen(false);
      return;
    }
    await switchRole(role);
    setOpen(false);
    if (!canRoleAccessPath(role, location.pathname)) {
      navigate(getDefaultPathForRole(role), { replace: true });
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={[
          'inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg border border-accent-line bg-subtle/80',
          'text-xs font-semibold text-accent hover:bg-accent-tint whitespace-nowrap shrink-0 cursor-pointer',
          'transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        ].join(' ')}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Modo demostración</span>
        <span className="sm:hidden">Modo demo</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-accent/80 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Modo demostración"
          className="absolute right-0 top-full mt-2 z-50 w-[304px] max-w-[calc(100vw-24px)] rounded-xl border border-line bg-surface shadow-[var(--shadow-popover)] overflow-hidden pb-2 origin-top-right animate-menu-enter"
        >
          <div className="bg-accent text-white border-b-[2px] border-b-accent-cyan px-3.5 py-2.5">
            <p className="text-xs font-semibold text-white">Cambiar rol de demostración</p>
            <p className="text-[11px] text-accent-sky mt-0.5">
              Aísla rutas y menús entre BackOffice (/admin) y PWA (/app).
            </p>
          </div>

          <div className="mt-1">
            {ROLES.map((role) => {
              const active = session.user.role === role;
              return (
                <button
                  key={role}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  disabled={roleSwitching}
                  onClick={() => handleRoleChange(role)}
                  className={[
                    'w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 flex items-start justify-between gap-2 text-left cursor-pointer',
                    'transition-colors duration-100 hover:bg-subtle disabled:opacity-60',
                    active ? 'bg-accent-tint/70' : '',
                  ].join(' ')}
                >
                  <div className="min-w-0">
                    <span className={`block text-xs font-semibold ${active ? 'text-accent' : 'text-ink'}`}>
                      {ROLE_LABELS[role]}
                    </span>
                    <span className="block text-[11px] text-ink-secondary leading-snug mt-0.5">
                      {ROLE_DESCRIPTIONS[role]}
                    </span>
                  </div>
                  {active && <Check className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="my-2 border-t border-line" />

          <div className="px-3.5 pb-1">
            <p className="text-xs font-semibold text-ink">Estado simulado de pantalla</p>
          </div>

          <div>
            {SIMULATION_OPTIONS.map((option) => {
              const active = simulationMode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setSimulationMode(option.value);
                    setOpen(false);
                  }}
                  className={[
                    'w-full min-h-[44px] sm:min-h-[34px] px-3.5 flex items-center justify-between gap-2 text-left text-xs cursor-pointer',
                    'transition-colors duration-100 hover:bg-subtle',
                    active ? 'font-semibold text-accent' : 'text-ink-secondary',
                  ].join(' ')}
                >
                  <span>{option.label}</span>
                  {active && <Check className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
