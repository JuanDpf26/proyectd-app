import {
  AlertCircle,
  AlertTriangle,
  Archive,
  CheckCircle2,
  CircleDashed,
  Clock,
  Flag,
  MailCheck,
  MinusCircle,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export type SemanticTone = 'ok' | 'warn' | 'orange' | 'err' | 'info' | 'neutral';

export type StatusKind =
  // Usuario
  | 'invitado'
  | 'activo'
  | 'inactivo'
  // Proyecto
  | 'en_pausa'
  | 'cerrado'
  // Documento / Requisito
  | 'falta'
  | 'pendiente'
  | 'correccion_pedida'
  | 'aprobado'
  | 'rechazado'
  | 'no_aplica'
  // Ticket
  | 'abierto'
  | 'en_curso'
  | 'resuelto'
  // Prioridad
  | 'baja'
  | 'media'
  | 'alta'
  // Auditoría
  | 'permitido'
  | 'denegado';

interface StatusMeta {
  label: string;
  tone: SemanticTone;
  icon: typeof CheckCircle2;
}

const STATUS_MAP: Record<StatusKind, StatusMeta> = {
  invitado: { label: 'Invitado', tone: 'info', icon: MailCheck },
  activo: { label: 'Activo', tone: 'ok', icon: CheckCircle2 },
  inactivo: { label: 'Inactivo', tone: 'neutral', icon: MinusCircle },

  en_pausa: { label: 'En pausa', tone: 'warn', icon: PauseCircle },
  cerrado: { label: 'Cerrado', tone: 'neutral', icon: Archive },

  falta: { label: 'Falta', tone: 'orange', icon: CircleDashed },
  pendiente: { label: 'Pendiente', tone: 'warn', icon: Clock },
  correccion_pedida: { label: 'Corrección pedida', tone: 'orange', icon: AlertTriangle },
  aprobado: { label: 'Aprobado', tone: 'ok', icon: CheckCircle2 },
  rechazado: { label: 'Rechazado', tone: 'err', icon: XCircle },
  no_aplica: { label: 'No aplica', tone: 'neutral', icon: MinusCircle },

  abierto: { label: 'Abierto', tone: 'info', icon: AlertCircle },
  en_curso: { label: 'En curso', tone: 'warn', icon: Clock },
  resuelto: { label: 'Resuelto', tone: 'ok', icon: CheckCircle2 },

  baja: { label: 'Baja', tone: 'neutral', icon: Flag },
  media: { label: 'Media', tone: 'warn', icon: Flag },
  alta: { label: 'Alta', tone: 'err', icon: Flag },

  permitido: { label: 'Permitido', tone: 'ok', icon: ShieldCheck },
  denegado: { label: 'Denegado', tone: 'err', icon: ShieldAlert },
};

const TONE_CLASSES: Record<SemanticTone, string> = {
  ok: 'text-ok',
  warn: 'text-warn',
  orange: 'text-orange',
  err: 'text-err',
  info: 'text-info',
  neutral: 'text-ink-muted',
};

export interface StatusBadgeProps {
  status: StatusKind;
  labelOverride?: string;
  className?: string;
}

/**
 * Estado siempre expresado con icono + texto (nunca solo por color).
 * Sin cápsulas ni bordes decorativos.
 */
export function StatusBadge({ status, labelOverride, className = '' }: StatusBadgeProps) {
  const meta = STATUS_MAP[status];
  const Icon = meta.icon;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[meta.tone],
        className,
      ].join(' ')}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{labelOverride ?? meta.label}</span>
    </span>
  );
}
