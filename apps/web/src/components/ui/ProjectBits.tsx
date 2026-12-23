import { CheckCircle2, CircleSlash, Clock3, FileX2, MinusCircle, PauseCircle, PlayCircle, XCircle } from 'lucide-react';
import { PROJECT_STATUS_LABEL, type Progress, type ProjectStatus, type RequirementStatus } from '../../lib/projects';

const REQ = {
  falta: { icon: MinusCircle, cls: 'text-ink-soft bg-line', text: 'Falta' },
  pendiente: { icon: Clock3, cls: 'text-warn bg-warn/10', text: 'Pendiente' },
  rechazado: { icon: XCircle, cls: 'text-bad bg-bad/10', text: 'Rechazado' },
  aprobado: { icon: CheckCircle2, cls: 'text-ok bg-ok/10', text: 'Aprobado' },
  no_aplica: { icon: CircleSlash, cls: 'text-brand bg-tint', text: 'No aplica' },
} as const;

export function RequirementBadge({ status }: { status: RequirementStatus }) {
  const { icon: Icon, cls, text } = REQ[status];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}><Icon size={14} aria-hidden /> {text}</span>;
}

const PST = { activo: PlayCircle, en_pausa: PauseCircle, cerrado: FileX2 } as const;
const PST_CLS = { activo: 'text-ok bg-ok/10', en_pausa: 'text-warn bg-warn/10', cerrado: 'text-ink-soft bg-line' } as const;

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const Icon = PST[status];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${PST_CLS[status]}`}><Icon size={14} aria-hidden /> {PROJECT_STATUS_LABEL[status]}</span>;
}

/** Barra con el porcentaje escrito: el avance nunca se comunica solo con la barra. */
export function ProgressBar({ progress, label }: { progress: Progress; label?: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-ink-soft">
        <span>{label ?? 'Avance'}</span>
        <span><b className="text-ink">{progress.percent} %</b> · {progress.approved} de {progress.applicable} obligatorios</span>
      </div>
      <div role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Avance'} className="h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress.percent}%`, transitionTimingFunction: 'var(--ease-out-strong)' }} />
      </div>
    </div>
  );
}
