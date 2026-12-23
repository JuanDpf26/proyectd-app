import {
  CATALOG_CATEGORIES,
  CATALOG_DOC_TYPES,
  buildDocumentSystemName,
  getMandatoryDocTypesForProject,
} from '../config/catalog';
import {
  ApiError,
  DeliverableMode,
  DocumentStatus,
  ProjectKind,
  ProjectStatus,
  RequirementStatus,
} from '../types';
import {
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';

/**
 * API asíncrona en memoria para C8 — Ingeniero (/app).
 * Solo expone proyectos donde el ingeniero está asignado y solo permite editar sus propias notas.
 * Todas las acciones incluyen marcas de tiempo ISO y quedan registradas en auditoría.
 */

export const ALLOWED_FILE_EXTENSIONS = ['PDF', 'DOCX', 'XLSX', 'PPTX', 'PNG', 'JPG'] as const;
export const MAX_FILE_SIZE_MB = 15;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

function requireEngineer() {
  const session = getMemorySession();
  if (!session || session.user.role !== 'ENGINEER') {
    throw new ApiError(
      'Esta sección está reservada para el rol Ingeniero.',
      generateSupportCode(),
      'ACCESO_DENEGADO',
    );
  }
  return session.user;
}

// ---------- TIPOS ----------

export interface EngineerProject {
  id: string;
  code: string;
  name: string;
  description: string;
  kind: ProjectKind;
  status: ProjectStatus;
  hasApis: boolean;
  handlesPersonalData: boolean;
  startDate: string;
  endDate: string;
  ownerName: string;
  assignedUserIds: string[];
  updatedAt: string;
}

export interface EngineerRequirement {
  docTypeId: string;
  categoryCode: string;
  categoryName: string;
  docTypeName: string;
  docTypeCode: string;
  deliverableMode: DeliverableMode;
  conditionalLabel?: string;
  status: RequirementStatus;
  notApplicableReason?: string;
  rejectionReason?: string;
  correctionReason?: string;
  lastActionAt?: string;
}

export interface EngineerDocument {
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
  tags: string[];
  summary: string;
  reviewNote?: string;
  uploadedById: string;
  uploadedByName: string;
  uploadedAt: string;
  lastActionAt: string;
}

export interface EngineerNote {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  body: string;
}

export interface EngineerNoticeItem {
  id: string;
  title: string;
  createdAt: string;
  read: boolean;
  to: string;
}

export interface EngineerCategoryProgress {
  code: string;
  name: string;
  approved: number;
  applicable: number;
  percentage: number;
  allNotApplicable?: boolean;
  hasPendingOrRejected?: boolean;
  lastActionLabel?: string;
  lastActionBy?: string;
  lastActionAt?: string;
}

export interface EngineerProjectActivitySummary {
  label: string;
  by: string;
  at: string;
}

export interface EngineerProjectProgress {
  approved: number;
  applicable: number;
  percentage: number;
  lastActivity?: EngineerProjectActivitySummary;
  byCategory: EngineerCategoryProgress[];
}

export interface EngineerActionItem {
  docId: string;
  projectId: string;
  projectName: string;
  categoryCode: string;
  docTypeId: string;
  docTypeName: string;
  systemName: string;
  kind: 'rechazado' | 'correccion_pedida';
  reason: string;
  actionAt: string;
}

export interface EngineerMissingItem {
  projectId: string;
  projectName: string;
  categoryCode: string;
  categoryName: string;
  docTypeId: string;
  docTypeName: string;
  deliverableMode: DeliverableMode;
  updatedAt: string;
}

export interface EngineerProjectCard {
  project: EngineerProject;
  progress: EngineerProjectProgress;
}

export interface EngineerActionLog {
  id: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface EngineerHomePayload {
  actionRequired: EngineerActionItem[];
  missingMandatory: EngineerMissingItem[];
  pendingDocs: EngineerDocument[];
  projects: EngineerProjectCard[];
  notices: EngineerNoticeItem[];
  unreadNoticesCount: number;
  recentActions: EngineerActionLog[];
}

export interface EngineerProjectDetailPayload {
  project: EngineerProject;
  progress: EngineerProjectProgress;
  requirements: EngineerRequirement[];
  documents: EngineerDocument[];
  notes: EngineerNote[];
}

export interface AgentSuggestionResult {
  categoryCode: string;
  docTypeId: string;
  tags: string[];
  summary: string;
  systemNamePreview: string;
  analyzedAt: string;
}

export interface UploadDocumentInput {
  projectId: string;
  categoryCode: string;
  docTypeId: string;
  deliverableType: 'archivo' | 'enlace';
  resourceLabel: string;
  resourceUrl?: string;
  tags: string[];
  summary: string;
}

// ---------- DATOS INICIALES EN MEMORIA ----------

const engineerProjectsStore: EngineerProject[] = [
  {
    id: 'prj-citas',
    code: 'CITAS',
    name: 'Portal de citas web',
    description: 'Plataforma web para agendar y reprogramar citas ciudadanas con integración vía APIs.',
    kind: 'software',
    status: 'activo',
    hasApis: true,
    handlesPersonalData: true,
    startDate: '2026-09-01',
    endDate: '2027-02-28',
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-esteban'],
    updatedAt: '2026-12-22T08:35:00Z',
  },
  {
    id: 'prj-tablero',
    code: 'TABLERO',
    name: 'Tablero de indicadores',
    description: 'Visualización ejecutiva de indicadores operativos trimestrales sin datos personales.',
    kind: 'software',
    status: 'activo',
    hasApis: false,
    handlesPersonalData: false,
    startDate: '2026-10-15',
    endDate: '2027-03-31',
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-esteban'],
    updatedAt: '2026-12-21T17:40:00Z',
  },
  // Proyectos ajenos (Esteban NO debe verlos nunca)
  {
    id: 'prj-autorizaciones',
    code: 'AUTORIZ',
    name: 'Mejora del proceso de autorizaciones',
    description: 'Proyecto asignado a otro equipo.',
    kind: 'proceso',
    status: 'activo',
    hasApis: false,
    handlesPersonalData: false,
    startDate: '2026-08-20',
    endDate: '2027-01-30',
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-sofia'],
    updatedAt: '2026-12-20T11:45:00Z',
  },
  {
    id: 'prj-inventario',
    code: 'INVENT',
    name: 'App de inventario',
    description: 'Proyecto en pausa asignado a otro ingeniero.',
    kind: 'software',
    status: 'en_pausa',
    hasApis: false,
    handlesPersonalData: false,
    startDate: '2026-07-01',
    endDate: '2027-04-15',
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-tomas'],
    updatedAt: '2026-11-12T10:00:00Z',
  },
];

// Etiquetas visibles ajustadas para reflejar nombres completos pedidos
function resolveDocTypeDisplayName(docTypeId: string, fallback: string): string {
  if (docTypeId === 'dt-05-inst') return 'Guía de instalación y configuración';
  return fallback;
}

const naRequirements = new Map<string, { reason: string; updatedAt: string }>([
  ['prj-citas::dt-07-plan', { reason: 'Cubierto por plan maestro de QA del trimestre.', updatedAt: '2026-11-15T10:00:00Z' }],
  ['prj-citas::dt-07-evid', { reason: 'Se adjunta evidencia consolidada en acta final.', updatedAt: '2026-11-15T10:05:00Z' }],
  ['prj-citas::dt-09-cambios', { reason: 'Sin solicitudes de cambio en esta fase.', updatedAt: '2026-11-18T14:20:00Z' }],
  ['prj-tablero::dt-07-plan', { reason: 'Tablero de solo lectura validado con usuarios clave.', updatedAt: '2026-11-20T09:10:00Z' }],
  ['prj-tablero::dt-07-evid', { reason: 'Validación registrada en minuta de revisión.', updatedAt: '2026-11-20T09:15:00Z' }],
  ['prj-tablero::dt-09-cambios', { reason: 'Alcance cerrado sin cambios aprobados.', updatedAt: '2026-11-21T16:00:00Z' }],
]);

let engineerDocsStore: EngineerDocument[] = [
  // Portal de citas web — Aprobados (7)
  {
    id: 'edoc-c1',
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
    tags: ['acta', 'inicio'],
    summary: 'Acta de inicio firmada por las áreas involucradas.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-09-05T10:00:00Z',
    lastActionAt: '2026-09-06T12:10:00Z',
  },
  {
    id: 'edoc-c2',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-01-plan',
    docTypeName: 'Plan de proyecto',
    categoryCode: '01',
    categoryName: 'Inicio y planeación',
    systemName: 'CITAS_01_PLAN_PROYECTO_2026-09-18_v2',
    version: 2,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'plan-proyecto-citas-v2.pdf',
    tags: ['cronograma', 'hitos'],
    summary: 'Cronograma actualizado con entregables trimestrales.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-09-18T11:30:00Z',
    lastActionAt: '2026-09-19T09:40:00Z',
  },
  {
    id: 'edoc-c3',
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
    resourceLabel: 'requerimientos-citas.docx',
    tags: ['funcionales', 'citas'],
    summary: 'Especificación de reservas, cancelaciones y recordatorios.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-10-02T09:15:00Z',
    lastActionAt: '2026-10-03T15:00:00Z',
  },
  {
    id: 'edoc-c4',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-03-minuta',
    docTypeName: 'Minuta de arranque',
    categoryCode: '03',
    categoryName: 'Reuniones',
    systemName: 'CITAS_03_MINUTA_ARRANQUE_2026-09-10_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'minuta-arranque-citas.pdf',
    tags: ['minuta', 'acuerdos'],
    summary: 'Acuerdos de sesión de arranque con el área operativa.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-09-10T16:00:00Z',
    lastActionAt: '2026-09-11T10:12:00Z',
  },
  {
    id: 'edoc-c5',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-04-mockups',
    docTypeName: 'Mockups',
    categoryCode: '04',
    categoryName: 'Diseño y requisitos técnicos',
    systemName: 'CITAS_04_MOCKUPS_2026-10-25_v3',
    version: 3,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'enlace',
    resourceLabel: 'Prototipo Portal de citas v3',
    resourceUrl: 'https://diseno.ejemplo.test/citas-v3',
    tags: ['mockups', 'ux', 'móvil'],
    summary: 'Pantallas responsivas de agenda y reprogramación.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-10-25T14:20:00Z',
    lastActionAt: '2026-10-26T11:30:00Z',
  },
  {
    id: 'edoc-c6',
    projectId: 'prj-citas',
    projectName: 'Portal de citas web',
    projectCode: 'CITAS',
    docTypeId: 'dt-04-arq',
    docTypeName: 'Diseño técnico o diagrama de flujo',
    categoryCode: '04',
    categoryName: 'Diseño y requisitos técnicos',
    systemName: 'CITAS_04_DISENO_TECNICO_2026-11-01_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'arquitectura-portal-citas.pdf',
    tags: ['arquitectura', 'flujo'],
    summary: 'Diagrama de componentes y flujo de confirmación.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-11-01T12:00:00Z',
    lastActionAt: '2026-11-02T17:05:00Z',
  },
  {
    id: 'edoc-c7',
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
    tags: ['repositorio', 'codigo'],
    summary: 'Enlace HTTPS al repositorio oficial con ramas protegidas.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-11-10T09:00:00Z',
    lastActionAt: '2026-11-11T08:45:00Z',
  },

  // RECHAZADO exacto pedido en C8
  {
    id: 'edoc-c8-rej',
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
    tags: ['seguridad', 'privacidad', 'datos-personales'],
    summary: 'Evaluación inicial de riesgos para el tratamiento de datos de contacto.',
    reviewNote: 'Falta el alcance de las pruebas de integración',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-12-18T14:20:00Z',
    lastActionAt: '2026-12-20T16:45:00Z',
  },

  // Tablero de indicadores — Aprobados (4)
  {
    id: 'edoc-t1',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-01-acta',
    docTypeName: 'Acta de inicio',
    categoryCode: '01',
    categoryName: 'Inicio y planeación',
    systemName: 'TABLERO_01_ACTA_INICIO_2026-10-18_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'acta-tablero.pdf',
    tags: ['acta'],
    summary: 'Acta firmada del Tablero de indicadores.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-10-18T10:00:00Z',
    lastActionAt: '2026-10-19T12:00:00Z',
  },
  {
    id: 'edoc-t2',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-01-plan',
    docTypeName: 'Plan de proyecto',
    categoryCode: '01',
    categoryName: 'Inicio y planeación',
    systemName: 'TABLERO_01_PLAN_PROYECTO_2026-10-22_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'plan-tablero.pdf',
    tags: ['plan'],
    summary: 'Plan de trabajo y fechas de entrega.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-10-22T12:00:00Z',
    lastActionAt: '2026-10-23T14:15:00Z',
  },
  {
    id: 'edoc-t3',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-02-req',
    docTypeName: 'Documento de requerimientos',
    categoryCode: '02',
    categoryName: 'Levantamiento de requerimientos',
    systemName: 'TABLERO_02_REQUERIMIENTOS_2026-11-02_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'requerimientos-tablero.docx',
    tags: ['requerimientos', 'indicadores'],
    summary: 'Definición de métricas ejecutivas y filtros por periodo.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-11-02T09:00:00Z',
    lastActionAt: '2026-11-03T11:25:00Z',
  },
  {
    id: 'edoc-t4',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-03-minuta',
    docTypeName: 'Minuta de arranque',
    categoryCode: '03',
    categoryName: 'Reuniones',
    systemName: 'TABLERO_03_MINUTA_ARRANQUE_2026-10-20_v1',
    version: 1,
    status: 'aprobado',
    correctionRequested: false,
    deliverableType: 'archivo',
    resourceLabel: 'minuta-tablero.pdf',
    tags: ['minuta'],
    summary: 'Acuerdos iniciales de fuentes de información.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-10-20T16:30:00Z',
    lastActionAt: '2026-10-21T09:10:00Z',
  },

  // CORRECCIÓN PEDIDA (1)
  {
    id: 'edoc-t5-corr',
    projectId: 'prj-tablero',
    projectName: 'Tablero de indicadores',
    projectCode: 'TABLERO',
    docTypeId: 'dt-04-mockups',
    docTypeName: 'Mockups',
    categoryCode: '04',
    categoryName: 'Diseño y requisitos técnicos',
    systemName: 'TABLERO_04_MOCKUPS_2026-12-19_v1',
    version: 1,
    status: 'pendiente',
    correctionRequested: true,
    deliverableType: 'enlace',
    resourceLabel: 'Prototipo Tablero v1',
    resourceUrl: 'https://diseno.ejemplo.test/tablero-v1',
    tags: ['mockups', 'contraste'],
    summary: 'Vistas ejecutivas de indicadores para escritorio y celular.',
    reviewNote: 'Ajustar contraste de la barra móvil en 360 px y agregar estado vacío.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-12-19T10:15:00Z',
    lastActionAt: '2026-12-21T11:15:00Z',
  },

  // PENDIENTE DE REVISIÓN (1)
  {
    id: 'edoc-t6-pend',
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
    resourceLabel: 'Repositorio Tablero de indicadores',
    resourceUrl: 'https://repo.ejemplo.test/td/tablero-indicadores',
    tags: ['repositorio', 'codigo'],
    summary: 'Enlace HTTPS al repositorio con rama principal protegida.',
    uploadedById: 'usr-esteban',
    uploadedByName: 'Esteban Mora',
    uploadedAt: '2026-12-21T17:40:00Z',
    lastActionAt: '2026-12-21T17:40:00Z',
  },
];

let engineerNotesStore: EngineerNote[] = [
  {
    id: 'enot-1',
    projectId: 'prj-citas',
    authorId: 'usr-helena',
    authorName: 'Helena Rojas',
    createdAt: '2026-12-19T10:20:00Z',
    updatedAt: '2026-12-19T10:20:00Z',
    body: 'Priorizar la corrección de evaluación de seguridad antes de la revisión de enero.',
  },
  {
    id: 'enot-2',
    projectId: 'prj-citas',
    authorId: 'usr-esteban',
    authorName: 'Esteban Mora',
    createdAt: '2026-12-20T15:00:00Z',
    updatedAt: '2026-12-20T15:00:00Z',
    body: 'Se prepara la guía de instalación y configuración junto con el borrador de APIs.',
  },
];

const engineerNoticesStore: EngineerNoticeItem[] = [
  {
    id: 'eav-1',
    title: 'Rechazado: Evaluación de seguridad y privacidad — Falta el alcance de las pruebas de integración',
    createdAt: '2026-12-20T16:45:00Z',
    read: false,
    to: '/app/proyectos/prj-citas',
  },
  {
    id: 'eav-2',
    title: 'Corrección pedida en Mockups (Tablero de indicadores)',
    createdAt: '2026-12-21T11:15:00Z',
    read: false,
    to: '/app/proyectos/prj-tablero',
  },
  {
    id: 'eav-3',
    title: 'Aprobado: Enlace al repositorio (Portal de citas web)',
    createdAt: '2026-11-11T08:45:00Z',
    read: true,
    to: '/app/proyectos/prj-citas',
  },
];

const engineerActionLogStore: EngineerActionLog[] = [
  {
    id: 'eact-1',
    action: 'Subió enlace al repositorio',
    target: 'TABLERO_05_REPOSITORIO_2026-12-21_v1',
    timestamp: '2026-12-21T17:40:00Z',
  },
  {
    id: 'eact-2',
    action: 'Recibió solicitud de corrección',
    target: 'TABLERO_04_MOCKUPS_2026-12-19_v1',
    timestamp: '2026-12-21T11:15:00Z',
  },
  {
    id: 'eact-3',
    action: 'Documento rechazado por Jefa',
    target: 'CITAS_06_EVAL_SEGURIDAD_2026-12-18_v1',
    timestamp: '2026-12-20T16:45:00Z',
  },
];

// ---------- HELPERS ----------

function computeRequirements(project: EngineerProject): EngineerRequirement[] {
  const mandatoryTypes = getMandatoryDocTypesForProject(project);
  return mandatoryTypes.map((dt) => {
    const cat = CATALOG_CATEGORIES.find((c) => c.code === dt.categoryCode)!;
    const naInfo = naRequirements.get(`${project.id}::${dt.id}`);
    const latestDoc = engineerDocsStore
      .filter((d) => d.projectId === project.id && d.docTypeId === dt.id)
      .sort((a, b) => b.version - a.version)[0];

    let conditionalLabel: string | undefined;
    if (dt.requiresApis) conditionalLabel = 'Obligatorio por APIs';
    else if (dt.requiresPersonalData) conditionalLabel = 'Obligatorio por datos personales';
    else if (dt.categoryCode === '05') conditionalLabel = 'Solo Software';

    let status: RequirementStatus = 'falta';
    if (naInfo) status = 'no_aplica';
    else if (latestDoc) status = latestDoc.status;

    return {
      docTypeId: dt.id,
      categoryCode: cat.code,
      categoryName: cat.name,
      docTypeName: resolveDocTypeDisplayName(dt.id, dt.name),
      docTypeCode: dt.code,
      deliverableMode: dt.deliverableMode,
      conditionalLabel,
      status,
      notApplicableReason: naInfo?.reason,
      rejectionReason: latestDoc?.status === 'rechazado' ? latestDoc.reviewNote : undefined,
      correctionReason: latestDoc?.correctionRequested ? latestDoc.reviewNote : undefined,
      lastActionAt: naInfo?.updatedAt ?? latestDoc?.lastActionAt,
    };
  });
}

function formatEngineerDocAction(doc: EngineerDocument): string {
  const stateLabel =
    doc.status === 'aprobado'
      ? 'Aprobado'
      : doc.status === 'rechazado'
        ? 'Rechazado'
        : doc.correctionRequested
          ? 'Corrección pedida'
          : 'En revisión';
  return `${doc.docTypeName} · ${stateLabel} (v${doc.version})`;
}

function computeProgress(project: EngineerProject): EngineerProjectProgress {
  const reqs = computeRequirements(project);
  const projectDocs = engineerDocsStore
    .filter((d) => d.projectId === project.id)
    .sort((a, b) => new Date(b.lastActionAt).getTime() - new Date(a.lastActionAt).getTime());

  const notApplicable = reqs.filter((r) => r.status === 'no_aplica').length;
  const approved = reqs.filter((r) => r.status === 'aprobado').length;
  const applicable = reqs.length - notApplicable;
  const percentage = applicable > 0 ? Math.floor((approved / applicable) * 100) : 0;

  const byCategory: EngineerCategoryProgress[] = CATALOG_CATEGORIES.filter((cat) =>
    cat.appliesTo.includes(project.kind),
  )
    .map((cat): EngineerCategoryProgress | null => {
      const catReqs = reqs.filter((r) => r.categoryCode === cat.code);
      if (catReqs.length === 0) return null;
      const catNA = catReqs.filter((r) => r.status === 'no_aplica').length;
      const catApp = catReqs.filter((r) => r.status === 'aprobado').length;
      const catAplic = catReqs.length - catNA;
      const allNotApplicable = catNA === catReqs.length;
      const hasPendingOrRejected = catReqs.some(
        (r) => r.status === 'pendiente' || r.status === 'rechazado',
      );
      const latestDoc = projectDocs.find((d) => d.categoryCode === cat.code);

      return {
        code: cat.code,
        name: cat.name,
        approved: catApp,
        applicable: catAplic,
        percentage: catAplic > 0 ? Math.floor((catApp / catAplic) * 100) : 0,
        allNotApplicable,
        hasPendingOrRejected,
        lastActionLabel: latestDoc
          ? formatEngineerDocAction(latestDoc)
          : allNotApplicable
            ? 'Marcado como No aplica'
            : undefined,
        lastActionBy: latestDoc
          ? latestDoc.uploadedByName
          : allNotApplicable
            ? project.ownerName
            : undefined,
        lastActionAt: latestDoc?.lastActionAt,
      };
    })
    .filter((c): c is EngineerCategoryProgress => Boolean(c));

  const latestOverall = projectDocs[0];
  const lastActivity: EngineerProjectActivitySummary = latestOverall
    ? {
        label: formatEngineerDocAction(latestOverall),
        by: latestOverall.uploadedByName,
        at: latestOverall.lastActionAt,
      }
    : {
        label: 'Proyecto asignado',
        by: project.ownerName,
        at: project.updatedAt,
      };

  return { approved, applicable, percentage, lastActivity, byCategory };
}

function computeNextVersion(projectId: string, docTypeId: string): number {
  const existing = engineerDocsStore.filter(
    (d) => d.projectId === projectId && d.docTypeId === docTypeId,
  );
  if (existing.length === 0) return 1;
  return Math.max(...existing.map((d) => d.version)) + 1;
}

// ---------- ENDPOINTS ----------

export async function fetchEngineerHome(): Promise<EngineerHomePayload> {
  const user = requireEngineer();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return {
      actionRequired: [],
      missingMandatory: [],
      pendingDocs: [],
      projects: [],
      notices: [],
      unreadNoticesCount: 0,
      recentActions: [],
    };
  }

  const assignedProjects = engineerProjectsStore.filter((p) =>
    p.assignedUserIds.includes(user.id),
  );
  const assignedIds = new Set(assignedProjects.map((p) => p.id));

  const myDocs = engineerDocsStore.filter(
    (d) => assignedIds.has(d.projectId) && d.uploadedById === user.id,
  );

  const actionRequired: EngineerActionItem[] = myDocs
    .filter((d) => d.status === 'rechazado' || (d.status === 'pendiente' && d.correctionRequested))
    .sort((a, b) => new Date(b.lastActionAt).getTime() - new Date(a.lastActionAt).getTime())
    .map((d) => ({
      docId: d.id,
      projectId: d.projectId,
      projectName: d.projectName,
      categoryCode: d.categoryCode,
      docTypeId: d.docTypeId,
      docTypeName: d.docTypeName,
      systemName: d.systemName,
      kind: d.status === 'rechazado' ? 'rechazado' : 'correccion_pedida',
      reason: d.reviewNote ?? 'Revisa las observaciones de la Jefa.',
      actionAt: d.lastActionAt,
    }));

  const missingMandatory: EngineerMissingItem[] = [];
  for (const project of assignedProjects) {
    const reqs = computeRequirements(project);
    for (const r of reqs) {
      if (r.status === 'falta') {
        missingMandatory.push({
          projectId: project.id,
          projectName: project.name,
          categoryCode: r.categoryCode,
          categoryName: r.categoryName,
          docTypeId: r.docTypeId,
          docTypeName: r.docTypeName,
          deliverableMode: r.deliverableMode,
          updatedAt: project.updatedAt,
        });
      }
    }
  }

  // Priorizar los dos ejemplos explícitos del prompt al inicio
  const priorityOrder = new Map([
    ['dt-05-inst', 0],
    ['dt-05-apis', 1],
  ]);
  missingMandatory.sort((a, b) => {
    const pa = priorityOrder.get(a.docTypeId) ?? 10;
    const pb = priorityOrder.get(b.docTypeId) ?? 10;
    return pa - pb || a.categoryCode.localeCompare(b.categoryCode);
  });

  const pendingDocs = myDocs
    .filter((d) => d.status === 'pendiente' && !d.correctionRequested)
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .map((d) => ({ ...d }));

  return {
    actionRequired,
    missingMandatory,
    pendingDocs,
    projects: assignedProjects.map((project) => ({
      project: { ...project },
      progress: computeProgress(project),
    })),
    notices: engineerNoticesStore.map((n) => ({ ...n })),
    unreadNoticesCount: engineerNoticesStore.filter((n) => !n.read).length,
    recentActions: engineerActionLogStore.slice(0, 6).map((a) => ({ ...a })),
  };
}

export async function fetchEngineerProjects(): Promise<EngineerProjectCard[]> {
  const user = requireEngineer();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return [];
  }

  return engineerProjectsStore
    .filter((p) => p.assignedUserIds.includes(user.id))
    .map((project) => ({
      project: { ...project },
      progress: computeProgress(project),
    }));
}

export async function fetchEngineerProjectDetail(
  projectId: string,
): Promise<EngineerProjectDetailPayload> {
  const user = requireEngineer();
  await waitLatency(220);

  const project = engineerProjectsStore.find((p) => p.id === projectId);
  if (!project) {
    throw new ApiError(
      'No se encontró el proyecto solicitado.',
      generateSupportCode(),
      'PROYECTO_NO_ENCONTRADO',
    );
  }
  if (!project.assignedUserIds.includes(user.id)) {
    throw new ApiError(
      'No tienes permiso para ver este proyecto porque no estás asignado (403).',
      generateSupportCode(),
      'FORBIDDEN_403',
    );
  }

  return {
    project: { ...project },
    progress: computeProgress(project),
    requirements: computeRequirements(project),
    documents: engineerDocsStore
      .filter((d) => d.projectId === project.id)
      .sort((a, b) => a.categoryCode.localeCompare(b.categoryCode) || b.version - a.version)
      .map((d) => ({ ...d })),
    notes: engineerNotesStore
      .filter((n) => n.projectId === project.id)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((n) => ({ ...n })),
  };
}

export async function addEngineerNote(projectId: string, body: string): Promise<EngineerNote> {
  const user = requireEngineer();
  await waitLatency(180);
  const project = engineerProjectsStore.find((p) => p.id === projectId);
  if (!project || !project.assignedUserIds.includes(user.id)) {
    throw new ApiError('No puedes agregar notas a un proyecto ajeno.', generateSupportCode(), 'FORBIDDEN_403');
  }
  const now = new Date().toISOString();
  const note: EngineerNote = {
    id: `enot-${Date.now().toString(36)}`,
    projectId,
    authorId: user.id,
    authorName: user.fullName,
    createdAt: now,
    updatedAt: now,
    body: body.trim(),
  };
  engineerNotesStore.unshift(note);
  engineerActionLogStore.unshift({
    id: `eact-${Date.now().toString(36)}`,
    action: 'Agregó nota de proyecto',
    target: project.name,
    timestamp: now,
  });
  return { ...note };
}

export async function updateEngineerNote(noteId: string, body: string): Promise<EngineerNote> {
  const user = requireEngineer();
  await waitLatency(180);
  const note = engineerNotesStore.find((n) => n.id === noteId && n.authorId === user.id);
  if (!note) {
    throw new ApiError('Solo puedes editar tus propias notas.', generateSupportCode(), 'FORBIDDEN_403');
  }
  const now = new Date().toISOString();
  note.body = body.trim();
  note.updatedAt = now;
  engineerActionLogStore.unshift({
    id: `eact-${Date.now().toString(36)}`,
    action: 'Editó nota propia',
    target: note.projectId,
    timestamp: now,
  });
  return { ...note };
}

export async function proposeNotApplicable(
  projectId: string,
  docTypeId: string,
  reason: string,
): Promise<{ submittedAt: string }> {
  const user = requireEngineer();
  await waitLatency(200);
  const project = engineerProjectsStore.find((p) => p.id === projectId);
  if (!project || !project.assignedUserIds.includes(user.id)) {
    throw new ApiError('No tienes acceso a este proyecto.', generateSupportCode(), 'FORBIDDEN_403');
  }
  const dt = CATALOG_DOC_TYPES.find((d) => d.id === docTypeId);
  const submittedAt = new Date().toISOString();

  engineerActionLogStore.unshift({
    id: `eact-${Date.now().toString(36)}`,
    action: 'Propuso No aplica',
    target: `${project.name} · ${resolveDocTypeDisplayName(docTypeId, dt?.name ?? docTypeId)}`,
    timestamp: submittedAt,
  });

  appendAuditEntry({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'Propuso No aplica',
    category: 'otro',
    target: `${project.name} · ${dt?.name ?? docTypeId}`,
    detail: `Motivo: ${reason.trim()}`,
    outcome: 'permitido',
  });

  return { submittedAt };
}

export async function fetchUploadOptions(): Promise<{
  projects: EngineerProject[];
  categories: typeof CATALOG_CATEGORIES;
  docTypes: (typeof CATALOG_DOC_TYPES[number] & { displayName: string })[];
}> {
  const user = requireEngineer();
  await waitLatency(160);
  return {
    projects: engineerProjectsStore
      .filter((p) => p.assignedUserIds.includes(user.id))
      .map((p) => ({ ...p })),
    categories: CATALOG_CATEGORIES,
    docTypes: CATALOG_DOC_TYPES.map((dt) => ({
      ...dt,
      displayName: resolveDocTypeDisplayName(dt.id, dt.name),
    })),
  };
}

export function getPreviewSystemName(
  projectId: string,
  categoryCode: string,
  docTypeId: string,
  isoDate = new Date().toISOString(),
): string {
  const project = engineerProjectsStore.find((p) => p.id === projectId);
  const dt = CATALOG_DOC_TYPES.find((d) => d.id === docTypeId);
  if (!project || !dt) return 'PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_v1';
  const version = computeNextVersion(projectId, docTypeId);
  return buildDocumentSystemName(project.code, categoryCode, dt.code, isoDate, version);
}

export async function analyzeDocumentWithAgent(input: {
  projectId: string;
  resourceLabel: string;
  preferredCategoryCode?: string;
  preferredDocTypeId?: string;
  simulateFailure?: boolean;
}): Promise<AgentSuggestionResult> {
  requireEngineer();
  await waitLatency(650);

  if (input.simulateFailure) {
    throw new ApiError(
      'El agente de IA no respondió a tiempo. Puedes completar los campos manualmente sin bloquear tu entrega.',
      generateSupportCode(),
      'AGENTE_NO_DISPONIBLE',
    );
  }

  const lower = input.resourceLabel.toLowerCase();
  let docTypeId = input.preferredDocTypeId || 'dt-05-inst';

  if (!input.preferredDocTypeId) {
    if (lower.includes('api') || lower.includes('openapi')) docTypeId = 'dt-05-apis';
    else if (lower.includes('instal') || lower.includes('config')) docTypeId = 'dt-05-inst';
    else if (lower.includes('segur') || lower.includes('privac')) docTypeId = 'dt-06-seg';
    else if (lower.includes('mock') || lower.includes('dise')) docTypeId = 'dt-04-mockups';
    else if (lower.includes('repo') || lower.includes('git')) docTypeId = 'dt-05-repo';
    else if (lower.includes('manual')) docTypeId = 'dt-08-manual';
    else if (lower.includes('req')) docTypeId = 'dt-02-req';
  }

  const dt = CATALOG_DOC_TYPES.find((d) => d.id === docTypeId) ?? CATALOG_DOC_TYPES[0];
  const categoryCode = input.preferredCategoryCode || dt.categoryCode;
  const now = new Date().toISOString();

  return {
    categoryCode,
    docTypeId: dt.id,
    tags: [dt.code.toLowerCase(), categoryCode === '05' ? 'desarrollo' : 'gestion', 'revision'],
    summary: `Borrador detectado a partir de «${input.resourceLabel}» para ${resolveDocTypeDisplayName(dt.id, dt.name)}. Verifica que corresponda al entregable antes de enviar.`,
    systemNamePreview: getPreviewSystemName(input.projectId, categoryCode, dt.id, now),
    analyzedAt: now,
  };
}

export async function submitEngineerDocument(
  input: UploadDocumentInput,
): Promise<EngineerDocument> {
  const user = requireEngineer();
  await waitLatency(260);

  const project = engineerProjectsStore.find((p) => p.id === input.projectId);
  if (!project || !project.assignedUserIds.includes(user.id)) {
    throw new ApiError('No puedes subir documentos a un proyecto ajeno.', generateSupportCode(), 'FORBIDDEN_403');
  }
  const dt = CATALOG_DOC_TYPES.find((d) => d.id === input.docTypeId);
  const cat = CATALOG_CATEGORIES.find((c) => c.code === input.categoryCode);
  if (!dt || !cat) {
    throw new ApiError('Selecciona una categoría y un tipo válidos.', generateSupportCode(), 'TIPO_INVALIDO');
  }

  const now = new Date().toISOString();
  const version = computeNextVersion(project.id, dt.id);
  const systemName = buildDocumentSystemName(project.code, cat.code, dt.code, now, version);

  const created: EngineerDocument = {
    id: `edoc-${Date.now().toString(36)}`,
    projectId: project.id,
    projectName: project.name,
    projectCode: project.code,
    docTypeId: dt.id,
    docTypeName: resolveDocTypeDisplayName(dt.id, dt.name),
    categoryCode: cat.code,
    categoryName: cat.name,
    systemName,
    version,
    status: 'pendiente',
    correctionRequested: false,
    deliverableType: input.deliverableType,
    resourceLabel: input.resourceLabel.trim(),
    resourceUrl: input.resourceUrl?.trim(),
    tags: input.tags,
    summary: input.summary.trim(),
    uploadedById: user.id,
    uploadedByName: user.fullName,
    uploadedAt: now,
    lastActionAt: now,
  };

  engineerDocsStore.unshift(created);

  engineerNoticesStore.unshift({
    id: `eav-${Date.now().toString(36)}`,
    title: `Subido a revisión: ${created.systemName} (Jefa notificada)`,
    createdAt: now,
    read: false,
    to: `/app/proyectos/${project.id}`,
  });

  engineerActionLogStore.unshift({
    id: `eact-${Date.now().toString(36)}`,
    action: 'Subió documento a revisión',
    target: created.systemName,
    timestamp: now,
  });

  appendAuditEntry({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'Subió documento',
    category: 'otro',
    target: created.systemName,
    detail: `Enviado a revisión en ${project.name}. Avance sin cambio hasta aprobación.`,
    outcome: 'permitido',
  });

  return { ...created };
}
