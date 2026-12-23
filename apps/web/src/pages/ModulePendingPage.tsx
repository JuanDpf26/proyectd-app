import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { generateSupportCode } from '../api/store';
import { ROLE_LABELS } from '../types';
import { EmptyState, ErrorState, PageBanner, TableSkeleton } from '../components/ui';

interface ModulePendingPageProps {
  title: string;
  description: string;
}

export function ModulePendingPage({ title, description }: ModulePendingPageProps) {
  const { session, simulationMode, setSimulationMode } = useSession();
  const [errorCode, setErrorCode] = useState(() => generateSupportCode());

  useEffect(() => {
    if (simulationMode === 'error') {
      setErrorCode(generateSupportCode());
    }
  }, [simulationMode]);

  if (!session) return null;

  return (
    <div className="space-y-4 animate-surface-enter">
      <PageBanner
        headingTag="h2"
        eyebrow={`${session.user.fullName} · ${ROLE_LABELS[session.user.role]}`}
        title={title}
        compact
      />

      <div className="rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
        {simulationMode === 'loading' ? (
          <TableSkeleton rows={5} columns={4} />
        ) : simulationMode === 'error' ? (
          <ErrorState
            message="No fue posible cargar la información de esta sección. Reintenta o vuelve al modo normal desde el menú superior."
            supportCode={errorCode}
            onRetry={() => setSimulationMode('normal')}
            retryLabel="Volver a normal"
          />
        ) : (
          <EmptyState
            title={`Pantalla «${title}» pendiente`}
            description={description}
          />
        )}
      </div>
    </div>
  );
}

export function ForbiddenPage() {
  const supportCode = generateSupportCode();
  return (
    <div className="rounded-xl border border-line border-t-[4px] border-t-accent bg-surface shadow-[var(--shadow-card)] overflow-hidden animate-surface-enter">
      <ErrorState
        title="Acceso no permitido"
        message="Tu rol actual no tiene permiso para consultar esta sección. Las áreas de administración (/admin) y proyectos (/app) están aisladas."
        supportCode={supportCode}
      />
      <div className="border-t border-line bg-subtle/60 px-4 py-3 flex items-center justify-center gap-2 text-xs text-ink-muted">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Regla de mínimo privilegio aplicada.</span>
      </div>
    </div>
  );
}
