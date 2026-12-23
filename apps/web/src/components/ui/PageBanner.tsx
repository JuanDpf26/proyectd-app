import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export interface PageBannerProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: ReactNode;
  backLink?: {
    to: string;
    label: string;
  };
  actions?: ReactNode;
  meta?: ReactNode;
  compact?: boolean;
  headingTag?: 'h1' | 'h2';
  className?: string;
}

/**
 * Encabezado institucional unificado (azules y blanco de la empresa).
 * Aporta identidad visual consistente en todas las pantallas de BackOffice y PWA.
 */
export function PageBanner({
  title,
  subtitle,
  eyebrow,
  icon,
  backLink,
  actions,
  meta,
  compact = false,
  headingTag = 'h1',
  className = '',
}: PageBannerProps) {
  const Heading = headingTag;

  return (
    <header
      className={[
        'rounded-2xl bg-accent text-white shadow-[var(--shadow-card)] overflow-hidden border-b-[3px] border-b-accent-cyan',
        className,
      ].join(' ')}
    >
      <div
        className={[
          'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4',
          compact ? 'px-4 py-3.5 sm:px-5 sm:py-4' : 'px-5 py-4 sm:px-6 sm:py-5',
        ].join(' ')}
      >
        <div className="min-w-0 space-y-1.5">
          {backLink && (
            <Link
              to={backLink.to}
              className="inline-flex min-h-[36px] sm:min-h-[28px] items-center gap-1.5 text-xs font-medium text-accent-sky hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{backLink.label}</span>
            </Link>
          )}

          <div className="flex items-start gap-3 min-w-0">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-white mt-0.5">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-sky">
                  {eyebrow}
                </p>
              )}
              <Heading
                className={[
                  'font-bold tracking-tight text-white break-words',
                  compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl',
                ].join(' ')}
              >
                {title}
              </Heading>
              {subtitle && (
                <p className="mt-0.5 text-xs sm:text-sm text-white/85 leading-relaxed max-w-2xl">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {meta && <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-white/85">{meta}</div>}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
