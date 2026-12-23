import type { ButtonHTMLAttributes } from 'react';

const styles = {
  primary: 'bg-brand text-white hover:bg-brand-deep',
  secondary: 'bg-white text-brand border border-line hover:bg-tint',
  danger: 'bg-bad text-white hover:opacity-90',
  ghost: 'text-ink-soft hover:bg-tint',
} as const;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof styles;
  loading?: boolean;
}

export function Button({ variant = 'primary', loading, className = '', children, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading ? 'Procesando…' : children}
    </button>
  );
}
