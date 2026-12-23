import { Check, Clock, PauseCircle, User } from 'lucide-react';
import { formatDateTime } from '../../utils/format';

export interface StepProgressItem {
  code: string;
  name: string;
  approved: number;
  applicable: number;
  percentage: number;
  allNotApplicable?: boolean;
  hasPendingOrRejected?: boolean;
  lastActionLabel?: string;
  lastActionBy?: string;
  lastActionAt?: string;
}

export interface StepActivitySummary {
  label: string;
  by: string;
  at: string;
}

export interface ProjectStepProgressProps {
  steps: StepProgressItem[];
  label: string;
  /** variante compacta para tarjetas de proyecto (nodos conectados + última actividad) o detallada (checklist por fase con qué se hizo, quién y fecha) */
  variant?: 'card' | 'detailed';
  paused?: boolean;
  lastActivity?: StepActivitySummary;
  className?: string;
}

type StepVisualState = 'done' | 'active' | 'paused' | 'pending' | 'na';

function resolveStepState(step: StepProgressItem, paused: boolean): StepVisualState {
  if (step.allNotApplicable) return 'na';
  if (step.applicable > 0 && step.approved >= step.applicable) return 'done';
  if (step.approved > 0 || step.hasPendingOrRejected) return paused ? 'paused' : 'active';
  return 'pending';
}

function stepStatusText(step: StepProgressItem, state: StepVisualState): string {
  if (state === 'na') return 'No aplica';
  if (state === 'done') return 'Completado';
  if (state === 'paused') return `En pausa (${step.approved}/${step.applicable})`;
  if (state === 'active') return `En curso (${step.approved}/${step.applicable})`;
  return 'Pendiente';
}

/**
 * Stepper de fases y checklist de avance inspirado en step progress bars:
 * círculos numerados / checkmarks conectados por líneas horizontales,
 * con trazabilidad de qué se hizo, quién lo realizó y fecha/hora.
 */
export function ProjectStepProgress({
  steps,
  label,
  variant = 'card',
  paused = false,
  lastActivity,
  className = '',
}: ProjectStepProgressProps) {
  if (steps.length === 0) return null;

  if (variant === 'card') {
    return (
      <div className={`space-y-2.5 ${className}`} aria-label={label}>
        {/* Fila compacta de pasos numerados y checkmarks conectados */}
        <ol className="flex items-center w-full" role="list">
          {steps.map((step, index) => {
            const state = resolveStepState(step, paused);
            const isLast = index === steps.length - 1;
            const displayNum = Number.parseInt(step.code, 10) || index + 1;
            const titleText = `${step.code} ${step.name}: ${stepStatusText(step, state)}${
              step.lastActionLabel ? ` — ${step.lastActionLabel}` : ''
            }`;

            const circleClass =
              state === 'done'
                ? 'bg-ok text-white border-ok'
                : state === 'na'
                  ? 'bg-subtle text-ink-secondary border-line-strong'
                  : state === 'paused'
                    ? 'bg-surface text-warn border-[2.5px] border-warn'
                    : state === 'active'
                      ? 'bg-surface text-accent border-[2.5px] border-accent'
                      : 'bg-surface text-ink-muted border border-line-strong';

            const lineClass =
              state === 'done'
                ? 'bg-ok'
                : state === 'paused'
                  ? 'bg-warn'
                  : state === 'active'
                    ? 'bg-accent'
                    : 'bg-line';

            return (
              <li
                key={step.code}
                title={titleText}
                className={`flex items-center ${isLast ? 'shrink-0' : 'flex-1 min-w-0'}`}
              >
                <span
                  aria-label={titleText}
                  className={`h-6 w-6 shrink-0 rounded-full border inline-flex items-center justify-center text-[11px] font-semibold tabular-nums transition-colors ${circleClass}`}
                >
                  {state === 'done' ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    displayNum
                  )}
                </span>
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`h-[2.5px] flex-1 mx-0.5 rounded-full ${lineClass}`}
                  />
                )}
              </li>
            );
          })}
        </ol>

        {/* Resumen de última acción: qué se hizo, quién y fecha */}
        {lastActivity && (
          <div className="rounded-lg bg-subtle/80 border border-line px-2.5 py-2 space-y-0.5">
            <p className="text-[11px] font-medium text-ink truncate">
              Último: {lastActivity.label}
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{lastActivity.by}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{formatDateTime(lastActivity.at)}</span>
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Variante detallada: checklist horizontal con desplazamiento suave en móvil
  return (
    <div className={`w-full overflow-x-auto pb-2 -mx-1 px-1 ${className}`}>
      <ol
        aria-label={label}
        role="list"
        className="flex items-stretch gap-0 min-w-max snap-x snap-mandatory"
      >
        {steps.map((step, index) => {
          const state = resolveStepState(step, paused);
          const isLast = index === steps.length - 1;
          const displayNum = Number.parseInt(step.code, 10) || index + 1;

          const circleClass =
            state === 'done'
              ? 'bg-ok text-white border-ok'
              : state === 'na'
                ? 'bg-subtle text-ink-secondary border-line-strong'
                : state === 'paused'
                  ? 'bg-surface text-warn border-[3px] border-warn'
                  : state === 'active'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface text-ink-muted border-2 border-line-strong';

          const lineClass =
            state === 'done'
              ? 'bg-ok'
              : state === 'paused'
                ? 'bg-warn'
                : state === 'active'
                  ? 'bg-accent'
                  : 'bg-line';

          const statusClass =
            state === 'done'
              ? 'text-ok'
              : state === 'paused'
                ? 'text-warn'
                : state === 'active'
                  ? 'text-accent'
                  : 'text-ink-muted';

          return (
            <li
              key={step.code}
              className="w-[178px] shrink-0 snap-start pr-3 flex flex-col"
            >
              {/* Nodo + línea conectora */}
              <div className="flex items-center">
                <span
                  aria-hidden="true"
                  className={`h-8 w-8 shrink-0 rounded-full border inline-flex items-center justify-center text-xs font-semibold tabular-nums shadow-sm ${circleClass}`}
                >
                  {state === 'done' ? (
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  ) : state === 'paused' ? (
                    <PauseCircle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    displayNum
                  )}
                </span>
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`h-[3px] flex-1 ml-2 rounded-full ${lineClass}`}
                  />
                )}
              </div>

              {/* Etiqueta de fase + estado + trazabilidad (qué, quién y fecha) */}
              <div className="mt-2.5 flex-1 flex flex-col pr-1">
                <span className={`text-[11px] font-semibold uppercase tracking-wide ${statusClass}`}>
                  Paso {displayNum}
                </span>
                <p className="mt-0.5 text-sm font-semibold text-ink leading-snug">
                  {step.name}
                </p>
                <p className={`mt-0.5 text-xs font-medium tabular-nums ${statusClass}`}>
                  {stepStatusText(step, state)}
                </p>

                <div className="mt-2 pt-2 border-t border-line space-y-1 text-[11px] text-ink-secondary leading-snug">
                  {step.lastActionLabel ? (
                    <>
                      <p className="font-medium text-ink line-clamp-2">{step.lastActionLabel}</p>
                      {step.lastActionBy && (
                        <p className="inline-flex items-center gap-1 text-ink-secondary">
                          <User className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
                          <span className="truncate">{step.lastActionBy}</span>
                        </p>
                      )}
                      {step.lastActionAt && (
                        <p className="flex items-center gap-1 text-ink-muted tabular-nums">
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{formatDateTime(step.lastActionAt)}</span>
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-ink-muted">Sin entregas registradas aún.</p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
