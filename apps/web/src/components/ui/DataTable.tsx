import { ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { TableSkeleton } from './Skeleton';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  className?: string;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  caption: string;
  rows: T[];
  columns: TableColumn<T>[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  error?: { message: string; supportCode: string } | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  renderMobileRow?: (row: T) => ReactNode;
}

export function DataTable<T>({
  caption,
  rows,
  columns,
  getRowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Sin registros disponibles',
  emptyDescription = 'Cuando existan registros para mostrar, aparecerán aquí.',
  emptyActionLabel,
  onEmptyAction,
  renderMobileRow,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        <TableSkeleton rows={5} columns={columns.length} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        <ErrorState
          message={error.message}
          supportCode={error.supportCode}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
      {/* Vista móvil (tarjetas de lista con objetivo táctil >= 44px) */}
      {renderMobileRow && (
        <ul className="divide-y divide-line md:hidden" aria-label={caption}>
          {rows.map((row) => (
            <li key={getRowKey(row)} className="px-4 py-3">
              {renderMobileRow(row)}
            </li>
          ))}
        </ul>
      )}

      {/* Vista escritorio compacta */}
      <div className={renderMobileRow ? 'hidden md:block overflow-x-auto app-scroll' : 'overflow-x-auto app-scroll'}>
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="bg-accent text-white">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={[
                    'px-4 py-3 text-xs font-semibold text-white whitespace-nowrap',
                    col.align === 'right' ? 'text-right' : 'text-left',
                    col.className ?? '',
                  ].join(' ')}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="min-h-[42px] hover:bg-subtle/50 transition-colors duration-100"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={[
                      'px-4 py-2.5 text-sm text-ink align-middle',
                      col.align === 'right' ? 'text-right tabular-nums' : 'text-left',
                      col.className ?? '',
                    ].join(' ')}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
