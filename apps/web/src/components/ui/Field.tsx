import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | undefined;
  hint?: string;
}

export function Field({ label, error, hint, className = '', ...rest }: Props) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className={`min-h-11 w-full rounded-lg border bg-white px-3 text-sm ${error ? 'border-bad' : 'border-line'} ${className}`}
        {...rest}
      />
      {hint && !error && <p id={`${id}-h`} className="text-xs text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-e`} role="alert" className="text-xs text-bad">{error}</p>}
    </div>
  );
}

export function SelectField({ label, error, children, ...rest }: { label: string; error?: string | undefined; children: ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <select id={id} aria-invalid={!!error} className="min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm" {...rest}>{children}</select>
      {error && <p role="alert" className="text-xs text-bad">{error}</p>}
    </div>
  );
}
