import { AlertTriangle, Inbox } from 'lucide-react';
import { ApiError } from '../../lib/api';
import { Button } from './Button';

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="space-y-2">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-11 animate-pulse rounded-lg bg-line" />)}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-white p-10 text-center">
      <Inbox aria-hidden className="text-brand-mid" />
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-ink-soft">{hint}</p>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const code = error instanceof ApiError ? error.requestId : undefined;
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-bad/30 bg-white p-8 text-center">
      <AlertTriangle aria-hidden className="text-bad" />
      <p className="font-semibold">No pudimos cargar esta información.</p>
      <p className="text-sm text-ink-soft">{error.message}{code ? ` Código de soporte: ${code.slice(0, 8)}` : ''}</p>
      <Button variant="secondary" onClick={onRetry}>Reintentar</Button>
    </div>
  );
}
