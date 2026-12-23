import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { generateSupportCode } from '../../api/store';
import { getDefaultPathForRole } from '../../config/navigation';
import { AppSurface, ROLE_DESCRIPTIONS, ROLE_LABELS } from '../../types';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageBanner,
  Skeleton,
  StatusBadge,
} from '../../components/ui';

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Primer acceso en curso';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatDateOnly(iso: string | null): string {
  if (!iso) return 'No disponible';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'No disponible';
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
  }).format(date);
}

export function ProfilePage({ surface }: { surface: AppSurface }) {
  const { session, simulationMode, setSimulationMode, signOut } = useSession();
  const navigate = useNavigate();
  const [errorCode, setErrorCode] = useState(() => generateSupportCode());
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (simulationMode === 'error') {
      setErrorCode(generateSupportCode());
    }
  }, [simulationMode]);

  if (!session) return null;

  const { user } = session;
  const homePath = getDefaultPathForRole(user.role);
  const initials = getInitials(user.fullName);

  const handleConfirmSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  return (
    <div className="space-y-5 animate-surface-enter">
      <PageBanner
        headingTag={surface === 'admin' ? 'h2' : 'h1'}
        eyebrow={surface === 'admin' ? 'BackOffice · Cuenta' : 'Transformación Digital · Cuenta'}
        title="Mi perfil"
        subtitle="Información de tu cuenta institucional, alcance del rol asignado y seguridad de la sesión actual."
        icon={<UserCircle className="h-5 w-5" aria-hidden="true" />}
        actions={
          <Link
            to={homePath}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-white/15 border border-white/25 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
          >
            <span>Volver al inicio</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        }
      />

      {simulationMode === 'loading' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 rounded-2xl border border-line bg-surface p-6 space-y-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-xl" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3.5 w-64" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-line">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4 shadow-[var(--shadow-card)]">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ) : simulationMode === 'error' ? (
        <div className="rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
          <ErrorState
            title="No pudimos cargar los datos de tu perfil"
            message="Ocurrió un inconveniente temporal al consultar la información de tu cuenta. Reintenta o vuelve al modo normal desde el menú superior."
            supportCode={errorCode}
            onRetry={() => setSimulationMode('normal')}
            retryLabel="Reintentar"
          />
        </div>
      ) : simulationMode === 'empty' ? (
        <div className="rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
          <EmptyState
            title="Sin datos de perfil para mostrar"
            description="La vista se encuentra en estado vacío simulado. Vuelve al modo normal para consultar tu información institucional."
            actionLabel="Restaurar datos"
            onAction={() => setSimulationMode('normal')}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Identidad institucional y datos de cuenta */}
          <section
            aria-labelledby="profile-identity-heading"
            className="lg:col-span-2 rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden"
          >
            <div className="px-5 py-5 sm:px-6 border-b border-line bg-subtle/45 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  aria-hidden="true"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent text-white font-display text-lg font-bold tracking-tight shadow-xs"
                >
                  {initials}
                </div>
                <div className="min-w-0">
                  <h2
                    id="profile-identity-heading"
                    className="text-base sm:text-lg font-bold text-ink truncate"
                  >
                    {user.fullName}
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-secondary truncate font-mono">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <StatusBadge status={user.status} />
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent-line bg-accent-tint/70 px-2.5 py-1 text-xs font-semibold text-accent">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{ROLE_LABELS[user.role]}</span>
                </span>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 px-5 py-5 sm:px-6">
              <div className="sm:col-span-2 rounded-xl border border-line bg-canvas/70 px-4 py-3.5">
                <dt className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Alcance del rol asignado
                </dt>
                <dd className="mt-1 text-sm text-ink leading-relaxed">
                  {ROLE_DESCRIPTIONS[user.role]}
                </dd>
                {user.roleNote && (
                  <dd className="mt-1.5 text-xs text-ink-secondary">
                    Responsabilidad: <span className="font-medium text-ink">{user.roleNote}</span>
                  </dd>
                )}
              </div>

              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Mail className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>Correo institucional</span>
                </dt>
                <dd className="text-sm font-medium text-ink font-mono break-all">
                  {user.email}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Phone className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>Teléfono de contacto</span>
                </dt>
                <dd className="text-sm font-medium text-ink tabular-nums">
                  {user.phone ?? 'No registrado'}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <CalendarClock className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>Último acceso registrado</span>
                </dt>
                <dd className="text-sm font-medium text-ink tabular-nums">
                  {formatDateTime(user.lastAccessAt)}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <UserCircle className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span>Fecha de alta</span>
                </dt>
                <dd className="text-sm font-medium text-ink tabular-nums">
                  {formatDateOnly(user.createdAt)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Seguridad y sesión activa */}
          <section
            aria-labelledby="profile-security-heading"
            className="rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line bg-subtle/45 flex items-center gap-2.5">
              <KeyRound className="h-4.5 w-4.5 text-accent shrink-0" aria-hidden="true" />
              <h2
                id="profile-security-heading"
                className="text-sm font-bold text-ink"
              >
                Seguridad y sesión activa
              </h2>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-xl border border-line bg-canvas/70 px-3.5 py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-ink">Verificación en dos pasos</p>
                  <p className="text-[11px] text-ink-secondary mt-0.5">
                    Código temporal de 6 dígitos
                  </p>
                </div>
                <StatusBadge
                  status={user.mfaEnabled ? 'activo' : 'pendiente'}
                  labelOverride={user.mfaEnabled ? 'MFA activo' : 'Pendiente'}
                />
              </div>

              <dl className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Inicio de sesión</dt>
                  <dd className="font-medium text-ink tabular-nums text-right">
                    {formatDateTime(session.issuedAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Vigencia estimada</dt>
                  <dd className="font-medium text-ink tabular-nums text-right">
                    {formatDateTime(session.expiresAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Resguardo del token</dt>
                  <dd className="font-medium text-accent text-right">Solo en memoria</dd>
                </div>
              </dl>

              <p className="text-xs text-ink-secondary leading-relaxed border-t border-line pt-3.5">
                Por política de seguridad, tu sesión no se guarda en cookies ni almacenamiento local;
                finaliza automáticamente al cerrar o recargar la pestaña.
              </p>

              <div className="pt-1">
                <Button
                  type="button"
                  variant="danger"
                  className="w-full"
                  onClick={() => setConfirmSignOut(true)}
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cerrar sesión</span>
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmSignOut}
        title="¿Cerrar sesión?"
        description="Se eliminará tu token de sesión en memoria y volverás a la pantalla de acceso."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        loading={signingOut}
        auditNotice="El cierre de sesión quedará registrado en la auditoría de solo lectura."
        onConfirm={handleConfirmSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
