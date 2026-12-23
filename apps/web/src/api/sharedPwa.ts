import { CATALOG_CATEGORIES, CATALOG_DOC_TYPES } from '../config/catalog';
import {
  ApiError,
  DocumentStatus,
  Role,
  TicketStatus,
} from '../types';
import { normalizeText } from '../utils/format';
import {
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';

/**
 * API asíncrona en memoria para C9 — Pantallas compartidas PWA (/app):
 * Detalle de documento, Buscar, Avisos, Reportar problema / Mis tickets, Guías y novedades.
 */

function requirePwaUser() {
  const session = getMemorySession();
  if (!session || (session.user.role !== 'HEAD' && session.user.role !== 'ENGINEER')) {
    throw new ApiError(
      'Esta sección está disponible solo dentro de la app operativa (/app).',
      generateSupportCode(),
      'FORBIDDEN_403',
    );
  }
  return session.user;
}

// ---------- TIPOS ----------

export type TimelineEventType =
  | 'subido'
  | 'correccion_pedida'
  | 'respondido'
  | 'aprobado'
  | 'rechazado'
  | 'retirado';

export interface DocumentTimelineEvent {
  id: string;
  type: TimelineEventType;
  authorName: string;
  authorRoleLabel: string;
  timestamp: string;
  comment?: string;
}

export interface DocumentVersionRow {
  version: number;
  systemName: string;
  uploadedAt: string;
  uploadedByName: string;
  status: DocumentStatus;
  isCurrent: boolean;
}

export interface SharedDocumentRecord {
  id: string;
  aliases?: string[];
  projectId: string;
  projectName: string;
  projectCode: string;
  docTypeId: string;
  docTypeName: string;
  categoryCode: string;
  categoryName: string;
  systemName: string;
  version: number;
  status: DocumentStatus;
  correctionRequested: boolean;
  deliverableType: 'archivo' | 'enlace';
  resourceLabel: string;
  resourceUrl?: string;
  fileFormat?: string;
  fileSizeLabel?: string;
  ownerId: string;
  ownerName: string;
  assignedUserIds: string[];
  uploadedAt: string;
  lastActionAt: string;
  tags: string[];
  summary: string;
  notesText: string;
  reviewNote?: string;
  aiSuggestion: {
    category: string;
    docType: string;
    tags: string[];
    summary: string;
  };
  timeline: DocumentTimelineEvent[];
  versions: DocumentVersionRow[];
}

export type NoticeKind =
  | 'correccion_pedida'
  | 'aprobado'
  | 'rechazado'
  | 'na_resuelta'
  | 'nuevo_por_revisar'
  | 'propuesta_na'
  | 'respuesta_correccion'
  | 'servicio'
  | 'novedad';

export interface SharedNotice {
  id: string;
  audience: Role | 'BOTH';
  kind: NoticeKind;
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
  to: string;
}

export type ProblemCategory = 'Ingreso' | 'Documentos' | 'Avance' | 'Avisos' | 'Otro';

export interface PublicTicketReply {
  id: string;
  authorName: string;
  createdAt: string;
  body: string;
}

export interface UserSupportTicket {
  id: string;
  code: string;
  requesterId: string;
  title: string;
  description: string;
  category: ProblemCategory;
  status: TicketStatus;
  screenContext: string;
  roleContext: string;
  supportCode: string;
  createdAt: string;
  updatedAt: string;
  publicReplies: PublicTicketReply[];
}

export interface GuideArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  steps: string[];
  updatedAt: string;
}

export interface ReleaseNewsItem {
  id: string;
  version: string;
  date: string;
  title: string;
  description: string;
}

// ---------- DATOS EN MEMORIA ----------

let sharedDocumentsStore: SharedDocumentRecord[] = [
  {
    id: 'doc-c8-seg',
    aliases: ['edoc-c8-rej', 'doc-c10', 'rev-7'],
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-06-seg',
    docTypeName: 'Evaluación de seguridad y privacidad',
    categoryCode: '06',
    categoryName: 'Seguridad',
    systemName: 'CITAS_06_EVAL_SEGURIDAD_2026-12-18_v1',
    version: 1,
    status: 'rechazado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'evaluacion-seguridad-citas-v1.pdf',
    fileFormat: 'PDF',
    fileSizeLabel: '1.3 MB',
    ownerId: 'usr-esteban',
    ownerName: 'Esteban Mora',
    assignedUserIds: ['usr-esteban'],
    uploadedAt: '2026-12-18T14:20:00Z',
    lastActionAt: '2026-12-20T16:45:00Z',
    tags: ['seguridad', 'privacidad', 'datos-personales'],
    summary: 'Evaluación inicial de riesgos para tratamiento de datos de contacto en el portal ciudadano.',
    notesText: 'Priorizar la corrección antes de la revisión de enero.',
    reviewNote: 'Falta el alcance de las pruebas de integración',
    aiSuggestion: {
      category: '06 · Seguridad',
      docType: 'Evaluación de seguridad y privacidad',
      tags: ['seguridad', 'privacidad', 'retención'],
      summary: 'Matriz de riesgos y controles de acceso para el registro de citas con datos personales.',
    },
    timeline: [
      {
        id: 'tl-1',
        type: 'rechazado',
        authorName: 'Helena Rojas',
        authorRoleLabel: 'Jefa',
        timestamp: '2026-12-20T16:45:00Z',
        comment: 'Falta el alcance de las pruebas de integración',
      },
      {
        id: 'tl-2',
        type: 'subido',
        authorName: 'Esteban Mora',
        authorRoleLabel: 'Ingeniero',
        timestamp: '2026-12-18T14:20:00Z',
        comment: 'Carga inicial de evaluación de seguridad.',
      },
    ],
    versions: [
      {
        version: 1,
        systemName: 'CITAS_06_EVAL_SEGURIDAD_2026-12-18_v1',
        uploadedAt: '2026-12-18T14:20:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'rechazado',
        isCurrent: true,
      },
    ],
  },
  {
    id: 'doc-t5-mockups',
    aliases: ['edoc-t5-corr', 'doc-t5', 'rev-2'],
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-04-mockups',
    docTypeName: 'Mockups',
    categoryCode: '04',
    categoryName: 'Diseño y requisitos técnicos',
    systemName: 'TABLERO_04_MOCKUPS_2026-12-19_v2',
    version: 2,
    status: 'pendiente',
    correctionRequested: true,
    deliverableType: 'enlace',
    resourceLabel: 'Prototipo Tablero v2',
    resourceUrl: 'https://diseno.ejemplo.test/tablero-v2',
    ownerId: 'usr-esteban',
    ownerName: 'Esteban Mora',
    assignedUserIds: ['usr-esteban'],
    uploadedAt: '2026-12-19T10:15:00Z',
    lastActionAt: '2026-12-21T11:15:00Z',
    tags: ['mockups', 'contraste', 'móvil'],
    summary: 'Pantallas ejecutivas de indicadores trimestrales adaptadas a celular de 360 px.',
    notesText: 'Revisar contraste en barra inferior móvil.',
    reviewNote: 'Ajustar contraste de la barra móvil en 360 px y agregar estado vacío.',
    aiSuggestion: {
      category: '04 · Diseño y requisitos técnicos',
      docType: 'Mockups',
      tags: ['mockups', 'ui', 'accesibilidad'],
      summary: 'Enlace al prototipo actualizado con filtros por trimestre y resumen de metas.',
    },
    timeline: [
      {
        id: 'tl-m1',
        type: 'correccion_pedida',
        authorName: 'Helena Rojas',
        authorRoleLabel: 'Jefa',
        timestamp: '2026-12-21T11:15:00Z',
        comment: 'Ajustar contraste de la barra móvil en 360 px y agregar estado vacío.',
      },
      {
        id: 'tl-m2',
        type: 'subido',
        authorName: 'Esteban Mora',
        authorRoleLabel: 'Ingeniero',
        timestamp: '2026-12-19T10:15:00Z',
      },
    ],
    versions: [
      {
        version: 2,
        systemName: 'TABLERO_04_MOCKUPS_2026-12-19_v2',
        uploadedAt: '2026-12-19T10:15:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'pendiente',
        isCurrent: true,
      },
      {
        version: 1,
        systemName: 'TABLERO_04_MOCKUPS_2026-12-03_v1',
        uploadedAt: '2026-12-03T14:00:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'rechazado',
        isCurrent: false,
      },
    ],
  },
  {
    id: 'doc-t6-repo',
    aliases: ['edoc-t6-pend', 'rev-5'],
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-05-repo',
    docTypeName: 'Enlace al repositorio',
    categoryCode: '05',
    categoryName: 'Desarrollo y código',
    systemName: 'TABLERO_05_REPOSITORIO_2026-12-21_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'enlace',
    resourceLabel: 'Repositorio principal — Tablero',
    resourceUrl: 'https://repo.ejemplo.test/td/tablero-indicadores',
    ownerId: 'usr-esteban',
    ownerName: 'Esteban Mora',
    assignedUserIds: ['usr-esteban'],
    uploadedAt: '2026-12-21T17:40:00Z',
    lastActionAt: '2026-12-21T17:40:00Z',
    tags: ['repositorio', 'codigo', 'ramas'],
    summary: 'Enlace HTTPS al repositorio oficial con rama principal protegida.',
    notesText: 'Pendiente de revisión por la Jefa.',
    aiSuggestion: {
      category: '05 · Desarrollo y código',
      docType: 'Enlace al repositorio',
      tags: ['git', 'repositorio', 'ci'],
      summary: 'Repositorio de código con pruebas automatizadas e instrucciones de arranque.',
    },
    timeline: [
      {
        id: 'tl-r1',
        type: 'subido',
        authorName: 'Esteban Mora',
        authorRoleLabel: 'Ingeniero',
        timestamp: '2026-12-21T17:40:00Z',
      },
    ],
    versions: [
      {
        version: 1,
        systemName: 'TABLERO_05_REPOSITORIO_2026-12-21_v1',
        uploadedAt: '2026-12-21T17:40:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'pendiente',
        isCurrent: true,
      },
    ],
  },
  {
    id: 'doc-c7-repo',
    aliases: ['edoc-c7', 'doc-c7'],
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-05-repo',
    docTypeName: 'Enlace al repositorio',
    categoryCode: '05',
    categoryName: 'Desarrollo y código',
    systemName: 'CITAS_05_REPOSITORIO_2026-11-10_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'enlace',
    resourceLabel: 'Repositorio Portal de citas',
    resourceUrl: 'https://repo.ejemplo.test/td/portal-citas',
    ownerId: 'usr-esteban',
    ownerName: 'Esteban Mora',
    assignedUserIds: ['usr-esteban'],
    uploadedAt: '2026-11-10T09:00:00Z',
    lastActionAt: '2026-11-11T08:45:00Z',
    tags: ['repositorio', 'codigo'],
    summary: 'Repositorio principal del Portal de citas web con integración continua.',
    notesText: 'Cuenta para el avance global.',
    aiSuggestion: {
      category: '05 · Desarrollo y código',
      docType: 'Enlace al repositorio',
      tags: ['repositorio', 'https'],
      summary: 'Enlace verificado al repositorio institucional.',
    },
    timeline: [
      {
        id: 'tl-cr1',
        type: 'aprobado',
        authorName: 'Helena Rojas',
        authorRoleLabel: 'Jefa',
        timestamp: '2026-11-11T08:45:00Z',
      },
      {
        id: 'tl-cr2',
        type: 'subido',
        authorName: 'Esteban Mora',
        authorRoleLabel: 'Ingeniero',
        timestamp: '2026-11-10T09:00:00Z',
      },
    ],
    versions: [
      {
        version: 1,
        systemName: 'CITAS_05_REPOSITORIO_2026-11-10_v1',
        uploadedAt: '2026-11-10T09:00:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'aprobado',
        isCurrent: true,
      },
    ],
  },
  // Documento de proyecto ajeno (para verificar 403 en Ingeniero y visibilidad en Jefa)
  {
    id: 'doc-a9-manual',
    aliases: ['doc-a9', 'rev-6'],
    projectId: 'prj-autorizaciones',
    projectName: 'Mejora del proceso de autorizaciones',
    projectCode: 'AUTORIZ',
    docTypeId: 'dt-08-manual',
    docTypeName: 'Manual de usuario',
    categoryCode: '08',
    categoryName: 'Implementación y entrega',
    systemName: 'AUTORIZ_08_MANUAL_USUARIO_2026-12-18_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'manual-autorizaciones-2026.pdf',
    fileFormat: 'PDF',
    fileSizeLabel: '2.4 MB',
    ownerId: 'usr-sofia',
    ownerName: 'Sofía Navarro',
    assignedUserIds: ['usr-sofia'],
    uploadedAt: '2026-12-18T13:10:00Z',
    lastActionAt: '2026-12-18T13:10:00Z',
    tags: ['manual', 'autorizaciones', 'firmas'],
    summary: 'Guía paso a paso para solicitantes y revisores del flujo interno de autorizaciones.',
    notesText: 'Incluye diagramas de escalamiento.',
    aiSuggestion: {
      category: '08 · Implementación y entrega',
      docType: 'Manual de usuario',
      tags: ['manual', 'capacitación'],
      summary: 'Documento operativo con ejemplos de aprobación y tiempos máximos.',
    },
    timeline: [
      {
        id: 'tl-a1',
        type: 'subido',
        authorName: 'Sofía Navarro',
        authorRoleLabel: 'Ingeniero',
        timestamp: '2026-12-18T13:10:00Z',
      },
    ],
    versions: [
      {
        version: 1,
        systemName: 'AUTORIZ_08_MANUAL_USUARIO_2026-12-18_v1',
        uploadedAt: '2026-12-18T13:10:00Z',
        uploadedByName: 'Sofía Navarro',
        status: 'pendiente',
        isCurrent: true,
      },
    ],
  },
];

let sharedNoticesStore: SharedNotice[] = [
  // Ingeniero
  {
    id: 'sn-1',
    audience: 'ENGINEER',
    kind: 'correccion_pedida',
    title: 'Corrección pedida en Mockups',
    detail: 'Tablero de indicadores — Ajustar contraste de la barra móvil en 360 px.',
    createdAt: '2026-12-21T11:15:00Z',
    read: false,
    to: '/app/documentos/doc-t5-mockups',
  },
  {
    id: 'sn-2',
    audience: 'ENGINEER',
    kind: 'rechazado',
    title: 'Documento rechazado: Evaluación de seguridad',
    detail: 'Portal de citas web — Falta el alcance de las pruebas de integración.',
    createdAt: '2026-12-20T16:45:00Z',
    read: false,
    to: '/app/documentos/doc-c8-seg',
  },
  {
    id: 'sn-3',
    audience: 'ENGINEER',
    kind: 'na_resuelta',
    title: 'Propuesta "No aplica" resuelta',
    detail: 'Plan de pruebas en Portal de citas web fue marcado como No aplica.',
    createdAt: '2026-11-15T10:00:00Z',
    read: true,
    to: '/app/proyectos/prj-citas',
  },
  {
    id: 'sn-4',
    audience: 'ENGINEER',
    kind: 'aprobado',
    title: 'Documento aprobado: Enlace al repositorio',
    detail: 'Portal de citas web — Versión 1 aprobada por Helena Rojas.',
    createdAt: '2026-11-11T08:45:00Z',
    read: true,
    to: '/app/documentos/doc-c7-repo',
  },
  // Jefa
  {
    id: 'sn-5',
    audience: 'HEAD',
    kind: 'nuevo_por_revisar',
    title: 'Documento nuevo por revisar',
    detail: 'Enlace al repositorio en Tablero de indicadores (subido por Esteban Mora).',
    createdAt: '2026-12-21T17:40:00Z',
    read: false,
    to: '/app/documentos/doc-t6-repo',
  },
  {
    id: 'sn-6',
    audience: 'HEAD',
    kind: 'propuesta_na',
    title: 'Nueva propuesta de "No aplica"',
    detail: 'Registro de control de cambios en Portal de citas web.',
    createdAt: '2026-12-19T12:00:00Z',
    read: false,
    to: '/app/revision',
  },
  {
    id: 'sn-7',
    audience: 'HEAD',
    kind: 'respuesta_correccion',
    title: 'Respuesta a una corrección',
    detail: 'Esteban Mora actualizó Mockups en Tablero de indicadores.',
    createdAt: '2026-12-20T09:15:00Z',
    read: true,
    to: '/app/documentos/doc-t5-mockups',
  },
  // Ambos
  {
    id: 'sn-8',
    audience: 'BOTH',
    kind: 'novedad',
    title: 'Novedad: Búsqueda unificada en nombre, etiquetas y notas',
    detail: 'Ahora puedes filtrar también por rango de fechas desde Buscar.',
    createdAt: '2026-12-18T08:00:00Z',
    read: true,
    to: '/app/guias',
  },
  {
    id: 'sn-9',
    audience: 'BOTH',
    kind: 'servicio',
    title: 'Aviso de servicio: Mantenimiento programado',
    detail: 'Domingo 27 dic de 02:00 a 02:30 (sin pérdida de documentos).',
    createdAt: '2026-12-17T18:00:00Z',
    read: true,
    to: '/app/guias',
  },
];

let userTicketsStore: UserSupportTicket[] = [
  {
    id: 'ut-1',
    code: 'TCK-2041',
    requesterId: 'usr-esteban',
    title: 'Error al cargar archivo PDF de 18 MB desde móvil',
    description: 'Al seleccionar un archivo mayor al límite muestra error pero quiero confirmar el tamaño máximo.',
    category: 'Documentos',
    status: 'en_curso',
    screenContext: '/app/subir',
    roleContext: 'Ingeniero',
    supportCode: 'SUP-A1B-2C3',
    createdAt: '2026-12-21T14:10:00Z',
    updatedAt: '2026-12-22T08:40:00Z',
    publicReplies: [
      {
        id: 'rep-1',
        authorName: 'Mateo Gil (Soporte)',
        createdAt: '2026-12-22T08:40:00Z',
        body: 'El límite actual por archivo es 15 MB. Te recomendamos comprimir el PDF o dividirlo antes de volver a subirlo.',
      },
    ],
  },
  {
    id: 'ut-2',
    code: 'TCK-2038',
    requesterId: 'usr-helena',
    title: 'Confirmar filtro de reportes por trimestre',
    description: 'No veo si las fechas incluyen proyectos en pausa.',
    category: 'Avance',
    status: 'resuelto',
    screenContext: '/app/reportes',
    roleContext: 'Jefa',
    supportCode: 'SUP-D4E-5F6',
    createdAt: '2026-12-18T11:00:00Z',
    updatedAt: '2026-12-19T09:20:00Z',
    publicReplies: [
      {
        id: 'rep-2',
        authorName: 'Mateo Gil (Soporte)',
        createdAt: '2026-12-19T09:20:00Z',
        body: 'Los reportes muestran todos los proyectos dentro del rango y distinguen claramente los proyectos en pausa.',
      },
    ],
  },
];

const GUIDES_DATA: GuideArticle[] = [
  {
    id: 'g-1',
    title: 'Cómo se genera el nombre de cada documento',
    category: 'Documentos',
    summary: 'Regla estándar para evitar duplicados y ordenar versiones automáticamente.',
    steps: [
      'El sistema arma el nombre con el formato PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN.',
      'Cada vez que subes una corrección del mismo tipo, aumenta el número vN.',
      'Solo la versión vigente aprobada suma al avance del proyecto.',
    ],
    updatedAt: '2026-12-15T10:00:00Z',
  },
  {
    id: 'g-2',
    title: 'Qué hacer cuando te piden una corrección',
    category: 'Revisión',
    summary: 'Pasos para responder a la observación de la Jefa sin perder el historial.',
    steps: [
      'Abre el documento desde «Qué sigue» o desde Avisos.',
      'Lee el comentario en la parte superior y en la línea de tiempo.',
      'Usa «Responder corrección» para dejar contexto o «Subir nueva versión» para cargar el archivo actualizado.',
    ],
    updatedAt: '2026-12-18T12:30:00Z',
  },
  {
    id: 'g-3',
    title: 'Cómo proponer que un documento no aplica',
    category: 'Avance',
    summary: 'Cuándo y cómo solicitar la exclusión justificada de un requisito obligatorio.',
    steps: [
      'En el detalle del proyecto, abre la pestaña Resumen.',
      'Toca «Proponer No aplica» junto al documento faltante.',
      'Escribe un motivo claro. El requisito solo sale del cálculo cuando la Jefa acepta la propuesta.',
    ],
    updatedAt: '2026-12-12T09:00:00Z',
  },
  {
    id: 'g-4',
    title: 'Tipos de archivo y enlaces permitidos',
    category: 'Subida',
    summary: 'Formatos aceptados y requisitos de seguridad para enlaces externos.',
    steps: [
      'Se aceptan archivos PDF, DOCX, XLSX, PPTX, PNG y JPG de hasta 15 MB.',
      'Para repositorios o prototipos se aceptan únicamente enlaces que inicien con https://.',
      'No incluyas contraseñas ni datos personales sensibles en nombres o descripciones.',
    ],
    updatedAt: '2026-12-20T08:15:00Z',
  },
];

const NEWS_DATA: ReleaseNewsItem[] = [
  {
    id: 'nw-1',
    version: 'v2.4.0',
    date: '2026-12-20T09:00:00Z',
    title: 'Búsqueda unificada y detalle completo de versiones',
    description:
      'Ahora puedes buscar por nombre, etiquetas, resumen y notas sin distinguir tildes, además de revisar la línea de tiempo con fecha y hora exacta.',
  },
  {
    id: 'nw-2',
    version: 'v2.3.1',
    date: '2026-12-10T15:00:00Z',
    title: 'Mejoras de contraste y objetivos táctiles móviles',
    description:
      'Todos los botones y enlaces principales en celular mantienen al menos 44 px de altura para facilitar su uso con una mano.',
  },
  {
    id: 'nw-3',
    version: 'v2.3.0',
    date: '2026-11-28T11:00:00Z',
    title: 'Sugerencias de metadatos asistidas por IA',
    description:
      'Al subir un archivo o enlace, el agente propone categoría, tipo, etiquetas y resumen. Siempre tienes la decisión final antes de enviar.',
  },
];

// ---------- ENDPOINTS: DETALLE DE DOCUMENTO ----------

export async function fetchSharedDocument(id: string): Promise<SharedDocumentRecord> {
  const user = requirePwaUser();
  await waitLatency(200);

  const doc = sharedDocumentsStore.find(
    (d) => d.id === id || (d.aliases && d.aliases.includes(id)),
  );
  if (!doc) {
    throw new ApiError(
      'No se encontró el documento solicitado.',
      generateSupportCode(),
      'DOC_NO_ENCONTRADO',
    );
  }

  // Dueño o Jefa únicamente; otros reciben 403
  if (user.role === 'ENGINEER' && doc.ownerId !== user.id && !doc.assignedUserIds.includes(user.id)) {
    throw new ApiError(
      'No tienes permiso para ver este documento (403).',
      generateSupportCode(),
      'FORBIDDEN_403',
    );
  }

  return {
    ...doc,
    timeline: [...doc.timeline].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    ),
    versions: [...doc.versions].sort((a, b) => b.version - a.version),
  };
}

export async function respondToCorrection(docId: string, comment: string): Promise<SharedDocumentRecord> {
  const user = requirePwaUser();
  await waitLatency(200);
  const doc = sharedDocumentsStore.find((d) => d.id === docId);
  if (!doc || (user.role === 'ENGINEER' && doc.ownerId !== user.id)) {
    throw new ApiError('No puedes responder este documento.', generateSupportCode(), 'FORBIDDEN_403');
  }
  const now = new Date().toISOString();
  doc.correctionRequested = false;
  doc.lastActionAt = now;
  doc.timeline.unshift({
    id: `tl-${Date.now().toString(36)}`,
    type: 'respondido',
    authorName: user.fullName,
    authorRoleLabel: 'Ingeniero',
    timestamp: now,
    comment: comment.trim(),
  });
  sharedNoticesStore.unshift({
    id: `sn-${Date.now().toString(36)}`,
    audience: 'HEAD',
    kind: 'respuesta_correccion',
    title: `Respuesta a corrección en ${doc.docTypeName}`,
    detail: `${user.fullName}: ${comment.trim()}`,
    createdAt: now,
    read: false,
    to: `/app/documentos/${doc.id}`,
  });
  return fetchSharedDocument(doc.id);
}

export async function withdrawPendingDocument(docId: string): Promise<SharedDocumentRecord> {
  const user = requirePwaUser();
  await waitLatency(200);
  const doc = sharedDocumentsStore.find((d) => d.id === docId);
  if (!doc || user.role !== 'ENGINEER' || doc.ownerId !== user.id || doc.status !== 'pendiente') {
    throw new ApiError('Solo el dueño puede retirar un documento Pendiente.', generateSupportCode(), 'ACCION_INVALIDA');
  }
  const now = new Date().toISOString();
  doc.status = 'rechazado';
  doc.correctionRequested = false;
  doc.reviewNote = 'Documento retirado por el autor.';
  doc.lastActionAt = now;
  if (doc.versions[0]) doc.versions[0].status = 'rechazado';
  doc.timeline.unshift({
    id: `tl-${Date.now().toString(36)}`,
    type: 'retirado',
    authorName: user.fullName,
    authorRoleLabel: 'Ingeniero',
    timestamp: now,
    comment: 'Retirado por el dueño mientras estaba Pendiente.',
  });
  return fetchSharedDocument(doc.id);
}

export async function headDecideDocument(
  docId: string,
  decision: 'aprobado' | 'correccion_pedida' | 'rechazado',
  comment?: string,
): Promise<SharedDocumentRecord> {
  const user = requirePwaUser();
  if (user.role !== 'HEAD') {
    throw new ApiError('Solo la Jefa puede aprobar, pedir corrección o rechazar.', generateSupportCode(), 'FORBIDDEN_403');
  }
  await waitLatency(200);
  const doc = sharedDocumentsStore.find((d) => d.id === docId);
  if (!doc) {
    throw new ApiError('Documento no encontrado.', generateSupportCode(), 'DOC_NO_ENCONTRADO');
  }
  const now = new Date().toISOString();
  doc.lastActionAt = now;

  if (decision === 'aprobado') {
    doc.status = 'aprobado';
    doc.correctionRequested = false;
    if (doc.versions[0]) doc.versions[0].status = 'aprobado';
    doc.timeline.unshift({
      id: `tl-${Date.now().toString(36)}`,
      type: 'aprobado',
      authorName: user.fullName,
      authorRoleLabel: 'Jefa',
      timestamp: now,
    });
    sharedNoticesStore.unshift({
      id: `sn-${Date.now().toString(36)}`,
      audience: 'ENGINEER',
      kind: 'aprobado',
      title: `Documento aprobado: ${doc.docTypeName}`,
      detail: `${doc.projectName} · Versión ${doc.version}.`,
      createdAt: now,
      read: false,
      to: `/app/documentos/${doc.id}`,
    });
  } else if (decision === 'correccion_pedida') {
    doc.status = 'pendiente';
    doc.correctionRequested = true;
    doc.reviewNote = comment?.trim();
    doc.timeline.unshift({
      id: `tl-${Date.now().toString(36)}`,
      type: 'correccion_pedida',
      authorName: user.fullName,
      authorRoleLabel: 'Jefa',
      timestamp: now,
      comment: comment?.trim(),
    });
    sharedNoticesStore.unshift({
      id: `sn-${Date.now().toString(36)}`,
      audience: 'ENGINEER',
      kind: 'correccion_pedida',
      title: `Corrección pedida: ${doc.docTypeName}`,
      detail: comment?.trim() ?? '',
      createdAt: now,
      read: false,
      to: `/app/documentos/${doc.id}`,
    });
  } else {
    doc.status = 'rechazado';
    doc.correctionRequested = false;
    doc.reviewNote = comment?.trim();
    if (doc.versions[0]) doc.versions[0].status = 'rechazado';
    doc.timeline.unshift({
      id: `tl-${Date.now().toString(36)}`,
      type: 'rechazado',
      authorName: user.fullName,
      authorRoleLabel: 'Jefa',
      timestamp: now,
      comment: comment?.trim(),
    });
    sharedNoticesStore.unshift({
      id: `sn-${Date.now().toString(36)}`,
      audience: 'ENGINEER',
      kind: 'rechazado',
      title: `Documento rechazado: ${doc.docTypeName}`,
      detail: comment?.trim() ?? '',
      createdAt: now,
      read: false,
      to: `/app/documentos/${doc.id}`,
    });
  }

  appendAuditEntry({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action:
      decision === 'aprobado'
        ? 'Aprobó documento'
        : decision === 'correccion_pedida'
          ? 'Pidió corrección'
          : 'Rechazó documento',
    category: 'otro',
    target: doc.systemName,
    detail: comment?.trim(),
    outcome: 'permitido',
  });

  return fetchSharedDocument(doc.id);
}

// ---------- ENDPOINTS: BUSCAR ----------

export interface SearchFilters {
  query: string;
  projectId: string;
  categoryCode: string;
  docTypeId: string;
  status: 'todos' | DocumentStatus;
  engineerId: string;
  startDate: string;
  endDate: string;
}

export interface SearchResultRow {
  id: string;
  systemName: string;
  docTypeName: string;
  projectName: string;
  status: DocumentStatus;
  version: number;
  uploadedAt: string;
  ownerName: string;
  snippet: string;
}

export async function searchSharedDocuments(filters: SearchFilters): Promise<{
  results: SearchResultRow[];
  projects: { id: string; name: string }[];
  categories: typeof CATALOG_CATEGORIES;
  docTypes: typeof CATALOG_DOC_TYPES;
  engineers: { id: string; name: string }[];
}> {
  const user = requirePwaUser();
  await waitLatency(200);

  const visibleDocs =
    user.role === 'HEAD'
      ? sharedDocumentsStore
      : sharedDocumentsStore.filter((d) => d.ownerId === user.id || d.assignedUserIds.includes(user.id));

  const projectsMap = new Map<string, string>();
  const engineersMap = new Map<string, string>();
  for (const d of visibleDocs) {
    projectsMap.set(d.projectId, d.projectName);
    engineersMap.set(d.ownerId, d.ownerName);
  }

  if (getSimulationMode() === 'empty') {
    return {
      results: [],
      projects: Array.from(projectsMap, ([id, name]) => ({ id, name })),
      categories: CATALOG_CATEGORIES,
      docTypes: CATALOG_DOC_TYPES,
      engineers: Array.from(engineersMap, ([id, name]) => ({ id, name })),
    };
  }

  const q = normalizeText(filters.query);

  const results: SearchResultRow[] = visibleDocs
    .filter((d) => {
      if (filters.projectId !== 'todos' && d.projectId !== filters.projectId) return false;
      if (filters.categoryCode !== 'todas' && d.categoryCode !== filters.categoryCode) return false;
      if (filters.docTypeId !== 'todos' && d.docTypeId !== filters.docTypeId) return false;
      if (filters.status !== 'todos' && d.status !== filters.status) return false;
      if (user.role === 'HEAD' && filters.engineerId !== 'todos' && d.ownerId !== filters.engineerId) {
        return false;
      }
      const datePart = d.uploadedAt.slice(0, 10);
      if (filters.startDate && datePart < filters.startDate) return false;
      if (filters.endDate && datePart > filters.endDate) return false;

      if (!q) return true;
      const haystack = normalizeText(
        `${d.systemName} ${d.docTypeName} ${d.tags.join(' ')} ${d.summary} ${d.notesText}`,
      );
      return haystack.includes(q);
    })
    .map((d) => {
      let snippet = d.summary;
      if (q) {
        if (normalizeText(d.notesText).includes(q)) snippet = `Nota: ${d.notesText}`;
        else if (normalizeText(d.tags.join(' ')).includes(q)) snippet = `Etiquetas: ${d.tags.join(', ')}`;
        else if (normalizeText(d.systemName).includes(q)) snippet = `Nombre: ${d.systemName}`;
      }
      return {
        id: d.id,
        systemName: d.systemName,
        docTypeName: d.docTypeName,
        projectName: d.projectName,
        status: d.status,
        version: d.version,
        uploadedAt: d.uploadedAt,
        ownerName: d.ownerName,
        snippet,
      };
    });

  return {
    results,
    projects: Array.from(projectsMap, ([id, name]) => ({ id, name })),
    categories: CATALOG_CATEGORIES,
    docTypes: CATALOG_DOC_TYPES,
    engineers: Array.from(engineersMap, ([id, name]) => ({ id, name })),
  };
}

// ---------- ENDPOINTS: AVISOS ----------

export async function fetchSharedNotices(): Promise<SharedNotice[]> {
  const user = requirePwaUser();
  await waitLatency(180);
  if (getSimulationMode() === 'empty') return [];

  return sharedNoticesStore
    .filter((n) => n.audience === 'BOTH' || n.audience === user.role)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((n) => ({ ...n }));
}

export async function markNoticeRead(id: string): Promise<void> {
  requirePwaUser();
  await waitLatency(120);
  const target = sharedNoticesStore.find((n) => n.id === id);
  if (target) target.read = true;
}

export async function markAllNoticesRead(): Promise<void> {
  const user = requirePwaUser();
  await waitLatency(160);
  for (const n of sharedNoticesStore) {
    if (n.audience === 'BOTH' || n.audience === user.role) {
      n.read = true;
    }
  }
}

// ---------- ENDPOINTS: REPORTAR PROBLEMA & MIS TICKETS ----------

export async function fetchMyTickets(): Promise<UserSupportTicket[]> {
  const user = requirePwaUser();
  await waitLatency(200);
  if (getSimulationMode() === 'empty') return [];

  return userTicketsStore
    .filter((t) => t.requesterId === user.id)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((t) => ({ ...t, publicReplies: [...t.publicReplies] }));
}

export async function createUserSupportTicket(input: {
  title: string;
  description: string;
  category: ProblemCategory;
  screenContext: string;
  supportCode: string;
}): Promise<UserSupportTicket> {
  const user = requirePwaUser();
  await waitLatency(220);

  const now = new Date().toISOString();
  const code = `TCK-${2042 + userTicketsStore.length}`;
  const created: UserSupportTicket = {
    id: `ut-${Date.now().toString(36)}`,
    code,
    requesterId: user.id,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    status: 'abierto',
    screenContext: input.screenContext,
    roleContext: user.role === 'HEAD' ? 'Jefa' : 'Ingeniero',
    supportCode: input.supportCode,
    createdAt: now,
    updatedAt: now,
    publicReplies: [],
  };
  userTicketsStore.unshift(created);
  return { ...created };
}

// ---------- ENDPOINTS: GUÍAS Y NOVEDADES ----------

export async function fetchGuidesAndNews(): Promise<{
  guides: GuideArticle[];
  news: ReleaseNewsItem[];
}> {
  requirePwaUser();
  await waitLatency(180);
  if (getSimulationMode() === 'empty') {
    return { guides: [], news: [] };
  }
  return {
    guides: GUIDES_DATA.map((g) => ({ ...g, steps: [...g.steps] })),
    news: NEWS_DATA.map((n) => ({ ...n })),
  };
}
