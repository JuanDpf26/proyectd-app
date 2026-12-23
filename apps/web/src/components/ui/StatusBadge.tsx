import { CheckCircle2, CircleDashed, MinusCircle, ShieldAlert } from 'lucide-react';

const map = {
  activo: { icon: CheckCircle2, cls: 'text-ok bg-ok/10', text: 'Activo' },
  invitado: { icon: CircleDashed, cls: 'text-warn bg-warn/10', text: 'Invitado' },
  inactivo: { icon: MinusCircle, cls: 'text-ink-soft bg-line', text: 'Inactivo' },
  ok: { icon: CheckCircle2, cls: 'text-ok bg-ok/10', text: 'Correcto' },
  denegado: { icon: ShieldAlert, cls: 'text-bad bg-bad/10', text: 'Denegado' },
} as const;

/** El estado siempre lleva icono y texto, nunca solo color. */
export function StatusBadge({ kind }: { kind: keyof typeof map }) {
  const { icon: Icon, cls, text } = map[kind];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>
      <Icon size={14} aria-hidden /> {text}
    </span>
  );
}
