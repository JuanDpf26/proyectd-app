import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  FilePlus2,
  Megaphone,
  MessageSquareReply,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  NoticeKind,
  SharedNotice,
  fetchSharedNotices,
  markAllNoticesRead,
  markNoticeRead,
} from '../../../api/sharedPwa';
import { Button, EmptyState, ErrorState, PageBanner, Skeleton } from '../../../components/ui';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../types';
import { formatDateTime } from '../../../utils/format';

const NOTICE_META: Record<NoticeKind, { label: string; icon: typeof Bell; tone: string }> = {
  correccion_pedida: { label: 'Corrección pedida', icon: AlertTriangle, tone: 'text-orange' },
  aprobado: { label: 'Documento aprobado', icon: CheckCircle2, tone: 'text-ok' },
  rechazado: { label: 'Documento rechazado', icon: XCircle, tone: 'text-err' },
  na_resuelta: { label: 'Propuesta resuelta', icon: CheckCircle2, tone: 'text-accent' },
  nuevo_por_revisar: { label: 'Nuevo por revisar', icon: FilePlus2, tone: 'text-accent' },
  propuesta_na: { label: 'Propuesta No aplica', icon: AlertTriangle, tone: 'text-orange' },
  respuesta_correccion: { label: 'Respuesta a corrección', icon: MessageSquareReply, tone: 'text-accent' },
  servicio: { label: 'Aviso de servicio', icon: Megaphone, tone: 'text-warn' },
  novedad: { label: 'Novedad', icon: Sparkles, tone: 'text-accent' },
};

export function NoticesPage() {
  const { simulationMode } = useSession();

  const [notices, setNotices] = useState<SharedNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchSharedNotices();
      setNotices(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('No se pudieron cargar los avisos.', 'SUP-AVI01', 'ERROR_CARGA'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices, simulationMode]);

  const unreadCount = notices.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    await markNoticeRead(id);
    setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await markAllNoticesRead();
      setNotices((prev) => prev.map((n) => ({ ...n, read: true })));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Cargando avisos">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ErrorState
          title="No se pudieron cargar los avisos"
          message={error.message}
          supportCode={error.supportCode}
          onRetry={loadNotices}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageBanner
        eyebrow="Notificaciones"
        title="Avisos"
        subtitle={`${unreadCount} no leído${unreadCount === 1 ? '' : 's'}`}
        icon={<Bell className="h-5 w-5" aria-hidden="true" />}
        compact
        actions={
          unreadCount > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              loading={busy}
              className="min-h-[44px] sm:min-h-[36px] bg-white text-accent border-white/20 hover:bg-accent-tint hover:text-accent"
              onClick={() => void handleMarkAll()}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Marcar todo como leído</span>
            </Button>
          ) : undefined
        }
      />

      {notices.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            icon={<Bell className="h-5 w-5" aria-hidden="true" />}
            title="No tienes avisos."
            description="Cuando haya novedades, revisiones o avisos de servicio aparecerán aquí."
          />
        </div>
      ) : (
        <ul className="space-y-2.5">
          {notices.map((notice) => {
            const meta = NOTICE_META[notice.kind];
            const Icon = meta.icon;
            return (
              <li
                key={notice.id}
                className={`rounded-xl border p-4 space-y-2 ${
                  notice.read ? 'border-line bg-surface' : 'border-accent-line bg-accent-tint/35'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.tone}`}>
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </p>
                    <p className={`text-sm ${notice.read ? 'text-ink-secondary' : 'font-semibold text-ink'}`}>
                      {notice.title}
                    </p>
                    <p className="text-xs text-ink-secondary leading-relaxed">{notice.detail}</p>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      {formatDateTime(notice.createdAt)} · {notice.read ? 'Leído' : 'No leído'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {!notice.read ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-[40px]"
                      onClick={() => void handleMarkRead(notice.id)}
                    >
                      Marcar como leído
                    </Button>
                  ) : (
                    <span />
                  )}
                  <Link
                    to={notice.to}
                    onClick={() => {
                      if (!notice.read) void handleMarkRead(notice.id);
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    <span>Abrir</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
