import {
  ApiError,
  PriorityLevel,
  ROLE_LABELS,
  Role,
  TicketStatus,
} from '../types';
import {
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';

/**
 * Funciones asíncronas en memoria exclusivas para Soporte (/admin).
 * Ninguna función expone lista de usuarios, proyectos, documentos ni auditoría.
 */

function requireSupport() {
  const session = getMemorySession();
  if (!session || session.user.role !== 'SUPPORT') {
    throw new ApiError(
      'Esta sección está reservada para el equipo de Soporte.',
      generateSupportCode(),
      'ACCESO_DENEGADO',
    );
  }
  return session.user;
}

export type SystemHealthLevel = 'en_linea' | 'lenta' | 'con_fallas';

export type TicketCategory =
  | 'Acceso y cuenta'
  | 'Carga de archivos'
  | 'Interfaz y móvil'
  | 'Notificaciones'
  | 'Rendimiento'
  | 'Otro';

export const TICKET_CATEGORIES: TicketCategory[] = [
  'Acceso y cuenta',
  'Carga de archivos',
  'Interfaz y móvil',
  'Notificaciones',
  'Rendimiento',
  'Otro',
];

export const SUPPORT_AGENTS = ['Mateo Gil', 'Elena Cruz'];

export type ThreadItemKind = 'respuesta_usuario' | 'nota_interna' | 'evento';

export interface TicketThreadItem {
  id: string;
  kind: ThreadItemKind;
  authorName: string;
  createdAt: string;
  body: string;
}

export interface SupportTicket {
  id: string;
  code: string;
  title: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: PriorityLevel;
  requesterName: string;
  requesterRole: Role;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
  lastResponseAt: string | null;
  escalated: boolean;
  escalationReason?: string;
  errorContext: {
    screen: string;
    role: string;
    supportCode: string;
  };
  thread: TicketThreadItem[];
}

export interface SavedReply {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  abierto: 'Abierto',
  en_curso: 'En curso',
  resuelto: 'Resuelto',
  cerrado: 'Cerrado',
};

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
};

const currentSystemHealth: SystemHealthLevel = 'en_linea';

const ticketsStore: SupportTicket[] = [
  {
    id: 'tck-2041',
    code: 'TCK-2041',
    title: 'Error al cargar archivo PDF de 18 MB desde celular',
    description: 'Al intentar subir un archivo desde el navegador móvil la pantalla devuelve un error genérico antes de completar la carga.',
    category: 'Carga de archivos',
    status: 'abierto',
    priority: 'alta',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    assignedTo: null,
    createdAt: '2026-12-20T09:15:00Z',
    updatedAt: '2026-12-20T09:15:00Z',
    lastResponseAt: null,
    escalated: false,
    errorContext: {
      screen: '/app/proyectos',
      role: 'Ingeniero',
      supportCode: 'SUP-9K4-M2L',
    },
    thread: [
      {
        id: 'ev-1',
        kind: 'evento',
        authorName: 'Sistema',
        createdAt: '2026-12-20T09:15:00Z',
        body: 'Ticket creado desde «Reportar un problema».',
      },
    ],
  },
  {
    id: 'tck-2040',
    code: 'TCK-2040',
    title: 'No llega el correo con código de verificación',
    description: 'Se solicitó el segundo factor en dos ocasiones y no aparece ni en la bandeja principal ni en correo no deseado.',
    category: 'Acceso y cuenta',
    status: 'abierto',
    priority: 'alta',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    assignedTo: null,
    createdAt: '2026-12-19T14:40:00Z',
    updatedAt: '2026-12-19T14:40:00Z',
    lastResponseAt: null,
    escalated: false,
    errorContext: {
      screen: '/login',
      role: 'Jefa',
      supportCode: 'SUP-3P7-Q8N',
    },
    thread: [
      {
        id: 'ev-2',
        kind: 'evento',
        authorName: 'Sistema',
        createdAt: '2026-12-19T14:40:00Z',
        body: 'Ticket creado desde «Reportar un problema».',
      },
    ],
  },
  {
    id: 'tck-2039',
    code: 'TCK-2039',
    title: 'Botón de búsqueda no responde en pantalla de 360 px',
    description: 'En un dispositivo Android compacto el menú inferior queda muy cerca del botón principal y dificulta el toque.',
    category: 'Interfaz y móvil',
    status: 'en_curso',
    priority: 'media',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    assignedTo: 'Mateo Gil',
    createdAt: '2026-12-19T11:10:00Z',
    updatedAt: '2026-12-20T08:20:00Z',
    lastResponseAt: null,
    escalated: false,
    errorContext: {
      screen: '/app/buscar',
      role: 'Ingeniero',
      supportCode: 'SUP-5T2-R1X',
    },
    thread: [
      {
        id: 'ev-3',
        kind: 'nota_interna',
        authorName: 'Mateo Gil',
        createdAt: '2026-12-20T08:20:00Z',
        body: 'Reproducido en viewport 360×740. Se revisa espaciado del contenedor inferior.',
      },
    ],
  },
  {
    id: 'tck-2038',
    code: 'TCK-2038',
    title: 'Reenvío de enlace para cuenta recién invitada',
    description: 'La persona no pudo activar la invitación inicial porque el enlace expiró antes de su primer acceso.',
    category: 'Acceso y cuenta',
    status: 'en_curso',
    priority: 'media',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    assignedTo: 'Mateo Gil',
    createdAt: '2026-12-21T10:30:00Z',
    updatedAt: '2026-12-21T16:15:00Z',
    lastResponseAt: '2026-12-21T16:15:00Z',
    escalated: false,
    errorContext: {
      screen: '/login',
      role: 'Jefa',
      supportCode: 'SUP-2D8-V4H',
    },
    thread: [
      {
        id: 'ev-4',
        kind: 'respuesta_usuario',
        authorName: 'Mateo Gil',
        createdAt: '2026-12-21T16:15:00Z',
        body: 'Hemos recibido tu reporte. Como el reenvío requiere acción del Super Admin, estamos gestionando el escalamiento.',
      },
    ],
  },
  {
    id: 'tck-2037',
    code: 'TCK-2037',
    title: 'Lentitud al abrir listado de revisiones pendientes',
    description: 'El listado tarda más de 6 segundos en mostrar los elementos cuando se filtra por estado.',
    category: 'Rendimiento',
    status: 'abierto',
    priority: 'alta',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    assignedTo: null,
    createdAt: '2026-12-22T07:50:00Z',
    updatedAt: '2026-12-22T07:50:00Z',
    lastResponseAt: null,
    escalated: false,
    errorContext: {
      screen: '/app/revision',
      role: 'Jefa',
      supportCode: 'SUP-8M1-K3W',
    },
    thread: [],
  },
  {
    id: 'tck-2036',
    code: 'TCK-2036',
    title: 'Avisos duplicados al cambiar estado de revisión',
    description: 'Al actualizar una revisión aparecen dos notificaciones iguales en la sección de Avisos.',
    category: 'Notificaciones',
    status: 'en_curso',
    priority: 'baja',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    assignedTo: 'Elena Cruz',
    createdAt: '2026-12-21T09:00:00Z',
    updatedAt: '2026-12-21T14:20:00Z',
    lastResponseAt: '2026-12-21T14:20:00Z',
    escalated: false,
    errorContext: {
      screen: '/app/avisos',
      role: 'Jefa',
      supportCode: 'SUP-4C6-P9J',
    },
    thread: [
      {
        id: 'ev-5',
        kind: 'respuesta_usuario',
        authorName: 'Elena Cruz',
        createdAt: '2026-12-21T14:20:00Z',
        body: 'Gracias por avisarnos. Estamos revisando la cola de eventos para evitar duplicados.',
      },
    ],
  },
  {
    id: 'tck-2035',
    code: 'TCK-2035',
    title: 'Rechazo de enlace https con parámetros largos',
    description: 'El formulario de enlace indica formato inválido cuando la URL incluye una ruta extensa.',
    category: 'Carga de archivos',
    status: 'abierto',
    priority: 'media',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    assignedTo: 'Mateo Gil',
    createdAt: '2026-12-21T15:10:00Z',
    updatedAt: '2026-12-21T15:10:00Z',
    lastResponseAt: '2026-12-21T17:00:00Z',
    escalated: false,
    errorContext: {
      screen: '/app/proyectos',
      role: 'Ingeniero',
      supportCode: 'SUP-7L5-N2B',
    },
    thread: [
      {
        id: 'ev-6',
        kind: 'respuesta_usuario',
        authorName: 'Mateo Gil',
        createdAt: '2026-12-21T17:00:00Z',
        body: '¿Podrías confirmarnos el dominio del enlace (sin enviar rutas privadas) para validar la regla permitida?',
      },
    ],
  },
  {
    id: 'tck-2034',
    code: 'TCK-2034',
    title: 'Duda sobre descarga de guía de uso en PDF',
    description: 'Solicita orientación sobre dónde encontrar la versión vigente de las guías operativas.',
    category: 'Otro',
    status: 'resuelto',
    priority: 'baja',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    assignedTo: 'Mateo Gil',
    createdAt: '2026-12-17T10:00:00Z',
    updatedAt: '2026-12-18T09:30:00Z',
    lastResponseAt: '2026-12-18T09:30:00Z',
    escalated: false,
    errorContext: {
      screen: '/app/guias',
      role: 'Ingeniero',
      supportCode: 'SUP-6H3-Y7F',
    },
    thread: [
      {
        id: 'ev-7',
        kind: 'respuesta_usuario',
        authorName: 'Mateo Gil',
        createdAt: '2026-12-18T09:30:00Z',
        body: 'La guía vigente está disponible directamente en el menú «Guías y novedades». Marcamos el ticket como resuelto.',
      },
    ],
  },
  {
    id: 'tck-2033',
    code: 'TCK-2033',
    title: 'Cierre inesperado de sesión antes de 60 minutos',
    description: 'La sesión volvió al inicio de sesión tras aproximadamente 20 minutos sin recargar la página.',
    category: 'Acceso y cuenta',
    status: 'en_curso',
    priority: 'alta',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    assignedTo: 'Elena Cruz',
    createdAt: '2026-12-20T16:00:00Z',
    updatedAt: '2026-12-21T10:45:00Z',
    lastResponseAt: '2026-12-21T10:45:00Z',
    escalated: true,
    escalationReason: 'Requiere revisión de política de sesión con Super Admin.',
    errorContext: {
      screen: '/app/seguimiento',
      role: 'Jefa',
      supportCode: 'SUP-1Q9-W4Z',
    },
    thread: [
      {
        id: 'ev-8',
        kind: 'evento',
        authorName: 'Elena Cruz',
        createdAt: '2026-12-21T10:45:00Z',
        body: 'Escalado al Super Admin: Requiere revisión de política de sesión con Super Admin.',
      },
    ],
  },
  {
    id: 'tck-2032',
    code: 'TCK-2032',
    title: 'Texto cortado en tarjetas de resumen horizontal',
    description: 'En modo horizontal en tableta el título del menú se recorta antes de lo esperado.',
    category: 'Interfaz y móvil',
    status: 'resuelto',
    priority: 'baja',
    requesterName: 'Helena Rojas',
    requesterRole: 'HEAD',
    assignedTo: 'Elena Cruz',
    createdAt: '2026-12-15T12:00:00Z',
    updatedAt: '2026-12-16T15:10:00Z',
    lastResponseAt: '2026-12-16T15:10:00Z',
    escalated: false,
    errorContext: {
      screen: '/app/inicio',
      role: 'Jefa',
      supportCode: 'SUP-4R2-T6V',
    },
    thread: [
      {
        id: 'ev-9',
        kind: 'respuesta_usuario',
        authorName: 'Elena Cruz',
        createdAt: '2026-12-16T15:10:00Z',
        body: 'Corregido el truncado del encabezado en ancho intermedio.',
      },
    ],
  },
  {
    id: 'tck-2031',
    code: 'TCK-2031',
    title: 'Notificación de aviso no se marca como leída',
    description: 'Al abrir un aviso desde el celular permanece con apariencia de pendiente tras regresar.',
    category: 'Notificaciones',
    status: 'cerrado',
    priority: 'media',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    assignedTo: 'Mateo Gil',
    createdAt: '2026-12-12T08:30:00Z',
    updatedAt: '2026-12-14T11:00:00Z',
    lastResponseAt: '2026-12-14T11:00:00Z',
    escalated: false,
    errorContext: {
      screen: '/app/avisos',
      role: 'Ingeniero',
      supportCode: 'SUP-7B8-X5C',
    },
    thread: [
      {
        id: 'ev-10',
        kind: 'evento',
        authorName: 'Mateo Gil',
        createdAt: '2026-12-14T11:00:00Z',
        body: 'Ticket cerrado tras confirmación de la persona solicitante.',
      },
    ],
  },
  {
    id: 'tck-2030',
    code: 'TCK-2030',
    title: 'Sugerencia automática tarda en responder en conexión lenta',
    description: 'Al subir un archivo con datos móviles el recuadro de sugerencias permanece cargando más tiempo de lo habitual.',
    category: 'Rendimiento',
    status: 'cerrado',
    priority: 'baja',
    requesterName: 'Esteban Mora',
    requesterRole: 'ENGINEER',
    assignedTo: 'Elena Cruz',
    createdAt: '2026-12-10T14:20:00Z',
    updatedAt: '2026-12-12T17:45:00Z',
    lastResponseAt: '2026-12-12T17:45:00Z',
    escalated: false,
    errorContext: {
      screen: '/app/proyectos',
      role: 'Ingeniero',
      supportCode: 'SUP-3M4-D9G',
    },
    thread: [],
  },
];

let savedRepliesStore: SavedReply[] = [
  {
    id: 'tpl-1',
    title: 'Acuse de recibo inicial',
    body: 'Hemos recibido tu reporte y lo estamos revisando. Te avisaremos en este mismo hilo en cuanto tengamos novedades.',
    updatedAt: '2026-12-18T10:00:00Z',
  },
  {
    id: 'tpl-2',
    title: 'Escalamiento de acceso al Super Admin',
    body: 'Para proteger la seguridad de las cuentas, el restablecimiento de acceso o cambio de rol requiere aprobación del Super Admin. Ya escalamos tu solicitud.',
    updatedAt: '2026-12-19T12:15:00Z',
  },
  {
    id: 'tpl-3',
    title: 'Solicitar detalle de navegador y pantalla',
    body: '¿Podrías indicarnos qué navegador y tipo de dispositivo utilizaste al presentarse el error? Así podremos reproducirlo más rápido.',
    updatedAt: '2026-12-15T09:30:00Z',
  },
  {
    id: 'tpl-4',
    title: 'Recordatorio de formatos y tamaño',
    body: 'Recuerda que los archivos permitidos deben respetar el tamaño máximo vigente y los enlaces externos deben iniciar con https://.',
    updatedAt: '2026-12-14T16:40:00Z',
  },
  {
    id: 'tpl-5',
    title: 'Confirmación de resolución',
    body: 'El incidente fue resuelto. Por favor verifica en tu próximo ingreso y avísanos si necesitas reabrir este ticket.',
    updatedAt: '2026-12-10T11:05:00Z',
  },
];

export function isOverdue24h(ticket: SupportTicket): boolean {
  if (ticket.status === 'resuelto' || ticket.status === 'cerrado') return false;
  if (ticket.lastResponseAt) return false;
  const elapsedMs = new Date('2026-12-22T10:00:00Z').getTime() - new Date(ticket.createdAt).getTime();
  return elapsedMs > 24 * 60 * 60 * 1000;
}

export interface SupportDashboardData {
  counts: {
    abiertos: number;
    enCurso: number;
    prioridadAlta: number;
    sinAsignar: number;
  };
  overdueTickets: SupportTicket[];
  healthStatus: SystemHealthLevel;
}

export async function fetchSupportDashboard(): Promise<SupportDashboardData> {
  requireSupport();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return {
      counts: { abiertos: 0, enCurso: 0, prioridadAlta: 0, sinAsignar: 0 },
      overdueTickets: [],
      healthStatus: currentSystemHealth,
    };
  }

  const abiertos = ticketsStore.filter((t) => t.status === 'abierto').length;
  const enCurso = ticketsStore.filter((t) => t.status === 'en_curso').length;
  const prioridadAlta = ticketsStore.filter(
    (t) => t.priority === 'alta' && t.status !== 'resuelto' && t.status !== 'cerrado',
  ).length;
  const sinAsignar = ticketsStore.filter(
    (t) => !t.assignedTo && t.status !== 'resuelto' && t.status !== 'cerrado',
  ).length;
  const overdueTickets = ticketsStore.filter(isOverdue24h);

  return {
    counts: { abiertos, enCurso, prioridadAlta, sinAsignar },
    overdueTickets: overdueTickets.map((t) => ({ ...t })),
    healthStatus: currentSystemHealth,
  };
}

export async function fetchSupportTickets(): Promise<SupportTicket[]> {
  requireSupport();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return [];
  }

  return ticketsStore.map((t) => ({
    ...t,
    errorContext: { ...t.errorContext },
    thread: t.thread.map((m) => ({ ...m })),
  }));
}

export async function fetchTicketById(id: string): Promise<SupportTicket> {
  requireSupport();
  await waitLatency(200);

  const found = ticketsStore.find((t) => t.id === id);
  if (!found) {
    throw new ApiError(
      'No encontramos el ticket solicitado. Regresa al listado e inténtalo de nuevo.',
      generateSupportCode(),
      'TICKET_NO_ENCONTRADO',
    );
  }

  return {
    ...found,
    errorContext: { ...found.errorContext },
    thread: found.thread.map((m) => ({ ...m })),
  };
}

export async function updateTicketMeta(
  id: string,
  patch: Partial<Pick<SupportTicket, 'status' | 'priority' | 'assignedTo' | 'category'>>,
): Promise<SupportTicket> {
  const actor = requireSupport();
  await waitLatency(200);

  const target = ticketsStore.find((t) => t.id === id);
  if (!target) {
    throw new ApiError('No se encontró el ticket.', generateSupportCode(), 'TICKET_NO_ENCONTRADO');
  }

  const now = new Date().toISOString();
  const changes: string[] = [];

  if (patch.status && patch.status !== target.status) {
    changes.push(`Estado: ${TICKET_STATUS_LABELS[target.status]} → ${TICKET_STATUS_LABELS[patch.status]}`);
    target.status = patch.status;
  }
  if (patch.priority && patch.priority !== target.priority) {
    changes.push(`Prioridad: ${PRIORITY_LABELS[target.priority]} → ${PRIORITY_LABELS[patch.priority]}`);
    target.priority = patch.priority;
  }
  if (patch.assignedTo !== undefined && patch.assignedTo !== target.assignedTo) {
    changes.push(
      `Asignado a: ${target.assignedTo ?? 'Sin asignar'} → ${patch.assignedTo ?? 'Sin asignar'}`,
    );
    target.assignedTo = patch.assignedTo;
  }
  if (patch.category && patch.category !== target.category) {
    changes.push(`Categoría: ${target.category} → ${patch.category}`);
    target.category = patch.category;
  }

  if (changes.length > 0) {
    target.updatedAt = now;
    target.thread.push({
      id: `ev-${Date.now()}`,
      kind: 'evento',
      authorName: actor.fullName,
      createdAt: now,
      body: changes.join(' · '),
    });
  }

  return fetchTicketById(id);
}

export async function addTicketMessage(
  id: string,
  kind: 'respuesta_usuario' | 'nota_interna',
  body: string,
): Promise<SupportTicket> {
  const actor = requireSupport();
  await waitLatency(220);

  const target = ticketsStore.find((t) => t.id === id);
  if (!target) {
    throw new ApiError('No se encontró el ticket.', generateSupportCode(), 'TICKET_NO_ENCONTRADO');
  }

  const now = new Date().toISOString();
  target.updatedAt = now;
  if (kind === 'respuesta_usuario') {
    target.lastResponseAt = now;
  }
  target.thread.push({
    id: `msg-${Date.now()}`,
    kind,
    authorName: actor.fullName,
    createdAt: now,
    body: body.trim(),
  });

  return fetchTicketById(id);
}

export async function reopenSupportTicket(id: string): Promise<SupportTicket> {
  const actor = requireSupport();
  await waitLatency(220);

  const target = ticketsStore.find((t) => t.id === id);
  if (!target) {
    throw new ApiError('No se encontró el ticket.', generateSupportCode(), 'TICKET_NO_ENCONTRADO');
  }

  const now = new Date().toISOString();
  target.status = 'abierto';
  target.updatedAt = now;
  target.thread.push({
    id: `ev-${Date.now()}`,
    kind: 'evento',
    authorName: actor.fullName,
    createdAt: now,
    body: 'Ticket reabierto (estado cambiado a Abierto).',
  });

  return fetchTicketById(id);
}

export async function escalateTicket(id: string, reason: string): Promise<SupportTicket> {
  const actor = requireSupport();
  await waitLatency(240);

  const target = ticketsStore.find((t) => t.id === id);
  if (!target) {
    throw new ApiError('No se encontró el ticket.', generateSupportCode(), 'TICKET_NO_ENCONTRADO');
  }

  const now = new Date().toISOString();
  target.escalated = true;
  target.escalationReason = reason.trim();
  target.updatedAt = now;
  target.thread.push({
    id: `ev-${Date.now()}`,
    kind: 'evento',
    authorName: actor.fullName,
    createdAt: now,
    body: `Escalado al Super Admin: ${reason.trim()}`,
  });

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Restableció acceso',
    category: 'restablecio_acceso',
    target: target.code,
    detail: `Ticket escalado por ${ROLE_LABELS[actor.role]}: ${reason.trim()}`,
    outcome: 'permitido',
  });

  return fetchTicketById(id);
}

// ---------- RESPUESTAS GUARDADAS ----------

export async function fetchSavedReplies(): Promise<SavedReply[]> {
  requireSupport();
  await waitLatency(180);

  if (getSimulationMode() === 'empty') {
    return [];
  }

  return savedRepliesStore.map((r) => ({ ...r }));
}

export async function createSavedReply(input: { title: string; body: string }): Promise<SavedReply> {
  requireSupport();
  await waitLatency(200);

  const record: SavedReply = {
    id: `tpl-${Date.now().toString(36)}`,
    title: input.title.trim(),
    body: input.body.trim(),
    updatedAt: new Date().toISOString(),
  };
  savedRepliesStore.unshift(record);
  return { ...record };
}

export async function updateSavedReply(
  id: string,
  input: { title: string; body: string },
): Promise<SavedReply> {
  requireSupport();
  await waitLatency(200);

  const target = savedRepliesStore.find((r) => r.id === id);
  if (!target) {
    throw new ApiError('No se encontró la plantilla.', generateSupportCode(), 'PLANTILLA_NO_ENCONTRADA');
  }
  target.title = input.title.trim();
  target.body = input.body.trim();
  target.updatedAt = new Date().toISOString();
  return { ...target };
}

export async function deleteSavedReply(id: string): Promise<void> {
  requireSupport();
  await waitLatency(200);
  savedRepliesStore = savedRepliesStore.filter((r) => r.id !== id);
}
