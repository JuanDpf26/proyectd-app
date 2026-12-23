import { ApiError } from '../types';
import {
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';
import { SUPPORT_NEWS_FROM_CHANGES } from './adminSettings';
import { SystemHealthLevel } from './support';

/**
 * Funciones asíncronas en memoria para C5 (Soporte):
 * Salud del sistema, incidentes, aviso de servicio global, métricas, guías/novedades y configuración.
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

// ---------- BANDA GLOBAL DE AVISO DE SERVICIO ----------

export interface ServiceNoticeBanner {
  incidentId: string;
  text: string;
  publishedAt: string;
  publishedBy: string;
}

let activeServiceBanner: ServiceNoticeBanner | null = null;
const bannerListeners = new Set<(banner: ServiceNoticeBanner | null) => void>();

export function getActiveServiceBanner(): ServiceNoticeBanner | null {
  return activeServiceBanner;
}

export function subscribeServiceBanner(
  listener: (banner: ServiceNoticeBanner | null) => void,
): () => void {
  bannerListeners.add(listener);
  return () => {
    bannerListeners.delete(listener);
  };
}

function notifyBannerListeners() {
  bannerListeners.forEach((fn) => fn(activeServiceBanner));
}

// ---------- CONFIGURACIÓN DE SOPORTE ----------

export interface SupportConfigData {
  notifyNewTicket: boolean;
  notifyHighPriority: boolean;
  notifyServiceFailure: boolean;
  notifyUnansweredTicket: boolean;
  apiLatencyThresholdMs: number;
  slaHighHours: number;
  slaMediumDays: number;
  slaLowDays: number;
}

let supportConfigState: SupportConfigData = {
  notifyNewTicket: true,
  notifyHighPriority: true,
  notifyServiceFailure: true,
  notifyUnansweredTicket: true,
  apiLatencyThresholdMs: 300,
  slaHighHours: 4,
  slaMediumDays: 1,
  slaLowDays: 3,
};

export async function fetchSupportConfig(): Promise<SupportConfigData> {
  requireSupport();
  await waitLatency(200);
  return { ...supportConfigState };
}

export async function saveSupportConfig(next: SupportConfigData): Promise<SupportConfigData> {
  const actor = requireSupport();
  await waitLatency(240);

  supportConfigState = { ...next };

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Configuración de Soporte',
    detail: `Umbral API: ${next.apiLatencyThresholdMs} ms · SLA Alta ${next.slaHighHours} h / Media ${next.slaMediumDays} d / Baja ${next.slaLowDays} d.`,
    outcome: 'permitido',
  });

  return { ...supportConfigState };
}

// ---------- SALUD DEL SISTEMA E INCIDENTES ----------

export type ServiceName = 'Base de datos' | 'API' | 'Almacenamiento' | 'Agente de IA';

export interface ServiceHealthItem {
  id: string;
  name: ServiceName;
  status: SystemHealthLevel;
  responseMs: number;
}

export interface RecentServiceError {
  id: string;
  time: string;
  service: ServiceName;
  supportCode: string;
  message: string;
}

export type IncidentStatus = 'abierto' | 'mitigado' | 'cerrado';
export type IncidentSeverity = 'baja' | 'media' | 'alta';

export interface IncidentTimelineEntry {
  id: string;
  at: string;
  author: string;
  note: string;
  statusAfter: IncidentStatus;
}

export interface ServiceIncident {
  id: string;
  title: string;
  service: ServiceName;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  startedAt: string;
  timeline: IncidentTimelineEntry[];
}

export interface FailureHistoryRow {
  label: string;
  count: number;
}

export interface SystemHealthPayload {
  services: ServiceHealthItem[];
  lastCheckedAt: string;
  apiThresholdMs: number;
  recentErrors: RecentServiceError[];
  incidents: ServiceIncident[];
  banner: ServiceNoticeBanner | null;
  failuresByService: FailureHistoryRow[];
  failuresByCategory: FailureHistoryRow[];
}

let lastCheckedAt = '2026-12-22T09:05:00Z';
let rawLatencies: Record<ServiceName, number> = {
  'Base de datos': 48,
  API: 245,
  Almacenamiento: 132,
  'Agente de IA': 410,
};

const recentErrorsStore: RecentServiceError[] = [
  {
    id: 'err-04',
    time: '2026-12-22T08:52:00Z',
    service: 'API',
    supportCode: 'SUP-9K4-M2L',
    message: 'Tiempo de espera excedido al procesar la solicitud.',
  },
  {
    id: 'err-03',
    time: '2026-12-22T07:41:00Z',
    service: 'Almacenamiento',
    supportCode: 'SUP-6T1-B8R',
    message: 'No fue posible completar la escritura temporal del archivo.',
  },
  {
    id: 'err-02',
    time: '2026-12-21T19:12:00Z',
    service: 'Agente de IA',
    supportCode: 'SUP-2M5-P7K',
    message: 'El servicio de sugerencias respondió de forma incompleta.',
  },
  {
    id: 'err-01',
    time: '2026-12-21T11:30:00Z',
    service: 'Base de datos',
    supportCode: 'SUP-4H9-C3X',
    message: 'Reintento automático de conexión completado sin pérdida.',
  },
];

const incidentsStore: ServiceIncident[] = [
  {
    id: 'inc-002',
    title: 'Demoras intermitentes en carga de archivos desde móvil',
    service: 'Almacenamiento',
    description: 'Algunos envíos mayores a 15 MB tardan más de lo habitual o requieren reintento.',
    severity: 'media',
    status: 'abierto',
    startedAt: '2026-12-22T07:35:00Z',
    timeline: [
      {
        id: 'itl-1',
        at: '2026-12-22T07:35:00Z',
        author: 'Mateo Gil',
        note: 'Incidente abierto tras detectar dos errores de escritura temporal.',
        statusAfter: 'abierto',
      },
      {
        id: 'itl-2',
        at: '2026-12-22T08:15:00Z',
        author: 'Elena Cruz',
        note: 'Se monitorean tiempos de respuesta en la zona principal.',
        statusAfter: 'abierto',
      },
    ],
  },
  {
    id: 'inc-001',
    title: 'Retraso breve en envío de códigos de verificación',
    service: 'API',
    description: 'Los correos de segundo factor tardaron hasta 2 minutos en entregarse durante un pico matutino.',
    severity: 'baja',
    status: 'cerrado',
    startedAt: '2026-12-18T08:20:00Z',
    timeline: [
      {
        id: 'itl-3',
        at: '2026-12-18T08:20:00Z',
        author: 'Mateo Gil',
        note: 'Incidente registrado para seguimiento.',
        statusAfter: 'abierto',
      },
      {
        id: 'itl-4',
        at: '2026-12-18T09:10:00Z',
        author: 'Mateo Gil',
        note: 'Cola normalizada y tiempos restablecidos.',
        statusAfter: 'cerrado',
      },
    ],
  },
];

function computeServices(): ServiceHealthItem[] {
  const apiStatus: SystemHealthLevel =
    rawLatencies.API > supportConfigState.apiLatencyThresholdMs ? 'lenta' : 'en_linea';

  return [
    {
      id: 'srv-db',
      name: 'Base de datos',
      status: rawLatencies['Base de datos'] > 250 ? 'lenta' : 'en_linea',
      responseMs: rawLatencies['Base de datos'],
    },
    {
      id: 'srv-api',
      name: 'API',
      status: apiStatus,
      responseMs: rawLatencies.API,
    },
    {
      id: 'srv-storage',
      name: 'Almacenamiento',
      status: incidentsStore.some((i) => i.service === 'Almacenamiento' && i.status === 'abierto')
        ? 'lenta'
        : 'en_linea',
      responseMs: rawLatencies.Almacenamiento,
    },
    {
      id: 'srv-ai',
      name: 'Agente de IA',
      status: rawLatencies['Agente de IA'] > 900 ? 'con_fallas' : 'en_linea',
      responseMs: rawLatencies['Agente de IA'],
    },
  ];
}

function getFailureHistory(range: '7d' | '30d' | '90d'): {
  byService: FailureHistoryRow[];
  byCategory: FailureHistoryRow[];
} {
  const factor = range === '7d' ? 1 : range === '30d' ? 3 : 7;
  return {
    byService: [
      { label: 'API', count: 3 * factor },
      { label: 'Almacenamiento', count: 2 * factor },
      { label: 'Agente de IA', count: 2 * factor },
      { label: 'Base de datos', count: 1 * factor },
    ],
    byCategory: [
      { label: 'Carga de archivos', count: 3 * factor },
      { label: 'Acceso y cuenta', count: 2 * factor },
      { label: 'Rendimiento', count: 2 * factor },
      { label: 'Interfaz y móvil', count: 1 * factor },
      { label: 'Notificaciones', count: 1 * factor },
    ],
  };
}

export async function fetchSystemHealth(range: '7d' | '30d' | '90d' = '7d'): Promise<SystemHealthPayload> {
  requireSupport();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return {
      services: computeServices(),
      lastCheckedAt,
      apiThresholdMs: supportConfigState.apiLatencyThresholdMs,
      recentErrors: [],
      incidents: [],
      banner: activeServiceBanner,
      failuresByService: [],
      failuresByCategory: [],
    };
  }

  const history = getFailureHistory(range);
  return {
    services: computeServices(),
    lastCheckedAt,
    apiThresholdMs: supportConfigState.apiLatencyThresholdMs,
    recentErrors: recentErrorsStore.map((e) => ({ ...e })),
    incidents: incidentsStore.map((i) => ({ ...i, timeline: i.timeline.map((t) => ({ ...t })) })),
    banner: activeServiceBanner ? { ...activeServiceBanner } : null,
    failuresByService: history.byService,
    failuresByCategory: history.byCategory,
  };
}

export async function runSystemHealthCheck(range: '7d' | '30d' | '90d' = '7d'): Promise<SystemHealthPayload> {
  requireSupport();
  await waitLatency(420);

  // Variación realista para probar el umbral de API
  rawLatencies = {
    'Base de datos': 42 + Math.floor(Math.random() * 26),
    API: 210 + Math.floor(Math.random() * 145),
    Almacenamiento: 118 + Math.floor(Math.random() * 48),
    'Agente de IA': 380 + Math.floor(Math.random() * 130),
  };
  lastCheckedAt = new Date().toISOString();

  return fetchSystemHealth(range);
}

export async function createIncident(input: {
  title: string;
  service: ServiceName;
  description: string;
  severity: IncidentSeverity;
}): Promise<ServiceIncident> {
  const actor = requireSupport();
  await waitLatency(240);

  const now = new Date().toISOString();
  const incident: ServiceIncident = {
    id: `inc-${String(incidentsStore.length + 1).padStart(3, '0')}`,
    title: input.title.trim(),
    service: input.service,
    description: input.description.trim(),
    severity: input.severity,
    status: 'abierto',
    startedAt: now,
    timeline: [
      {
        id: `itl-${Date.now()}`,
        at: now,
        author: actor.fullName,
        note: 'Incidente registrado por Soporte.',
        statusAfter: 'abierto',
      },
    ],
  };

  incidentsStore.unshift(incident);
  return { ...incident, timeline: [...incident.timeline] };
}

export async function updateIncident(input: {
  id: string;
  note: string;
  status: IncidentStatus;
}): Promise<ServiceIncident> {
  const actor = requireSupport();
  await waitLatency(220);

  const target = incidentsStore.find((i) => i.id === input.id);
  if (!target) {
    throw new ApiError('No se encontró el incidente.', generateSupportCode(), 'INCIDENTE_NO_ENCONTRADO');
  }

  const now = new Date().toISOString();
  target.status = input.status;
  target.timeline.push({
    id: `itl-${Date.now()}`,
    at: now,
    author: actor.fullName,
    note: input.note.trim(),
    statusAfter: input.status,
  });

  if (input.status === 'cerrado' && activeServiceBanner?.incidentId === target.id) {
    activeServiceBanner = null;
    notifyBannerListeners();
  }

  return { ...target, timeline: target.timeline.map((t) => ({ ...t })) };
}

export async function publishServiceBanner(incidentId: string, text: string): Promise<ServiceNoticeBanner> {
  const actor = requireSupport();
  await waitLatency(220);

  const banner: ServiceNoticeBanner = {
    incidentId,
    text: text.trim(),
    publishedAt: new Date().toISOString(),
    publishedBy: actor.fullName,
  };
  activeServiceBanner = banner;
  notifyBannerListeners();

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Aviso de servicio global',
    detail: `Publicado: ${banner.text}`,
    outcome: 'permitido',
  });

  return { ...banner };
}

export async function withdrawServiceBanner(): Promise<void> {
  const actor = requireSupport();
  await waitLatency(180);

  activeServiceBanner = null;
  notifyBannerListeners();

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Aviso de servicio global',
    detail: 'Aviso de servicio retirado.',
    outcome: 'permitido',
  });
}

// ---------- MÉTRICAS DE ATENCIÓN ----------

export interface MetricsPayload {
  range: '7d' | '30d' | '90d';
  byStatus: { label: string; count: number }[];
  avgFirstResponseLabel: string;
  avgResolutionLabel: string;
  reopenedCount: number;
  timelineSeries: { period: string; abiertos: number; resueltos: number }[];
  byCategory: { category: string; count: number }[];
}

export async function fetchSupportMetrics(range: '7d' | '30d' | '90d'): Promise<MetricsPayload> {
  requireSupport();
  await waitLatency(240);

  if (getSimulationMode() === 'empty') {
    return {
      range,
      byStatus: [],
      avgFirstResponseLabel: '—',
      avgResolutionLabel: '—',
      reopenedCount: 0,
      timelineSeries: [],
      byCategory: [],
    };
  }

  if (range === '7d') {
    return {
      range,
      byStatus: [
        { label: 'Abierto', count: 4 },
        { label: 'En curso', count: 4 },
        { label: 'Resuelto', count: 2 },
        { label: 'Cerrado', count: 2 },
      ],
      avgFirstResponseLabel: '3 h 18 min',
      avgResolutionLabel: '1 d 4 h',
      reopenedCount: 1,
      timelineSeries: [
        { period: '16 dic', abiertos: 2, resueltos: 1 },
        { period: '17 dic', abiertos: 3, resueltos: 2 },
        { period: '18 dic', abiertos: 2, resueltos: 3 },
        { period: '19 dic', abiertos: 4, resueltos: 2 },
        { period: '20 dic', abiertos: 3, resueltos: 3 },
        { period: '21 dic', abiertos: 5, resueltos: 4 },
        { period: '22 dic', abiertos: 2, resueltos: 1 },
      ],
      byCategory: [
        { category: 'Acceso y cuenta', count: 4 },
        { category: 'Carga de archivos', count: 3 },
        { category: 'Interfaz y móvil', count: 2 },
        { category: 'Notificaciones', count: 2 },
        { category: 'Rendimiento', count: 1 },
      ],
    };
  }

  if (range === '30d') {
    return {
      range,
      byStatus: [
        { label: 'Abierto', count: 4 },
        { label: 'En curso', count: 4 },
        { label: 'Resuelto', count: 14 },
        { label: 'Cerrado', count: 19 },
      ],
      avgFirstResponseLabel: '3 h 45 min',
      avgResolutionLabel: '1 d 7 h',
      reopenedCount: 3,
      timelineSeries: [
        { period: 'Sem 1', abiertos: 8, resueltos: 6 },
        { period: 'Sem 2', abiertos: 11, resueltos: 10 },
        { period: 'Sem 3', abiertos: 9, resueltos: 11 },
        { period: 'Sem 4', abiertos: 13, resueltos: 12 },
      ],
      byCategory: [
        { category: 'Acceso y cuenta', count: 14 },
        { category: 'Carga de archivos', count: 10 },
        { category: 'Interfaz y móvil', count: 7 },
        { category: 'Notificaciones', count: 6 },
        { category: 'Rendimiento', count: 4 },
      ],
    };
  }

  return {
    range,
    byStatus: [
      { label: 'Abierto', count: 4 },
      { label: 'En curso', count: 4 },
      { label: 'Resuelto', count: 46 },
      { label: 'Cerrado', count: 58 },
    ],
    avgFirstResponseLabel: '4 h 02 min',
    avgResolutionLabel: '1 d 9 h',
    reopenedCount: 7,
    timelineSeries: [
      { period: 'Octubre', abiertos: 34, resueltos: 31 },
      { period: 'Noviembre', abiertos: 39, resueltos: 37 },
      { period: 'Diciembre', abiertos: 39, resueltos: 36 },
    ],
    byCategory: [
      { category: 'Acceso y cuenta', count: 38 },
      { category: 'Carga de archivos', count: 29 },
      { category: 'Interfaz y móvil', count: 18 },
      { category: 'Notificaciones', count: 15 },
      { category: 'Rendimiento', count: 12 },
    ],
  };
}

// ---------- GUÍAS Y NOVEDADES ----------

export interface SupportGuide {
  id: string;
  title: string;
  category: string;
  body: string;
  published: boolean;
  updatedAt: string;
}

export interface SupportNewsAnnouncement {
  changeId: string;
  version: string;
  changeDate: string;
  changeSummary: string;
  announced: boolean;
  announcementText: string;
  announcementDate: string;
}

let guidesStore: SupportGuide[] = [
  {
    id: 'gui-1',
    title: 'Cómo subir un documento con nombre automático',
    category: 'Documentos',
    body: 'Selecciona el proyecto y el requisito obligatorio. Al adjuntar el archivo o enlace https, el sistema genera el nombre PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN.',
    published: true,
    updatedAt: '2026-12-18T12:00:00Z',
  },
  {
    id: 'gui-2',
    title: 'Qué hacer cuando una revisión pide corrección',
    category: 'Revisiones',
    body: 'Abre el requisito marcado con «Corrección pedida», lee el comentario de la Jefa y carga una nueva versión (vN+1) sin borrar el historial anterior.',
    published: true,
    updatedAt: '2026-12-14T15:30:00Z',
  },
  {
    id: 'gui-3',
    title: 'Cómo usar la búsqueda sin tildes desde el celular',
    category: 'Uso móvil',
    body: 'Desde la pestaña Buscar puedes escribir parte del nombre del documento, categoría o etiqueta sin preocuparte por mayúsculas ni acentos.',
    published: false,
    updatedAt: '2026-12-20T09:45:00Z',
  },
];

const newsStateMap = new Map<
  string,
  { announced: boolean; announcementText: string; announcementDate: string }
>();

export async function fetchSupportGuides(): Promise<SupportGuide[]> {
  requireSupport();
  await waitLatency(200);
  if (getSimulationMode() === 'empty') return [];
  return guidesStore.map((g) => ({ ...g }));
}

export async function saveSupportGuide(input: {
  id?: string;
  title: string;
  category: string;
  body: string;
}): Promise<SupportGuide> {
  requireSupport();
  await waitLatency(200);

  if (input.id) {
    const target = guidesStore.find((g) => g.id === input.id);
    if (!target) {
      throw new ApiError('No se encontró la guía.', generateSupportCode(), 'GUIA_NO_ENCONTRADA');
    }
    target.title = input.title.trim();
    target.category = input.category.trim();
    target.body = input.body.trim();
    target.updatedAt = new Date().toISOString();
    return { ...target };
  }

  const created: SupportGuide = {
    id: `gui-${Date.now().toString(36)}`,
    title: input.title.trim(),
    category: input.category.trim(),
    body: input.body.trim(),
    published: false,
    updatedAt: new Date().toISOString(),
  };
  guidesStore.unshift(created);
  return { ...created };
}

export async function toggleGuidePublished(id: string, published: boolean): Promise<SupportGuide> {
  requireSupport();
  await waitLatency(180);

  const target = guidesStore.find((g) => g.id === id);
  if (!target) {
    throw new ApiError('No se encontró la guía.', generateSupportCode(), 'GUIA_NO_ENCONTRADA');
  }
  target.published = published;
  target.updatedAt = new Date().toISOString();
  return { ...target };
}

export async function fetchSupportNews(): Promise<SupportNewsAnnouncement[]> {
  requireSupport();
  await waitLatency(200);
  if (getSimulationMode() === 'empty') return [];

  return SUPPORT_NEWS_FROM_CHANGES.map((change) => {
    const saved = newsStateMap.get(change.id);
    return {
      changeId: change.id,
      version: change.version,
      changeDate: change.date,
      changeSummary: change.summary,
      announced: saved?.announced ?? false,
      announcementText: saved?.announcementText ?? change.summary,
      announcementDate: saved?.announcementDate ?? change.date.slice(0, 10),
    };
  });
}

export async function saveNewsAnnouncement(input: {
  changeId: string;
  announced: boolean;
  announcementText: string;
  announcementDate: string;
}): Promise<void> {
  requireSupport();
  await waitLatency(180);
  newsStateMap.set(input.changeId, {
    announced: input.announced,
    announcementText: input.announcementText.trim(),
    announcementDate: input.announcementDate,
  });
}
