import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  LockOpen,
  LogOut,
  MailCheck,
  MailX,
  Plus,
  Search,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  AccessResetOption,
  closeUserActiveSessions,
  countActiveSuperAdmins,
  createAdminUser,
  fetchAdminUsers,
  isInvitationExpired,
  resendUserInvitation,
  resetUserAccess,
  revokeUserInvitation,
  setUserStatus,
  unlockUserAccount,
  updateAdminUser,
} from '../../api/admin';
import { useSession } from '../../context/SessionContext';
import { ApiError, ROLE_LABELS, Role, UserAccount, UserStatus } from '../../types';
import { formatDate, normalizeText } from '../../utils/format';
import {
  ActionMenu,
  ActionMenuItem,
  Button,
  ConfirmDialog,
  DataTable,
  PageBanner,
  StatusBadge,
  TableColumn,
} from '../../components/ui';
import { UserFormDrawer, UserFormValues } from './UserFormDrawer';

type StatusDialogState = {
  user: UserAccount;
  nextStatus: 'activo' | 'inactivo';
  blockedReason?: string;
};

type SimpleActionDialog = {
  kind: 'resend' | 'revoke' | 'close_sessions' | 'unlock';
  user: UserAccount;
};

export function AdminUsersPage() {
  const { session, simulationMode, setSimulationMode } = useSession();
  const [searchParams] = useSearchParams();

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; supportCode: string } | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'todos'>(() => {
    const param = searchParams.get('rol');
    if (param === 'SUPER_ADMIN' || param === 'SUPPORT' || param === 'HEAD' || param === 'ENGINEER') {
      return param;
    }
    return 'todos';
  });
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'todos'>(() => {
    const param = searchParams.get('estado');
    if (param === 'activo' || param === 'invitado' || param === 'inactivo') {
      return param;
    }
    return 'todos';
  });

  const [feedback, setFeedback] = useState<string | null>(null);

  // Panel lateral crear/editar
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [drawerSubmitting, setDrawerSubmitting] = useState(false);
  const [drawerError, setDrawerError] = useState<{ message: string; supportCode: string } | null>(null);

  // Diálogo restablecer acceso
  const [resetTarget, setResetTarget] = useState<UserAccount | null>(null);
  const [resetOption, setResetOption] = useState<AccessResetOption>('password_link');
  const [actionBusy, setActionBusy] = useState(false);

  // Diálogo activar / desactivar
  const [statusDialog, setStatusDialog] = useState<StatusDialogState | null>(null);

  // Otros diálogos de confirmación
  const [simpleDialog, setSimpleDialog] = useState<SimpleActionDialog | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminUsers();
      setUsers(list);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, supportCode: err.supportCode });
      } else {
        setError({
          message: 'No fue posible cargar el listado de usuarios.',
          supportCode: 'SUP-USR-001',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers, simulationMode]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const activeSuperAdminCount = useMemo(
    () => users.filter((u) => u.role === 'SUPER_ADMIN' && u.status === 'activo').length,
    [users],
  );

  const filteredUsers = useMemo(() => {
    const query = normalizeText(search);
    return users.filter((u) => {
      if (roleFilter !== 'todos' && u.role !== roleFilter) return false;
      if (statusFilter !== 'todos' && u.status !== statusFilter) return false;
      if (query) {
        const haystack = normalizeText(`${u.fullName} ${u.email}`);
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const openCreateDrawer = () => {
    setEditingUser(null);
    setDrawerError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (user: UserAccount) => {
    setEditingUser(user);
    setDrawerError(null);
    setDrawerOpen(true);
  };

  const handleDrawerSubmit = async (values: UserFormValues) => {
    setDrawerSubmitting(true);
    setDrawerError(null);
    try {
      if (editingUser) {
        await updateAdminUser({
          id: editingUser.id,
          fullName: values.fullName,
          phone: values.phone,
          role: values.role,
        });
        showToast(`Se actualizaron los datos de ${values.fullName}.`);
      } else {
        await createAdminUser(values);
        showToast(`Se creó la cuenta de ${values.fullName} como Invitado y se envió la invitación.`);
      }
      setDrawerOpen(false);
      await loadUsers();
    } catch (err) {
      if (err instanceof ApiError) {
        setDrawerError({ message: err.message, supportCode: err.supportCode });
      } else {
        setDrawerError({
          message: 'No fue posible guardar los cambios.',
          supportCode: 'SUP-USR-002',
        });
      }
    } finally {
      setDrawerSubmitting(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetTarget) return;
    setActionBusy(true);
    try {
      await resetUserAccess(resetTarget.id, resetOption);
      showToast(
        resetOption === 'password_link'
          ? `Se envió el enlace para cambiar contraseña a ${resetTarget.fullName}.`
          : `Se reinició la verificación en dos pasos para ${resetTarget.fullName}.`,
      );
      setResetTarget(null);
      await loadUsers();
    } finally {
      setActionBusy(false);
    }
  };

  const openStatusChange = (user: UserAccount, nextStatus: 'activo' | 'inactivo') => {
    if (
      nextStatus === 'inactivo' &&
      user.role === 'SUPER_ADMIN' &&
      user.status === 'activo' &&
      countActiveSuperAdmins() <= 1
    ) {
      setStatusDialog({
        user,
        nextStatus,
        blockedReason:
          'No se puede desactivar al último Super Admin activo. Asigna otro Super Admin activo antes de desactivar esta cuenta.',
      });
      return;
    }
    setStatusDialog({ user, nextStatus });
  };

  const handleConfirmStatus = async () => {
    if (!statusDialog) return;
    if (statusDialog.blockedReason) {
      setStatusDialog(null);
      return;
    }
    setActionBusy(true);
    try {
      await setUserStatus(statusDialog.user.id, statusDialog.nextStatus);
      showToast(
        statusDialog.nextStatus === 'activo'
          ? `${statusDialog.user.fullName} fue reactivado.`
          : `${statusDialog.user.fullName} fue desactivado conservando sus registros.`,
      );
      setStatusDialog(null);
      await loadUsers();
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmSimple = async () => {
    if (!simpleDialog) return;
    setActionBusy(true);
    try {
      const { kind, user } = simpleDialog;
      if (kind === 'resend') {
        await resendUserInvitation(user.id);
        showToast(`Invitación reenviada a ${user.fullName}.`);
      } else if (kind === 'revoke') {
        await revokeUserInvitation(user.id);
        showToast(`Invitación de ${user.fullName} revocada.`);
      } else if (kind === 'close_sessions') {
        await closeUserActiveSessions(user.id);
        showToast(`Se cerraron las sesiones activas de ${user.fullName}.`);
      } else if (kind === 'unlock') {
        await unlockUserAccount(user.id);
        showToast(`La cuenta de ${user.fullName} fue desbloqueada.`);
      }
      setSimpleDialog(null);
      await loadUsers();
    } finally {
      setActionBusy(false);
    }
  };

  const buildMenuItems = (user: UserAccount): ActionMenuItem[] => {
    const isSelf = user.id === session?.user.id;
    const items: ActionMenuItem[] = [];

    if (user.status === 'activo') {
      items.push({
        id: 'reset',
        label: 'Restablecer acceso',
        icon: <KeyRound className="h-4 w-4 text-ink-secondary" />,
        onSelect: () => {
          setResetOption('password_link');
          setResetTarget(user);
        },
      });
    }

    if (user.status === 'invitado') {
      items.push({
        id: 'resend',
        label: 'Reenviar invitación',
        icon: <MailCheck className="h-4 w-4 text-ink-secondary" />,
        onSelect: () => setSimpleDialog({ kind: 'resend', user }),
      });
      items.push({
        id: 'revoke',
        label: 'Revocar invitación',
        icon: <MailX className="h-4 w-4" />,
        danger: true,
        onSelect: () => setSimpleDialog({ kind: 'revoke', user }),
      });
    }

    if (!isSelf && user.status === 'activo' && (user.activeSessionsCount ?? 0) > 0) {
      items.push({
        id: 'sessions',
        label: 'Cerrar sesiones activas',
        icon: <LogOut className="h-4 w-4 text-ink-secondary" />,
        onSelect: () => setSimpleDialog({ kind: 'close_sessions', user }),
      });
    }

    if (user.status === 'activo' && user.locked) {
      items.push({
        id: 'unlock',
        label: 'Desbloquear',
        icon: <LockOpen className="h-4 w-4 text-ink-secondary" />,
        onSelect: () => setSimpleDialog({ kind: 'unlock', user }),
      });
    }

    if (!isSelf && user.status === 'activo') {
      items.push({
        id: 'deactivate',
        label: 'Desactivar',
        icon: <UserMinus className="h-4 w-4" />,
        danger: true,
        onSelect: () => openStatusChange(user, 'inactivo'),
      });
    }

    if (user.status === 'inactivo') {
      items.push({
        id: 'activate',
        label: 'Activar',
        icon: <UserCheck className="h-4 w-4 text-ok" />,
        onSelect: () => openStatusChange(user, 'activo'),
      });
    }

    return items;
  };

  const columns: TableColumn<UserAccount>[] = [
    {
      key: 'fullName',
      header: 'Nombre',
      render: (user) => {
        const isSelf = user.id === session?.user.id;
        return (
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-ink">{user.fullName}</span>
              {isSelf && (
                <span className="text-[11px] font-medium text-accent">· Tu cuenta</span>
              )}
            </div>
            {isInvitationExpired(user) && (
              <p className="text-xs text-orange mt-0.5">
                Invitación vencida el {formatDate(user.invitationExpiresAt)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'email',
      header: 'Correo',
      render: (user) => <span className="text-ink-secondary font-mono text-xs">{user.email}</span>,
    },
    {
      key: 'role',
      header: 'Rol',
      render: (user) => <span className="text-ink whitespace-nowrap">{ROLE_LABELS[user.role]}</span>,
    },
    {
      key: 'status',
      header: 'Estado',
      render: (user) => (
        <div className="flex flex-col gap-0.5">
          <StatusBadge status={user.status} />
          {user.locked && (
            <span className="text-[11px] font-medium text-err">Bloqueado</span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (user) => {
        const menuItems = buildMenuItems(user);
        return (
          <div className="inline-flex items-center justify-end gap-1">
            <Button variant="ghost" size="sm" onClick={() => openEditDrawer(user)}>
              Editar
            </Button>
            {menuItems.length > 0 && (
              <ActionMenu label={`Más acciones para ${user.fullName}`} items={menuItems} />
            )}
          </div>
        );
      },
    },
  ];

  const hasFilters = search.trim() !== '' || roleFilter !== 'todos' || statusFilter !== 'todos';

  const simpleDialogCopy = simpleDialog
    ? {
        resend: {
          title: `¿Reenviar invitación a ${simpleDialog.user.fullName}?`,
          description:
            'Se enviará un nuevo enlace de activación vigente por 7 días al correo registrado.',
          confirmLabel: 'Reenviar invitación',
          variant: 'primary' as const,
        },
        revoke: {
          title: `¿Revocar invitación de ${simpleDialog.user.fullName}?`,
          description: `${simpleDialog.user.fullName} ya no podrá ingresar. Sus registros se conservan: los usuarios no se eliminan.`,
          confirmLabel: 'Revocar invitación',
          variant: 'danger' as const,
        },
        close_sessions: {
          title: `¿Cerrar sesiones activas de ${simpleDialog.user.fullName}?`,
          description:
            'La persona deberá volver a iniciar sesión con contraseña y código de verificación.',
          confirmLabel: 'Cerrar sesiones',
          variant: 'primary' as const,
        },
        unlock: {
          title: `¿Desbloquear la cuenta de ${simpleDialog.user.fullName}?`,
          description:
            'Se habilitará nuevamente el inicio de sesión para esta cuenta activa.',
          confirmLabel: 'Desbloquear cuenta',
          variant: 'primary' as const,
        },
      }[simpleDialog.kind]
    : null;

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Encabezado y CTA único */}
      <PageBanner
        headingTag="h2"
        eyebrow="Administración"
        title="Usuarios"
        subtitle="Los usuarios no se eliminan, se desactivan conservando su historial."
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        actions={
          <Button
            variant="secondary"
            onClick={openCreateDrawer}
            className="bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo usuario</span>
          </Button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-ok-line bg-ok-surface px-3.5 py-2.5 text-sm text-ok animate-surface-enter"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Búsqueda y filtros */}
      <div className="rounded-xl border border-line border-t-[3px] border-t-accent bg-surface shadow-[var(--shadow-card)] p-4 flex flex-col md:flex-row md:items-end gap-3">
        <div className="flex-1 min-w-0">
          <label htmlFor="users-search" className="block text-xs font-medium text-ink mb-1.5">
            Buscar por nombre o correo
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="users-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Sin distinguir tildes…"
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
            />
          </div>
        </div>

        <div className="w-full md:w-[190px]">
          <label htmlFor="users-role-filter" className="block text-xs font-medium text-ink mb-1.5">
            Rol
          </label>
          <select
            id="users-role-filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as Role | 'todos')}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            <option value="todos">Todos los roles</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="SUPPORT">Soporte</option>
            <option value="HEAD">Jefa</option>
            <option value="ENGINEER">Ingeniero</option>
          </select>
        </div>

        <div className="w-full md:w-[170px]">
          <label htmlFor="users-status-filter" className="block text-xs font-medium text-ink mb-1.5">
            Estado
          </label>
          <select
            id="users-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as UserStatus | 'todos')}
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
          >
            <option value="todos">Todos</option>
            <option value="activo">Activo</option>
            <option value="invitado">Invitado</option>
            <option value="inactivo">Inactivo</option>
          </select>
        </div>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setRoleFilter('todos');
              setStatusFilter('todos');
            }}
          >
            Limpiar
          </Button>
        )}
      </div>

      {/* Tabla con 4 estados */}
      <DataTable
        caption="Listado de usuarios de ProyecTD"
        rows={filteredUsers}
        columns={columns}
        getRowKey={(u) => u.id}
        loading={loading}
        error={error}
        onRetry={() => {
          if (simulationMode === 'error' || simulationMode === 'loading') {
            setSimulationMode('normal');
          } else {
            void loadUsers();
          }
        }}
        emptyTitle={hasFilters ? 'Sin coincidencias con los filtros' : 'No hay usuarios registrados'}
        emptyDescription={
          hasFilters
            ? 'Prueba otra búsqueda o limpia los filtros para ver todas las cuentas.'
            : 'Pulsa «Nuevo usuario» para invitar a la primera persona.'
        }
        emptyActionLabel={
          hasFilters
            ? 'Limpiar filtros'
            : simulationMode === 'empty'
              ? 'Volver a datos de prueba'
              : 'Nuevo usuario'
        }
        onEmptyAction={() => {
          if (hasFilters) {
            setSearch('');
            setRoleFilter('todos');
            setStatusFilter('todos');
          } else if (simulationMode === 'empty') {
            setSimulationMode('normal');
          } else {
            openCreateDrawer();
          }
        }}
        renderMobileRow={(user) => {
          const isSelf = user.id === session?.user.id;
          const menuItems = buildMenuItems(user);
          return (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {user.fullName}{' '}
                    {isSelf && <span className="text-xs font-medium text-accent">· Tu cuenta</span>}
                  </p>
                  <p className="text-xs font-mono text-ink-secondary truncate">{user.email}</p>
                </div>
                <StatusBadge status={user.status} />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-ink-secondary">{ROLE_LABELS[user.role]}</span>
                <div className="inline-flex items-center gap-1">
                  <Button variant="secondary" size="sm" onClick={() => openEditDrawer(user)}>
                    Editar
                  </Button>
                  {menuItems.length > 0 && (
                    <ActionMenu label={`Más acciones para ${user.fullName}`} items={menuItems} />
                  )}
                </div>
              </div>
            </div>
          );
        }}
      />

      {/* Panel lateral Crear / Editar */}
      <UserFormDrawer
        open={drawerOpen}
        editingUser={editingUser}
        currentUserId={session?.user.id ?? ''}
        isLastActiveSuperAdmin={
          Boolean(editingUser) &&
          editingUser?.role === 'SUPER_ADMIN' &&
          editingUser?.status === 'activo' &&
          activeSuperAdminCount <= 1
        }
        submitting={drawerSubmitting}
        submitError={drawerError}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleDrawerSubmit}
      />

      {/* Diálogo Restablecer acceso (dos opciones) */}
      <ConfirmDialog
        open={Boolean(resetTarget)}
        title={`Restablecer acceso de ${resetTarget?.fullName ?? ''}`}
        description="Elige el método que deseas aplicar para esta cuenta."
        confirmLabel="Confirmar restablecimiento"
        cancelLabel="Cancelar"
        loading={actionBusy}
        auditNotice="Esta acción quedará registrada en la auditoría de solo lectura."
        onConfirm={handleConfirmReset}
        onCancel={() => setResetTarget(null)}
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">Opción para restablecer acceso</legend>
          <label className="flex items-start gap-2.5 rounded-lg border border-line p-3 cursor-pointer hover:bg-subtle/60">
            <input
              type="radio"
              name="reset-option"
              value="password_link"
              checked={resetOption === 'password_link'}
              onChange={() => setResetOption('password_link')}
              className="mt-1 accent-accent"
            />
            <span className="text-sm text-ink">
              <span className="font-medium block">Enviar enlace para cambiar contraseña</span>
              <span className="text-xs text-ink-secondary">
                Envía un enlace temporal de un solo uso al correo institucional.
              </span>
            </span>
          </label>
          <label className="flex items-start gap-2.5 rounded-lg border border-line p-3 cursor-pointer hover:bg-subtle/60">
            <input
              type="radio"
              name="reset-option"
              value="reset_mfa"
              checked={resetOption === 'reset_mfa'}
              onChange={() => setResetOption('reset_mfa')}
              className="mt-1 accent-accent"
            />
            <span className="text-sm text-ink">
              <span className="font-medium block">Reiniciar verificación en dos pasos</span>
              <span className="text-xs text-ink-secondary">
                Permite vincular nuevamente el segundo factor en el próximo acceso.
              </span>
            </span>
          </label>
        </fieldset>
      </ConfirmDialog>

      {/* Diálogo Activar / Desactivar (incluye bloqueo si es último Super Admin) */}
      <ConfirmDialog
        open={Boolean(statusDialog)}
        title={
          statusDialog?.blockedReason
            ? 'Acción no permitida'
            : statusDialog?.nextStatus === 'inactivo'
              ? `¿Desactivar a ${statusDialog.user.fullName}?`
              : `¿Activar a ${statusDialog?.user.fullName ?? ''}?`
        }
        description={
          statusDialog?.blockedReason
            ? statusDialog.blockedReason
            : statusDialog?.nextStatus === 'inactivo'
              ? `${statusDialog.user.fullName} ya no podrá ingresar. Sus registros se conservan: los usuarios no se eliminan.`
              : `${statusDialog?.user.fullName ?? ''} recuperará acceso al sistema con su rol asignado.`
        }
        confirmLabel={
          statusDialog?.blockedReason
            ? 'Entendido'
            : statusDialog?.nextStatus === 'inactivo'
              ? 'Desactivar cuenta'
              : 'Activar cuenta'
        }
        cancelLabel={statusDialog?.blockedReason ? 'Cerrar' : 'Cancelar'}
        variant={statusDialog?.blockedReason ? 'primary' : statusDialog?.nextStatus === 'inactivo' ? 'danger' : 'primary'}
        loading={actionBusy}
        auditNotice={
          statusDialog?.blockedReason
            ? undefined
            : 'Esta acción quedará registrada en la auditoría de solo lectura.'
        }
        onConfirm={handleConfirmStatus}
        onCancel={() => setStatusDialog(null)}
      />

      {/* Otros diálogos de confirmación (Reenviar, Revocar, Sesiones, Desbloquear) */}
      <ConfirmDialog
        open={Boolean(simpleDialog && simpleDialogCopy)}
        title={simpleDialogCopy?.title ?? ''}
        description={simpleDialogCopy?.description ?? ''}
        confirmLabel={simpleDialogCopy?.confirmLabel ?? 'Confirmar'}
        cancelLabel="Cancelar"
        variant={simpleDialogCopy?.variant ?? 'primary'}
        loading={actionBusy}
        auditNotice="Esta acción quedará registrada en la auditoría de solo lectura."
        onConfirm={handleConfirmSimple}
        onCancel={() => setSimpleDialog(null)}
      />
    </div>
  );
}
