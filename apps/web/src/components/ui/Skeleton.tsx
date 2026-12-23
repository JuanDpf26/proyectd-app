export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = 'h-4 w-full' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={['rounded bg-subtle animate-pulse', className].join(' ')}
    />
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div aria-busy="true" aria-label="Cargando registros" className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex items-center gap-4 px-4 py-3 min-h-[44px]"
        >
          {Array.from({ length: columns }).map((__, colIndex) => (
            <Skeleton
              key={colIndex}
              className={
                colIndex === 0
                  ? 'h-3.5 w-32 sm:w-48'
                  : colIndex === columns - 1
                    ? 'h-3.5 w-16 ml-auto'
                    : 'h-3.5 w-24 hidden sm:block'
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}
