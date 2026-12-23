import { CATALOG_CATEGORIES, CATALOG_DOC_TYPES } from '../config/catalog';
import {
  ApiError,
  DeliverableMode,
  DocumentStatus,
  ProjectKind,
  ProjectStatus,
} from '../types';
import {
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';
import { fetchProjectsList } from './projects';

/**
 * API asíncrona en memoria para C7 — Jefa (/app):
 * Revisión, Categorías y plantillas, Seguimiento y Reportes.
 * Aprobar, rechazar, pedir corrección y cambios al catálogo quedan auditados.
 */

function requireHead() {
  const session = getMemorySession();
  if (!session || session.user.role !== 'HEAD') {
    throw new ApiError(
      'Esta sección está reservada para el rol Jefa.',
      generateSupportCode(),
      'ACCESO_DENEGADO',
    );
  }
  return session.user;
}

// ---------- TIPOS ----------

export interface ReviewVersionEntry {
  version: number;
  systemName: string;
  uploadedAt: string;
  uploadedByName: string;
  status: DocumentStatus;
  reviewNote?: string;
}

export interface ReviewDocumentItem {
  id: string;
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
  fileSizeLabel?: string;
  fileFormat?: string;
  uploadedById: string;
  uploadedByName: string;
  uploadedAt: string;
  waitingDays: number;
  avgReviewHours?: number;
  aiSuggestion: {
    category: string;
    docType: string;
    tags: string[];
    summary: string;
  };
  history: ReviewVersionEntry[];
  reviewNote?: string;
  reviewedByName?: string;
  reviewedAt?: string;
}

export interface NotApplicableProposal {
  id: string;
  projectId: string;
  projectName: string;
  docTypeId: string;
  docTypeName: string;
  categoryCode: string;
  categoryName: string;
  requestedById: string;
  requestedByName: string;
  requestedAt: string;
  reason: string;
  status: 'pendiente' | 'aceptada' | 'rechazada';
  headComment?: string;
}

export interface ReviewQueuePayload {
  pendingDocuments: ReviewDocumentItem[];
  naProposals: NotApplicableProposal[];
  projects: { id: string; name: string }[];
  engineers: { id: string; name: string }[];
}

export interface EngineerNotice {
  id: string;
  recipientId: string;
  recipientName: string;
  message: string;
  createdAt: string;
}

export type MandatoryMode = 'si' | 'no' | 'condicional';
export type ConditionKey = 'has_apis' | 'personal_data';

export interface ManagedCatalogDocType {
  id: string;
  categoryCode: string;
  code: string;
  name: string;
  deliverableMode: DeliverableMode;
  appliesTo: ProjectKind[];
  mandatoryMode: MandatoryMode;
  condition?: ConditionKey;
  archived: boolean;
  uploadedDocsCount: number;
  projectsUsingCount: number;
}

export interface ManagedCatalogCategory {
  code: string;
  name: string;
  shortCode: string;
  description: string;
  appliesTo: ProjectKind[];
  archived: boolean;
  projectsUsingCount: number;
  docTypes: ManagedCatalogDocType[];
}

export interface EngineerTrackingCard {
  id: string;
  fullName: string;
  email: string;
  uploadedCount: number;
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
  avgReviewHours: number;
  assignedProjects: { id: string; name: string }[];
  pendingDocs: {
    id: string;
    projectId: string;
    projectName: string;
    docTypeName: string;
    systemName: string;
    waitingDays: number;
  }[];
}

export interface ReportProjectRow {
  id: string;
  name: string;
  status: ProjectStatus;
  kind: ProjectKind;
  approved: number;
  applicable: number;
  percentage: number;
  startDate: string;
  endDate: string;
}

export interface ReportPayload {
  globalApproved: number;
  globalApplicable: number;
  globalPercentage: number;
  rows: ReportProjectRow[];
  allProjects: { id: string; name: string }[];
}

// ---------- INGENIEROS FICTICIOS PARA CARGA DE REVISIÓN Y SEGUIMIENTO ----------

const TRACKING_ENGINEERS = [
  { id: 'usr-esteban', fullName: 'Esteban Mora', email: 'esteban.mora@ejemplo.test' },
  { id: 'usr-sofia', fullName: 'Sofía Navarro', email: 'sofia.navarro@ejemplo.test' },
  { id: 'usr-tomas', fullName: 'Tomás Herrera', email: 'tomas.herrera@ejemplo.test' },
];

const ENGINEER_PROJECTS_MAP: Record<string, { id: string; name: string }[]> = {
  'usr-esteban': [
    { id: 'prj-citas', name: 'Portal de citas web' },
    { id: 'prj-tablero', name: 'Tablero de indicadores' },
  ],
  'usr-sofia': [
    { id: 'prj-citas', name: 'Portal de citas web' },
    { id: 'prj-autorizaciones', name: 'Mejora del proceso de autorizaciones' },
  ],
  'usr-tomas': [
    { id: 'prj-tablero', name: 'Tablero de indicadores' },
    { id: 'prj-inventario', name: 'App de inventario' },
  ],
};

// ---------- DATOS INICIALES EN MEMORIA ----------

const REFERENCE_NOW_MS = new Date('2026-12-22T10:00:00Z').getTime();

function calcWaitingDays(iso: string): number {
  const diff = REFERENCE_NOW_MS - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / (24 * 60 * 60 * 1000)));
}

let reviewDocumentsStore: ReviewDocumentItem[] = [
  // 8 pendientes de distintos proyectos e ingenieros
  {
    id: 'rev-1',
    projectId: 'prj-inventario',
    projectName: 'App de inventario',
    projectCode: 'INVENT',
    docTypeId: 'dt-02-req',
    docTypeName: 'Documento de requerimientos',
    categoryCode: '02',
    categoryName: 'Levantamiento de requerimientos',
    systemName: 'INVENT_02_REQUERIMIENTOS_2026-12-10_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'requerimientos-bodegas.pdf',
    fileFormat: 'PDF',
    fileSizeLabel: '1.8 MB',
    uploadedById: 'usr-tomas',
    uploadedByName: 'Tomás Herrera',
    uploadedAt: '2026-12-10T11:20:00Z',
    waitingDays: calcWaitingDays('2026-12-10T11:20:00Z'),
    aiSuggestion: {
      category: '02 · Levantamiento de requerimientos',
      docType: 'Documento de requerimientos',
      tags: ['inventario', 'bodegas', 'código-barras', 'offline'],
      summary:
        'Describe el registro de entradas y salidas en almacenes regionales con lectura de código de barras y sincronización diferida.',
    },
    history: [
      {
        version: 1,
        systemName: 'INVENT_02_REQUERIMIENTOS_2026-12-10_v1',
        uploadedAt: '2026-12-10T11:20:00Z',
        uploadedByName: 'Tomás Herrera',
        status: 'pendiente',
      },
    ],
  },
  {
    id: 'rev-2',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-04-mockups',
    docTypeName: 'Mockups',
    categoryCode: '04',
    categoryName: 'Diseño y requisitos técnicos',
    systemName: 'TABLERO_04_MOCKUPS_2026-12-12_v2',
    version: 2,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'enlace',
    resourceLabel: 'Prototipo de vistas ejecutivas',
    resourceUrl: 'https://diseno.ejemplo.test/tablero-indicadores-v2',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-12-12T09:40:00Z',
    waitingDays: calcWaitingDays('2026-12-12T09:40:00Z'),
    aiSuggestion: {
      category: '04 · Diseño y requisitos técnicos',
      docType: 'Mockups',
      tags: ['mockups', 'indicadores', 'móvil', 'filtros'],
      summary:
        'Enlace a pantallas actualizadas con filtros por trimestre, vista compacta para celular y contraste verificado.',
    },
    history: [
      {
        version: 2,
        systemName: 'TABLERO_04_MOCKUPS_2026-12-12_v2',
        uploadedAt: '2026-12-12T09:40:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'pendiente',
      },
      {
        version: 1,
        systemName: 'TABLERO_04_MOCKUPS_2026-12-03_v1',
        uploadedAt: '2026-12-03T14:00:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'rechazado',
        reviewNote: 'Faltaban vistas para pantallas de 360 px y tabla de respaldo.',
      },
    ],
  },
  {
    id: 'rev-3',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-05-inst',
    docTypeName: 'Guía de instalación',
    categoryCode: '05',
    categoryName: 'Desarrollo y código',
    systemName: 'CITAS_05_GUIA_INSTALACION_2026-12-14_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'guia-instalacion-portal-citas.docx',
    fileFormat: 'DOCX',
    fileSizeLabel: '920 KB',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-12-14T16:15:00Z',
    waitingDays: calcWaitingDays('2026-12-14T16:15:00Z'),
    aiSuggestion: {
      category: '05 · Desarrollo y código',
      docType: 'Guía de instalación',
      tags: ['despliegue', 'variables', 'entornos', 'respaldo'],
      summary:
        'Detalla pasos de instalación, variables de entorno requeridas y lista de verificación posterior al despliegue.',
    },
    history: [
      {
        version: 1,
        systemName: 'CITAS_05_GUIA_INSTALACION_2026-12-14_v1',
        uploadedAt: '2026-12-14T16:15:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'pendiente',
      },
    ],
  },
  {
    id: 'rev-4',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-05-apis',
    docTypeName: 'Documentación de APIs',
    categoryCode: '05',
    categoryName: 'Desarrollo y código',
    systemName: 'CITAS_05_DOC_APIS_2026-12-15_v2',
    version: 2,
    status: 'pendiente',
    correctionRequested: true,
    deliverableType: 'enlace',
    resourceLabel: 'Especificación OpenAPI — Portal de citas',
    resourceUrl: 'https://docs.ejemplo.test/citas/openapi-v2',
    uploadedById: 'usr-sofia',
    uploadedByName: 'Sofía Navarro',
    uploadedAt: '2026-12-15T10:30:00Z',
    waitingDays: calcWaitingDays('2026-12-15T10:30:00Z'),
    reviewNote: 'Incluir códigos de error 409 cuando el horario ya esté ocupado.',
    aiSuggestion: {
      category: '05 · Desarrollo y código',
      docType: 'Documentación de APIs',
      tags: ['api', 'rest', 'cancelaciones', 'autenticación'],
      summary:
        'Documenta endpoints de consulta de disponibilidad, alta y cancelación de citas con ejemplos de respuesta.',
    },
    history: [
      {
        version: 2,
        systemName: 'CITAS_05_DOC_APIS_2026-12-15_v2',
        uploadedAt: '2026-12-15T10:30:00Z',
        uploadedByName: 'Sofía Navarro',
        status: 'pendiente',
        reviewNote: 'Corrección pedida: incluir códigos de error 409.',
      },
      {
        version: 1,
        systemName: 'CITAS_05_DOC_APIS_2026-12-08_v1',
        uploadedAt: '2026-12-08T12:00:00Z',
        uploadedByName: 'Sofía Navarro',
        status: 'rechazado',
        reviewNote: 'Faltaba el endpoint de cancelación ciudadana.',
      },
    ],
  },
  {
    id: 'rev-5',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-05-repo',
    docTypeName: 'Enlace al repositorio',
    categoryCode: '05',
    categoryName: 'Desarrollo y código',
    systemName: 'TABLERO_05_REPOSITORIO_2026-12-17_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'enlace',
    resourceLabel: 'Repositorio principal — Tablero',
    resourceUrl: 'https://repo.ejemplo.test/td/tablero-indicadores',
    uploadedById: 'usr-tomas',
    uploadedByName: 'Tomás Herrera',
    uploadedAt: '2026-12-17T08:50:00Z',
    waitingDays: calcWaitingDays('2026-12-17T08:50:00Z'),
    aiSuggestion: {
      category: '05 · Desarrollo y código',
      docType: 'Enlace al repositorio',
      tags: ['repositorio', 'ramas', 'ci', 'protección'],
      summary:
        'Enlace HTTPS al repositorio con rama principal protegida, historial limpio y archivo README actualizado.',
    },
    history: [
      {
        version: 1,
        systemName: 'TABLERO_05_REPOSITORIO_2026-12-17_v1',
        uploadedAt: '2026-12-17T08:50:00Z',
        uploadedByName: 'Tomás Herrera',
        status: 'pendiente',
      },
    ],
  },
  {
    id: 'rev-6',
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
    uploadedById: 'usr-sofia',
    uploadedByName: 'Sofía Navarro',
    uploadedAt: '2026-12-18T13:10:00Z',
    waitingDays: calcWaitingDays('2026-12-18T13:10:00Z'),
    aiSuggestion: {
      category: '08 · Implementación y entrega',
      docType: 'Manual de usuario',
      tags: ['manual', 'autorizaciones', 'firmas', 'tiempos'],
      summary:
        'Guía paso a paso para solicitantes y revisores con diagramas de escalamiento y tiempos máximos.',
    },
    history: [
      {
        version: 1,
        systemName: 'AUTORIZ_08_MANUAL_USUARIO_2026-12-18_v1',
        uploadedAt: '2026-12-18T13:10:00Z',
        uploadedByName: 'Sofía Navarro',
        status: 'pendiente',
      },
    ],
  },
  {
    id: 'rev-7',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-06-seg',
    docTypeName: 'Evaluación de seguridad y privacidad',
    categoryCode: '06',
    categoryName: 'Seguridad',
    systemName: 'CITAS_06_EVAL_SEGURIDAD_2026-12-19_v2',
    version: 2,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'evaluacion-seguridad-citas-v2.pdf',
    fileFormat: 'PDF',
    fileSizeLabel: '1.3 MB',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-12-19T15:00:00Z',
    waitingDays: calcWaitingDays('2026-12-19T15:00:00Z'),
    aiSuggestion: {
      category: '06 · Seguridad',
      docType: 'Evaluación de seguridad y privacidad',
      tags: ['privacidad', 'datos-personales', 'cifrado', 'retención'],
      summary:
        'Actualiza la matriz de riesgos para datos de contacto y añade plazo de retención de registros de cita.',
    },
    history: [
      {
        version: 2,
        systemName: 'CITAS_06_EVAL_SEGURIDAD_2026-12-19_v2',
        uploadedAt: '2026-12-19T15:00:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'pendiente',
      },
      {
        version: 1,
        systemName: 'CITAS_06_EVAL_SEGURIDAD_2026-12-09_v1',
        uploadedAt: '2026-12-09T11:30:00Z',
        uploadedByName: 'Esteban Mora',
        status: 'rechazado',
        reviewNote: 'No se especificaba el periodo de borrado de datos personales.',
      },
    ],
  },
  {
    id: 'rev-8',
    projectId: 'prj-autorizaciones',
    projectName: 'Mejora del proceso de autorizaciones',
    projectCode: 'AUTORIZ',
    docTypeId: 'dt-09-cambios',
    docTypeName: 'Registro de control de cambios',
    categoryCode: '09',
    categoryName: 'Control de cambios y otros',
    systemName: 'AUTORIZ_09_CONTROL_CAMBIOS_2026-12-20_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'control-cambios-autorizaciones.xlsx',
    fileFormat: 'XLSX',
    fileSizeLabel: '410 KB',
    uploadedById: 'usr-sofia',
    uploadedByName: 'Sofía Navarro',
    uploadedAt: '2026-12-20T17:25:00Z',
    waitingDays: calcWaitingDays('2026-12-20T17:25:00Z'),
    aiSuggestion: {
      category: '09 · Control de cambios y otros',
      docType: 'Registro de control de cambios',
      tags: ['cambios', 'bitácora', 'aprobación', 'impacto'],
      summary:
        'Consolida cuatro ajustes menores al flujo de vistos buenos con impacto en tiempo de respuesta y responsables.',
    },
    history: [
      {
        version: 1,
        systemName: 'AUTORIZ_09_CONTROL_CAMBIOS_2026-12-20_v1',
        uploadedAt: '2026-12-20T17:25:00Z',
        uploadedByName: 'Sofía Navarro',
        status: 'pendiente',
      },
    ],
  },

  // Documentos históricos aprobados y rechazados para métricas de Seguimiento
  {
    id: 'his-1',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-01-acta',
    docTypeName: 'Acta de inicio',
    categoryCode: '01',
    categoryName: 'Inicio y planeación',
    systemName: 'CITAS_01_ACTA_INICIO_2026-09-05_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'acta-inicio-citas.pdf',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-09-05T10:00:00Z',
    waitingDays: 0,
    avgReviewHours: 14,
    aiSuggestion: { category: '01 · Inicio y planeación', docType: 'Acta de inicio', tags: ['acta'], summary: 'Acta firmada.' },
    history: [],
    reviewedByName: 'Helena Rojas',
    reviewedAt: '2026-09-06T00:00:00Z',
  },
  {
    id: 'his-2',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-02-req',
    docTypeName: 'Documento de requerimientos',
    categoryCode: '02',
    categoryName: 'Levantamiento de requerimientos',
    systemName: 'CITAS_02_REQUERIMIENTOS_2026-10-02_v2',
    version: 2,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'requerimientos-citas.pdf',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-10-02T09:00:00Z',
    waitingDays: 0,
    avgReviewHours: 22,
    aiSuggestion: { category: '02 · Levantamiento de requerimientos', docType: 'Documento de requerimientos', tags: ['req'], summary: 'Requerimientos aprobados.' },
    history: [],
    reviewedByName: 'Helena Rojas',
    reviewedAt: '2026-10-03T07:00:00Z',
  },
  {
    id: 'his-3',
    projectId: 'prj-autorizaciones',
    projectName: 'Mejora del proceso de autorizaciones',
    projectCode: 'AUTORIZ',
    docTypeId: 'dt-07-plan',
    docTypeName: 'Plan de pruebas',
    categoryCode: '07',
    categoryName: 'Pruebas',
    systemName: 'AUTORIZ_07_PLAN_PRUEBAS_2026-11-04_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'plan-pruebas-autorizaciones.pdf',
    uploadedById: 'usr-sofia',
    uploadedByName: 'Sofía Navarro',
    uploadedAt: '2026-11-04T10:00:00Z',
    waitingDays: 0,
    avgReviewHours: 10,
    aiSuggestion: { category: '07 · Pruebas', docType: 'Plan de pruebas', tags: ['pruebas'], summary: 'Plan aprobado.' },
    history: [],
    reviewedByName: 'Helena Rojas',
    reviewedAt: '2026-11-04T20:00:00Z',
  },
  {
    id: 'his-4',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-04-arq',
    docTypeName: 'Diseño técnico o diagrama de flujo',
    categoryCode: '04',
    categoryName: 'Diseño y requisitos técnicos',
    systemName: 'TABLERO_04_DISENO_TECNICO_2026-12-08_v1',
    version: 1,
    status: 'rechazado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'diagrama-tablero.pdf',
    uploadedById: 'usr-tomas',
    uploadedByName: 'Tomás Herrera',
    uploadedAt: '2026-12-08T13:00:00Z',
    waitingDays: 0,
    avgReviewHours: 18,
    aiSuggestion: { category: '04 · Diseño y requisitos técnicos', docType: 'Diseño técnico o diagrama de flujo', tags: ['arquitectura'], summary: 'Diagrama rechazado.' },
    history: [],
    reviewNote: 'Especificar la periodicidad de actualización de las métricas.',
    reviewedByName: 'Helena Rojas',
    reviewedAt: '2026-12-09T07:00:00Z',
  },
  {
    id: 'his-5',
    projectId: 'prj-inventario',
    projectName: 'App de inventario',
    projectCode: 'INVENT',
    docTypeId: 'dt-01-plan',
    docTypeName: 'Plan de proyecto',
    categoryCode: '01',
    categoryName: 'Inicio y planeación',
    systemName: 'INVENT_01_PLAN_PROYECTO_2026-07-12_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'plan-inventario.pdf',
    uploadedById: 'usr-tomas',
    uploadedByName: 'Tomás Herrera',
    uploadedAt: '2026-07-12T11:00:00Z',
    waitingDays: 0,
    avgReviewHours: 26,
    aiSuggestion: { category: '01 · Inicio y planeación', docType: 'Plan de proyecto', tags: ['plan'], summary: 'Plan inicial.' },
    history: [],
    reviewedByName: 'Helena Rojas',
    reviewedAt: '2026-07-13T13:00:00Z',
  },
];

let naProposalsStore: NotApplicableProposal[] = [
  {
    id: 'nap-1',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    docTypeId: 'dt-09-cambios',
    docTypeName: 'Registro de control de cambios',
    categoryCode: '09',
    categoryName: 'Control de cambios y otros',
    requestedById: 'usr-esteban',
    requestedByName: 'Esteban Mora',
    requestedAt: '2026-12-19T12:00:00Z',
    reason: 'El alcance original no ha tenido modificaciones desde el acta de inicio firmada.',
    status: 'pendiente',
  },
  {
    id: 'nap-2',
    projectId: 'prj-inventario',
    projectName: 'App de inventario',
    docTypeId: 'dt-07-evid',
    docTypeName: 'Evidencia de pruebas',
    categoryCode: '07',
    categoryName: 'Pruebas',
    requestedById: 'usr-tomas',
    requestedByName: 'Tomás Herrera',
    requestedAt: '2026-12-20T09:15:00Z',
    reason: 'Proyecto en pausa antes de iniciar la fase de pruebas en bodegas regionales.',
    status: 'pendiente',
  },
];

const engineerNoticesStore: EngineerNotice[] = [];

// ---------- CATÁLOGO MUTABLE ----------

const UPLOADED_COUNTS_SEED: Record<string, number> = {
  'dt-01-acta': 4,
  'dt-01-plan': 4,
  'dt-02-req': 4,
  'dt-03-minuta': 3,
  'dt-04-mockups': 3,
  'dt-04-arq': 3,
  'dt-05-repo': 2,
  'dt-05-inst': 1,
  'dt-05-apis': 1,
  'dt-06-seg': 1,
  'dt-07-plan': 2,
  'dt-07-evid': 1,
  'dt-08-manual': 1,
  'dt-08-acta': 0,
  'dt-09-cambios': 1,
};

let catalogCategoriesStore: ManagedCatalogCategory[] = CATALOG_CATEGORIES.map((cat) => {
  const projectsUsingCount = cat.appliesTo.includes('proceso') ? 4 : 3;
  const docTypes: ManagedCatalogDocType[] = CATALOG_DOC_TYPES.filter(
    (dt) => dt.categoryCode === cat.code,
  ).map((dt) => ({
    id: dt.id,
    categoryCode: dt.categoryCode,
    code: dt.code,
    name: dt.name,
    deliverableMode: dt.deliverableMode,
    appliesTo: [...dt.appliesTo],
    mandatoryMode: dt.requiresApis || dt.requiresPersonalData ? 'condicional' : dt.mandatory ? 'si' : 'no',
    condition: dt.requiresApis
      ? 'has_apis'
      : dt.requiresPersonalData
        ? 'personal_data'
        : undefined,
    archived: false,
    uploadedDocsCount: UPLOADED_COUNTS_SEED[dt.id] ?? 0,
    projectsUsingCount: dt.requiresApis ? 1 : dt.requiresPersonalData ? 1 : projectsUsingCount,
  }));

  return {
    code: cat.code,
    name: cat.name,
    shortCode: cat.shortCode,
    description: cat.description,
    appliesTo: [...cat.appliesTo],
    archived: false,
    projectsUsingCount,
    docTypes,
  };
});

// ---------- ENDPOINTS: REVISIÓN ----------

export async function fetchReviewQueue(): Promise<ReviewQueuePayload> {
  requireHead();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return {
      pendingDocuments: [],
      naProposals: [],
      projects: [],
      engineers: [],
    };
  }

  const pendingDocuments = reviewDocumentsStore
    .filter((d) => d.status === 'pendiente')
    .sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime())
    .map((d) => ({ ...d, history: [...d.history], aiSuggestion: { ...d.aiSuggestion, tags: [...d.aiSuggestion.tags] } }));

  const naProposals = naProposalsStore
    .filter((p) => p.status === 'pendiente')
    .sort((a, b) => new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime())
    .map((p) => ({ ...p }));

  const projectsMap = new Map<string, string>();
  const engineersMap = new Map<string, string>();
  for (const doc of pendingDocuments) {
    projectsMap.set(doc.projectId, doc.projectName);
    engineersMap.set(doc.uploadedById, doc.uploadedByName);
  }

  return {
    pendingDocuments,
    naProposals,
    projects: Array.from(projectsMap, ([id, name]) => ({ id, name })),
    engineers: Array.from(engineersMap, ([id, name]) => ({ id, name })),
  };
}

export async function approveReviewDocument(docId: string): Promise<void> {
  const actor = requireHead();
  await waitLatency(200);

  const doc = reviewDocumentsStore.find((d) => d.id === docId);
  if (!doc) {
    throw new ApiError('No se encontró el documento.', generateSupportCode(), 'DOC_NO_ENCONTRADO');
  }
  doc.status = 'aprobado';
  doc.correctionRequested = false;
  doc.reviewedByName = actor.fullName;
  doc.reviewedAt = new Date().toISOString();
  doc.avgReviewHours = Math.max(2, doc.waitingDays * 12);

  if (doc.history[0]) {
    doc.history[0].status = 'aprobado';
  }

  engineerNoticesStore.unshift({
    id: `en-${Date.now().toString(36)}`,
    recipientId: doc.uploadedById,
    recipientName: doc.uploadedByName,
    message: `Aprobado: ${doc.systemName}.`,
    createdAt: new Date().toISOString(),
  });

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Aprobó documento',
    category: 'otro',
    target: doc.systemName,
    detail: `Aprobado en ${doc.projectName}.`,
    outcome: 'permitido',
  });
}

export async function requestDocumentCorrection(docId: string, comment: string): Promise<void> {
  const actor = requireHead();
  await waitLatency(200);

  const trimmed = comment.trim();
  if (trimmed.length < 5) {
    throw new ApiError('Escribe un comentario de al menos 5 caracteres.', generateSupportCode(), 'COMENTARIO_REQUERIDO');
  }

  const doc = reviewDocumentsStore.find((d) => d.id === docId);
  if (!doc) {
    throw new ApiError('No se encontró el documento.', generateSupportCode(), 'DOC_NO_ENCONTRADO');
  }
  doc.correctionRequested = true;
  doc.reviewNote = trimmed;
  if (doc.history[0]) {
    doc.history[0].reviewNote = `Corrección pedida: ${trimmed}`;
  }

  engineerNoticesStore.unshift({
    id: `en-${Date.now().toString(36)}`,
    recipientId: doc.uploadedById,
    recipientName: doc.uploadedByName,
    message: `Corrección pedida en ${doc.systemName}: ${trimmed}`,
    createdAt: new Date().toISOString(),
  });

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Pidió corrección',
    category: 'otro',
    target: doc.systemName,
    detail: `Motivo: ${trimmed}`,
    outcome: 'permitido',
  });
}

export async function rejectReviewDocument(docId: string, reason: string): Promise<void> {
  const actor = requireHead();
  await waitLatency(200);

  const trimmed = reason.trim();
  if (trimmed.length < 5) {
    throw new ApiError('Escribe un motivo de al menos 5 caracteres.', generateSupportCode(), 'MOTIVO_REQUERIDO');
  }

  const doc = reviewDocumentsStore.find((d) => d.id === docId);
  if (!doc) {
    throw new ApiError('No se encontró el documento.', generateSupportCode(), 'DOC_NO_ENCONTRADO');
  }
  doc.status = 'rechazado';
  doc.correctionRequested = false;
  doc.reviewNote = trimmed;
  doc.reviewedByName = actor.fullName;
  doc.reviewedAt = new Date().toISOString();
  doc.avgReviewHours = Math.max(2, doc.waitingDays * 12);

  if (doc.history[0]) {
    doc.history[0].status = 'rechazado';
    doc.history[0].reviewNote = trimmed;
  }

  engineerNoticesStore.unshift({
    id: `en-${Date.now().toString(36)}`,
    recipientId: doc.uploadedById,
    recipientName: doc.uploadedByName,
    message: `Rechazado ${doc.systemName}: ${trimmed}`,
    createdAt: new Date().toISOString(),
  });

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Rechazó documento',
    category: 'otro',
    target: doc.systemName,
    detail: `Motivo: ${trimmed}`,
    outcome: 'permitido',
  });
}

export async function resolveNotApplicableProposal(
  proposalId: string,
  decision: 'aceptada' | 'rechazada',
  comment?: string,
): Promise<void> {
  const actor = requireHead();
  await waitLatency(200);

  const prop = naProposalsStore.find((p) => p.id === proposalId);
  if (!prop) {
    throw new ApiError('No se encontró la solicitud.', generateSupportCode(), 'SOLICITUD_NO_ENCONTRADA');
  }
  if (decision === 'rechazada' && (!comment || comment.trim().length < 5)) {
    throw new ApiError('Indica un comentario de al menos 5 caracteres para rechazar.', generateSupportCode(), 'COMENTARIO_REQUERIDO');
  }

  prop.status = decision;
  prop.headComment = comment?.trim();

  engineerNoticesStore.unshift({
    id: `en-${Date.now().toString(36)}`,
    recipientId: prop.requestedById,
    recipientName: prop.requestedByName,
    message:
      decision === 'aceptada'
        ? `Solicitud "No aplica" aceptada para ${prop.docTypeName} (${prop.projectName}).`
        : `Solicitud "No aplica" rechazada para ${prop.docTypeName}: ${prop.headComment}`,
    createdAt: new Date().toISOString(),
  });

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: decision === 'aceptada' ? 'Aceptó No aplica' : 'Rechazó No aplica',
    category: 'otro',
    target: `${prop.projectName} · ${prop.docTypeName}`,
    detail: prop.headComment ? `Comentario: ${prop.headComment}` : prop.reason,
    outcome: 'permitido',
  });
}

// ---------- ENDPOINTS: CATEGORÍAS Y PLANTILLAS ----------

export async function fetchCatalog(): Promise<ManagedCatalogCategory[]> {
  requireHead();
  await waitLatency(200);
  if (getSimulationMode() === 'empty') {
    return [];
  }
  return catalogCategoriesStore.map((c) => ({
    ...c,
    appliesTo: [...c.appliesTo],
    docTypes: c.docTypes.map((dt) => ({ ...dt, appliesTo: [...dt.appliesTo] })),
  }));
}

export async function createCatalogCategory(input: {
  name: string;
  shortCode: string;
  description: string;
  appliesTo: ProjectKind[];
}): Promise<void> {
  const actor = requireHead();
  await waitLatency(200);

  const nextNum = String(catalogCategoriesStore.length + 1).padStart(2, '0');
  catalogCategoriesStore.push({
    code: nextNum,
    name: input.name.trim(),
    shortCode: input.shortCode.trim().toUpperCase().slice(0, 5),
    description: input.description.trim(),
    appliesTo: input.appliesTo,
    archived: false,
    projectsUsingCount: 0,
    docTypes: [],
  });

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: `Catálogo · ${nextNum} ${input.name.trim()}`,
    detail: 'Nueva categoría creada para proyectos futuros.',
    outcome: 'permitido',
  });
}

export async function updateCatalogCategory(
  code: string,
  input: { name: string; description: string },
): Promise<void> {
  const actor = requireHead();
  await waitLatency(180);

  const cat = catalogCategoriesStore.find((c) => c.code === code);
  if (!cat) return;
  cat.name = input.name.trim();
  cat.description = input.description.trim();

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: `Catálogo · ${cat.code} ${cat.name}`,
    detail: 'Categoría renombrada (afecta proyectos nuevos).',
    outcome: 'permitido',
  });
}

export async function toggleArchiveCatalogCategory(code: string): Promise<void> {
  const actor = requireHead();
  await waitLatency(180);

  const cat = catalogCategoriesStore.find((c) => c.code === code);
  if (!cat) return;
  cat.archived = !cat.archived;

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: `Catálogo · ${cat.code} ${cat.name}`,
    detail: cat.archived ? 'Categoría archivada.' : 'Categoría restaurada.',
    outcome: 'permitido',
  });
}

export async function saveCatalogDocType(input: {
  id?: string;
  categoryCode: string;
  name: string;
  mandatoryMode: MandatoryMode;
  condition?: ConditionKey;
  deliverableMode: DeliverableMode;
}): Promise<void> {
  const actor = requireHead();
  await waitLatency(200);

  const cat = catalogCategoriesStore.find((c) => c.code === input.categoryCode);
  if (!cat) {
    throw new ApiError('No se encontró la categoría.', generateSupportCode(), 'CAT_NO_ENCONTRADA');
  }

  const normalizedCode = input.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .slice(0, 18);

  if (input.id) {
    const dt = cat.docTypes.find((d) => d.id === input.id);
    if (!dt) return;
    dt.name = input.name.trim();
    dt.mandatoryMode = input.mandatoryMode;
    dt.condition = input.mandatoryMode === 'condicional' ? input.condition : undefined;
    dt.deliverableMode = input.deliverableMode;

    appendAuditEntry({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'Cambió configuración',
      category: 'cambio_configuracion',
      target: `Tipo · ${dt.name}`,
      detail: `Editado en categoría ${cat.code} (afecta proyectos nuevos).`,
      outcome: 'permitido',
    });
    return;
  }

  const created: ManagedCatalogDocType = {
    id: `dt-${Date.now().toString(36)}`,
    categoryCode: cat.code,
    code: normalizedCode || 'DOCUMENTO',
    name: input.name.trim(),
    deliverableMode: input.deliverableMode,
    appliesTo: [...cat.appliesTo],
    mandatoryMode: input.mandatoryMode,
    condition: input.mandatoryMode === 'condicional' ? input.condition : undefined,
    archived: false,
    uploadedDocsCount: 0,
    projectsUsingCount: 0,
  };
  cat.docTypes.push(created);

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: `Tipo · ${created.name}`,
    detail: `Creado en categoría ${cat.code} (afecta proyectos nuevos).`,
    outcome: 'permitido',
  });
}

export async function toggleArchiveCatalogDocType(
  categoryCode: string,
  docTypeId: string,
): Promise<void> {
  const actor = requireHead();
  await waitLatency(180);

  const cat = catalogCategoriesStore.find((c) => c.code === categoryCode);
  const dt = cat?.docTypes.find((d) => d.id === docTypeId);
  if (!cat || !dt) return;
  dt.archived = !dt.archived;

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: `Tipo · ${dt.name}`,
    detail: dt.archived
      ? 'Archivado (se conserva historial de proyectos existentes).'
      : 'Restaurado en el catálogo.',
    outcome: 'permitido',
  });
}

// ---------- ENDPOINTS: SEGUIMIENTO ----------

export interface TrackingPayload {
  engineers: EngineerTrackingCard[];
  projects: { id: string; name: string }[];
}

export async function fetchEngineerTracking(): Promise<TrackingPayload> {
  requireHead();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return { engineers: [], projects: [] };
  }

  const allProjectsMap = new Map<string, string>();
  const cards: EngineerTrackingCard[] = TRACKING_ENGINEERS.map((eng) => {
    const docs = reviewDocumentsStore.filter((d) => d.uploadedById === eng.id);
    const approved = docs.filter((d) => d.status === 'aprobado');
    const rejected = docs.filter((d) => d.status === 'rechazado');
    const pending = docs.filter((d) => d.status === 'pendiente');

    const reviewedWithHours = docs.filter((d) => typeof d.avgReviewHours === 'number');
    const avgReviewHours =
      reviewedWithHours.length > 0
        ? Math.round(
            reviewedWithHours.reduce((sum, d) => sum + (d.avgReviewHours ?? 0), 0) /
              reviewedWithHours.length,
          )
        : 0;

    const assignedProjects = ENGINEER_PROJECTS_MAP[eng.id] ?? [];
    for (const p of assignedProjects) {
      allProjectsMap.set(p.id, p.name);
    }

    return {
      id: eng.id,
      fullName: eng.fullName,
      email: eng.email,
      uploadedCount: docs.length,
      approvedCount: approved.length,
      rejectedCount: rejected.length,
      pendingCount: pending.length,
      avgReviewHours,
      assignedProjects,
      pendingDocs: pending
        .sort((a, b) => b.waitingDays - a.waitingDays)
        .map((d) => ({
          id: d.id,
          projectId: d.projectId,
          projectName: d.projectName,
          docTypeName: d.docTypeName,
          systemName: d.systemName,
          waitingDays: d.waitingDays,
        })),
    };
  });

  // Orden por carga pendiente (mayor primero)
  cards.sort((a, b) => b.pendingCount - a.pendingCount || a.fullName.localeCompare(b.fullName));

  return {
    engineers: cards,
    projects: Array.from(allProjectsMap, ([id, name]) => ({ id, name })),
  };
}

// ---------- ENDPOINTS: REPORTES ----------

export async function fetchHeadReports(params: {
  startDate: string;
  endDate: string;
  projectId: string;
}): Promise<ReportPayload> {
  requireHead();
  const summaries = await fetchProjectsList();

  if (getSimulationMode() === 'empty' || summaries.length === 0) {
    return {
      globalApproved: 0,
      globalApplicable: 0,
      globalPercentage: 0,
      rows: [],
      allProjects: [],
    };
  }

  const allProjects = summaries.map((s) => ({ id: s.project.id, name: s.project.name }));

  const filtered = summaries.filter((s) => {
    if (params.projectId !== 'global' && s.project.id !== params.projectId) return false;
    if (params.startDate && s.project.endDate < params.startDate) return false;
    if (params.endDate && s.project.startDate > params.endDate) return false;
    return true;
  });

  let globalApproved = 0;
  let globalApplicable = 0;
  const rows: ReportProjectRow[] = filtered.map((s) => {
    globalApproved += s.progress.approved;
    globalApplicable += s.progress.applicable;
    return {
      id: s.project.id,
      name: s.project.name,
      status: s.project.status,
      kind: s.project.kind,
      approved: s.progress.approved,
      applicable: s.progress.applicable,
      percentage: s.progress.percentage,
      startDate: s.project.startDate,
      endDate: s.project.endDate,
    };
  });

  rows.sort((a, b) => b.percentage - a.percentage || a.name.localeCompare(b.name));

  return {
    globalApproved,
    globalApplicable,
    globalPercentage:
      globalApplicable > 0 ? Math.floor((globalApproved / globalApplicable) * 100) : 0,
    rows,
    allProjects,
  };
}
