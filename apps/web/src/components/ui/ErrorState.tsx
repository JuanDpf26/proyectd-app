import { useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  supportCode: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
}

export function ErrorState({
  title = 'No se pudo completar la operación',
  message,
  supportCode,
  onRetry,
  retryLabel = 'Reintentar',
  compact = false,
  className = '',
}: ErrorStateProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(supportCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Sin acceso al portapapeles en este entorno; el código sigue visible para lectura manual.
    }
  };

  if (compact) {
    return (
      <div
        role="alert"
        className={[
          'rounded-md border border-err-line bg-err-surface px-3.5 py-3 text-sm text-err',
          className,
        ].join(' ')}
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-err">{message}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
              <span>Código de soporte:</span>
              <code className="font-mono tabular-nums font-medium text-ink">{supportCode}</code>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copiar código de soporte"
                className="inline-flex min-h-[28px] items-center gap-1 rounded px-1.5 text-xs text-ink-secondary hover:bg-surface hover:text-ink cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-ok" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={[
        'flex flex-col items-center justify-center text-center px-6 py-12',
        className,
      ].join(' ')}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-err-line bg-err-surface text-err">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">{message}</p>

      <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-line bg-subtle px-3 py-1.5 text-xs text-ink-secondary">
        <span>Código de soporte:</span>
        <code className="font-mono tabular-nums font-medium text-ink">{supportCode}</code>
        <button
          type="button"
          onClick={handleCopyCode}
          aria-label="Copiar código de soporte"
          className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded hover:bg-surface text-ink-secondary hover:text-ink cursor-pointer"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-ok" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {onRetry && (
        <div className="mt-5">
          <Button variant="secondary" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{retryLabel}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
