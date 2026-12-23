import { useId } from 'react';

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}: ToggleSwitchProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const descId = description ? `${controlId}-desc` : undefined;

  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div className="min-w-0">
        <label
          htmlFor={controlId}
          className={`block text-sm font-medium ${disabled ? 'text-ink-muted' : 'text-ink cursor-pointer'}`}
        >
          {label}
        </label>
        {description && (
          <p id={descId} className="mt-0.5 text-xs text-ink-secondary leading-relaxed">
            {description}
          </p>
        )}
      </div>

      <button
        id={controlId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={descId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer mt-0.5',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-accent border-accent' : 'bg-subtle border-line-strong',
        ].join(' ')}
      >
        <span className="sr-only">{checked ? 'Sí' : 'No'}</span>
        <span
          aria-hidden="true"
          className={[
            'inline-block h-4 w-4 rounded-full bg-surface shadow-sm transition-transform duration-150 ease-out',
            checked ? 'translate-x-6' : 'translate-x-1',
          ].join(' ')}
        />
      </button>
    </div>
  );
}
