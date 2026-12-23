import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, CheckCircle2, LifeBuoy } from 'lucide-react';
import {
  ProblemCategory,
  UserSupportTicket,
  createUserSupportTicket,
} from '../../../api/sharedPwa';
import { generateSupportCode } from '../../../api/store';
import { Button, ErrorState, FormField, PageBanner, TextInput } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError, ROLE_LABELS } from '../../../types';
import { formatDateTime } from '../../../utils/format';

const ticketSchema = z.object({
  title: z.string().trim().min(5, 'Escribe un título de al menos 5 caracteres.').max(100),
  description: z.string().trim().min(10, 'Describe qué ocurrió (mínimo 10 caracteres).').max(600),
  category: z.enum(['Ingreso', 'Documentos', 'Avance', 'Avisos', 'Otro']),
});

type TicketValues = z.infer<typeof ticketSchema>;

export function ReportProblemPage() {
  const { session } = useSession();
  const location = useLocation();
  const [supportCode] = useState(() => generateSupportCode());
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [createdTicket, setCreatedTicket] = useState<UserSupportTicket | null>(null);

  const form = useForm<TicketValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { title: '', description: '', category: 'Documentos' },
  });

  const screenContext = location.pathname;
  const roleLabel = session ? ROLE_LABELS[session.user.role] : 'Usuario';

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    setApiError(null);
    try {
      const created = await createUserSupportTicket({
        title: values.title,
        description: values.description,
        category: values.category as ProblemCategory,
        screenContext,
        supportCode,
      });
      setCreatedTicket(created);
      form.reset({ title: '', description: '', category: 'Documentos' });
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudo enviar el reporte.', 'SUP-REP01', 'ERROR_ENVIO'),
      );
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Soporte"
        title="Reportar un problema"
        subtitle="Envía una solicitud al equipo de Soporte."
        icon={<LifeBuoy className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          <Link
            to="/app/tickets"
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-accent hover:bg-accent-tint transition-colors"
          >
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            <span>Ver mis tickets</span>
          </Link>
        }
      />

      {/* Aviso de privacidad */}
      <div className="rounded-lg border border-warn-line bg-warn-surface px-3.5 py-2.5 text-xs sm:text-sm text-warn flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>No incluyas datos personales ni contenido de documentos.</span>
      </div>

      {createdTicket ? (
        <section className="rounded-xl border border-ok-line bg-surface p-5 space-y-3 shadow-[var(--shadow-card)]">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-ok shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-ink">
                Ticket enviado: <span className="font-mono">{createdTicket.code}</span>
              </h2>
              <p className="mt-1 text-xs text-ink-muted tabular-nums">
                Registrado el {formatDateTime(createdTicket.createdAt)} · Código: {createdTicket.supportCode}
              </p>
            </div>
          </div>
          <p className="text-sm text-ink-secondary">
            Soporte revisará tu reporte y podrás ver las respuestas públicas en Mis tickets.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Link
              to="/app/tickets"
              className="min-h-[44px] inline-flex items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Ir a Mis tickets
            </Link>
            <Button variant="secondary" className="min-h-[44px]" onClick={() => setCreatedTicket(null)}>
              Reportar otro problema
            </Button>
          </div>
        </section>
      ) : (
        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]"
        >
          {apiError && (
            <ErrorState compact message={apiError.message} supportCode={apiError.supportCode} />
          )}

          <FormField
            label="Título"
            htmlFor="rep-title"
            required
            error={form.formState.errors.title?.message}
          >
            <TextInput
              id="rep-title"
              placeholder="Ej. Error al abrir vista previa de documento"
              hasError={Boolean(form.formState.errors.title)}
              {...form.register('title')}
            />
          </FormField>

          <FormField
            label="Categoría del problema"
            htmlFor="rep-category"
            required
            error={form.formState.errors.category?.message}
          >
            <select
              id="rep-category"
              className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              {...form.register('category')}
            >
              <option value="Ingreso">Ingreso</option>
              <option value="Documentos">Documentos</option>
              <option value="Avance">Avance</option>
              <option value="Avisos">Avisos</option>
              <option value="Otro">Otro</option>
            </select>
          </FormField>

          <FormField
            label="Descripción"
            htmlFor="rep-description"
            required
            error={form.formState.errors.description?.message}
          >
            <textarea
              id="rep-description"
              rows={4}
              placeholder="Explica qué intentabas hacer y qué mensaje apareció."
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm text-ink"
              {...form.register('description')}
            />
          </FormField>

          {/* Contexto adjunto automáticamente */}
          <div className="rounded-lg bg-subtle px-3.5 py-3 space-y-1 text-xs text-ink-secondary">
            <p className="font-semibold text-ink">Contexto técnico adjunto automáticamente</p>
            <p>
              Pantalla: <code className="font-mono text-ink">{screenContext}</code>
            </p>
            <p>Rol: {roleLabel}</p>
            <p className="tabular-nums">
              Código de soporte: <code className="font-mono text-ink">{supportCode}</code>
            </p>
          </div>

          <Button type="submit" variant="primary" loading={submitting} className="w-full min-h-[48px]">
            Registrar reporte
          </Button>
        </form>
      )}
    </div>
  );
}
