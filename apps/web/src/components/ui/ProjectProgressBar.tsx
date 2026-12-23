export type ProjectProgressTone = 'accent' | 'warn' | 'ok';
export type ProjectProgressVariant = 'marker' | 'detailed' | 'compact';

export interface ProjectProgressBarProps {
  /** Valor de avance entre 0 y 100 */
  value: number;
  /** Etiqueta accesible para lectores de pantalla */
  label: string;
  /** Tono institucional del avance */
  tone?: ProjectProgressTone;
  /** Variante visual: marker (tarjetas), detailed (resumen principal con hitos) o compact (categorías) */
  variant?: ProjectProgressVariant;
  /** Muestra textura diagonal sutil sobre el relleno */
  striped?: boolean;
  /** Muestra el globo flotante con el porcentaje (aplica en marker y detailed) */
  showCallout?: boolean;
  className?: string;
}

const TONE_STYLES: Record<
  ProjectProgressTone,
  { fill: string; ring: string; badge: string; pointer: string }
> = {
  accent: {
    fill: 'progress-brand-blue',
    ring: 'border-accent',
    badge: 'bg-accent text-white',
    pointer: 'border-t-accent',
  },
  warn: {
    fill: 'bg-warn',
    ring: 'border-warn',
    badge: 'bg-warn text-white',
    pointer: 'border-t-warn',
  },
  ok: {
    fill: 'bg-ok',
    ring: 'border-ok',
    badge: 'bg-ok text-white',
    pointer: 'border-t-ok',
  },
};

const MILESTONES = [0, 25, 50, 75, 100];

/**
 * Barra de avance de proyectos inspirada en el patrón de progreso con
 * indicador circular, globo de porcentaje, hitos y textura diagonal sutil,
 * adaptada estrictamente a la paleta institucional ProyecTD.
 */
export function ProjectProgressBar({
  value,
  label,
  tone = 'accent',
  variant = 'marker',
  striped = true,
  showCallout = true,
  className = '',
}: ProjectProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const resolvedTone: ProjectProgressTone = clamped === 100 && tone === 'accent' ? 'ok' : tone;
  const styles = TONE_STYLES[resolvedTone];

  if (variant === 'compact') {
    return (
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className={`h-2 w-full rounded-full bg-subtle overflow-hidden ${className}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${styles.fill} ${
            striped ? 'progress-striped' : ''
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    );
  }

  const isDetailed = variant === 'detailed';
  const trackHeight = isDetailed ? 'h-3' : 'h-2.5';
  const ringSize = isDetailed ? 'h-[18px] w-[18px] border-[3px]' : 'h-4 w-4 border-[3px]';

  return (
    <div className={`w-full ${className}`}>
      <div className={`relative ${showCallout ? 'pt-7' : 'pt-1'}`}>
        {/* Globo flotante con el porcentaje actual */}
        {showCallout && (
          <div
            aria-hidden="true"
            className={`absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-[left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]`}
            style={{ left: `clamp(22px, ${clamped}%, calc(100% - 22px))` }}
          >
            <span
              className={`inline-flex items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums shadow-sm ${styles.badge}`}
            >
              {clamped}%
            </span>
            <span
              className={`h-0 w-0 border-x-[4px] border-x-transparent border-t-[4px] ${styles.pointer}`}
            />
          </div>
        )}

        {/* Pista + relleno diagonal + anillo indicador en el extremo */}
        <div className="relative flex items-center">
          <div
            role="progressbar"
            aria-valuenow={clamped}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={label}
            className={`${trackHeight} w-full rounded-full bg-subtle border border-line/80 overflow-hidden`}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${styles.fill} ${
                striped ? 'progress-striped' : ''
              }`}
              style={{ width: `${clamped}%` }}
            />
          </div>

          {/* Nodo circular sobre la punta del progreso */}
          <span
            aria-hidden="true"
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-surface shadow-sm pointer-events-none transition-[left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${ringSize} ${styles.ring}`}
            style={{ left: `clamp(9px, ${clamped}%, calc(100% - 9px))` }}
          />
        </div>

        {/* Hitos porcentuales en la variante detallada */}
        {isDetailed && (
          <div
            aria-hidden="true"
            className="mt-2 flex items-center justify-between text-[11px] tabular-nums"
          >
            {MILESTONES.map((step) => {
              const reached = clamped >= step;
              return (
                <span
                  key={step}
                  className={reached ? 'font-medium text-ink-secondary' : 'text-ink-muted'}
                >
                  {step}%
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
