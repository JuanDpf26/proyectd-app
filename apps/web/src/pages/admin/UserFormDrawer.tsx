import { useEffect, useId, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, X } from 'lucide-react';
import { ROLE_LABELS, Role, UserAccount } from '../../types';
import { Button, ErrorState, FormField, TextInput } from '../../components/ui';

const userSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Escribe el nombre completo (mínimo 3 caracteres).')
    .max(80, 'El nombre no puede superar 80 caracteres.'),
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa el correo electrónico.')
    .email('Escribe un correo electrónico válido.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Ingresa un número telefónico válido.')
    .max(24, 'El teléfono es demasiado largo.')
    .regex(/^[+0-9()\s-]+$/, 'Usa solo dígitos, espacios o + ( ) -.'),
  role: z.enum(['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER']),
});

export type UserFormValues = z.infer<typeof userSchema>;

export interface UserFormDrawerProps {
  open: boolean;
  editingUser: UserAccount | null;
  currentUserId: string;
  isLastActiveSuperAdmin: boolean;
  submitting: boolean;
  submitError: { message: string; supportCode: string } | null;
  onClose: () => void;
  onSubmit: (values: UserFormValues) => Promise<void>;
}

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

const ROLE_OPTIONS: Role[] = ['SUPER_ADMIN', 'SUPPORT', 'HEAD', 'ENGINEER'];

export function UserFormDrawer({
  open,
  editingUser,
  currentUserId,
  isLastActiveSuperAdmin,
  submitting,
  submitError,
  onClose,
  onSubmit,
}: UserFormDrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isEditing = Boolean(editingUser);
  const isSelf = editingUser?.id === currentUserId;
  const roleLocked = isSelf || isLastActiveSuperAdmin;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      role: 'ENGINEER',
    },
    mode: 'onSubmit',
  });

  useEffect(() => {
    if (!open) return;

    form.reset({
      fullName: editingUser?.fullName ?? '',
      email: editingUser?.email ?? '',
      phone: editingUser?.phone ?? '',
      role: editingUser?.role ?? 'ENGINEER',
    });

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      const firstInput = panelRef.current?.querySelector<HTMLElement>('input:not([disabled])');
      firstInput?.focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, editingUser, submitting, onClose, form]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/40 animate-backdrop-enter"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[440px] h-full bg-surface border-l border-line shadow-[var(--shadow-popover)] flex flex-col animate-surface-enter"
      >
        <div className="bg-accent text-white border-b-[3px] border-b-accent-cyan px-5 py-4 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-white">
              {isEditing ? 'Editar usuario' : 'Nuevo usuario'}
            </h2>
            <p className="mt-0.5 text-xs text-white/85">
              {isEditing
                ? 'Actualiza los datos de contacto y el rol asignado.'
                : 'Al crear la cuenta quedará como Invitado y se enviará la invitación.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar panel"
            className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-white/85 hover:bg-white/15 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex-1 overflow-y-auto px-5 py-5 space-y-4"
        >
          {submitError && (
            <ErrorState
              compact
              message={submitError.message}
              supportCode={submitError.supportCode}
            />
          )}

          <FormField
            label="Nombre completo"
            htmlFor="user-full-name"
            required
            error={form.formState.errors.fullName?.message}
          >
            <TextInput
              id="user-full-name"
              placeholder="Ej. Ana Torres"
              hasError={Boolean(form.formState.errors.fullName)}
              aria-describedby={form.formState.errors.fullName ? 'user-full-name-error' : undefined}
              {...form.register('fullName')}
            />
          </FormField>

          <FormField
            label="Correo electrónico"
            htmlFor="user-email"
            required
            hint={isEditing ? 'El correo no se modifica una vez creada la cuenta.' : 'Usa un correo ficticio @ejemplo.test.'}
            error={form.formState.errors.email?.message}
          >
            <TextInput
              id="user-email"
              type="email"
              readOnly={isEditing}
              disabled={isEditing}
              placeholder="nombre@ejemplo.test"
              hasError={Boolean(form.formState.errors.email)}
              aria-describedby={
                form.formState.errors.email ? 'user-email-error' : 'user-email-hint'
              }
              {...form.register('email')}
            />
          </FormField>

          <FormField
            label="Teléfono"
            htmlFor="user-phone"
            required
            error={form.formState.errors.phone?.message}
          >
            <TextInput
              id="user-phone"
              type="tel"
              placeholder="+52 55 4100 0000"
              hasError={Boolean(form.formState.errors.phone)}
              aria-describedby={form.formState.errors.phone ? 'user-phone-error' : undefined}
              {...form.register('phone')}
            />
          </FormField>

          <FormField
            label="Rol"
            htmlFor="user-role"
            required
            hint={
              isSelf
                ? 'No puedes cambiar tu propio rol.'
                : isLastActiveSuperAdmin
                  ? 'No se puede quitar el rol al último Super Admin activo.'
                  : undefined
            }
            error={form.formState.errors.role?.message}
          >
            <select
              id="user-role"
              disabled={roleLocked}
              aria-describedby={
                form.formState.errors.role
                  ? 'user-role-error'
                  : roleLocked
                    ? 'user-role-hint'
                    : undefined
              }
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent disabled:bg-subtle disabled:text-ink-muted disabled:cursor-not-allowed"
              {...form.register('role')}
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </FormField>

          <div className="flex items-start gap-2 rounded-lg bg-subtle px-3 py-2.5 text-xs text-ink-secondary">
            <ShieldCheck className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <span>Queda en auditoría.</span>
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-line">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" loading={submitting}>
              {isEditing ? 'Guardar cambios' : 'Crear e invitar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
