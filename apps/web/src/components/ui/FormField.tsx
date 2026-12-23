import { forwardRef, InputHTMLAttributes, ReactNode, useId } from 'react';
import { AlertCircle } from 'lucide-react';

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className = '',
}: FormFieldProps) {
  const hintId = `${htmlFor}-hint`;
  const errorId = `${htmlFor}-error`;

  return (
    <div className={['flex flex-col gap-1.5', className].join(' ')}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-ink">
        {label}
        {required && (
          <span className="ml-1 text-err" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="inline-flex items-start gap-1.5 text-xs text-err">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { hasError = false, className = '', id, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <input
      ref={ref}
      id={inputId}
      aria-invalid={hasError || undefined}
      className={[
        'w-full min-h-[44px] sm:min-h-[38px] rounded-lg border bg-surface px-3 text-sm text-ink',
        'placeholder:text-ink-muted/80 transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent',
        'disabled:bg-subtle disabled:text-ink-muted disabled:cursor-not-allowed',
        hasError ? 'border-err focus-visible:outline-err' : 'border-line-strong hover:border-accent-mid',
        className,
      ].join(' ')}
      {...rest}
    />
  );
});
