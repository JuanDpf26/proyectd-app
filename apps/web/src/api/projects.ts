import {
  CATALOG_CATEGORIES,
  CATALOG_DOC_TYPES,
  buildDocumentSystemName,
  getMandatoryDocTypesForProject,
} from '../config/catalog';
import {
  ApiError,
  DocumentStatus,
  ProjectKind,
  ProjectRecord,
  ProjectStatus,
  RequirementStatus,
  UserAccount,
} from '../types';
import {
  DEMO_USERS,
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  getSimulationMode,
  waitLatency,
} from './store';

/**
 * Funciones asíncronas en memoria para C6 — Jefa (/app).
 * Avance = obligatorios aprobados ÷ obligatorios aplicables (Math.floor).
 * «No aplica» (con motivo) sale del denominador.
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

export interface ExtendedProject extends ProjectRecord {
  description: string;
  startDate: string;
  endDate: string;
  closeReason?: string;
  closedMissingDocs?: string[];
}

export interface ManagedRequirement {
  docTypeId: string;
  categoryCode: string;
  categoryName: string;
  docTypeName: string;
  docTypeCode: string;
  conditionalLabel?: string;
  status: RequirementStatus;
  notApplicableReason?: string;
  currentVersionId?: string;
}

export interface ManagedDocument {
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
  uploadedById: string;
  uploadedByName: string;
  uploadedAt: string;
}

export interface ProjectNote {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  body: string;
}

export interface HeadNotice {
  id: string;
  title: string;
  createdAt: string;
  read: boolean;
  to: string;
}

export interface CategoryProgress {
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

export interface ProjectActivitySummary {
  label: string;
  by: string;
  at: string;
}

export interface ProjectProgress {
  approved: number;
  applicable: number;
  totalMandatory: number;
  notApplicable: number;
  pending: number;
  rejected: number;
  missing: number;
  percentage: number;
  lastActivity?: ProjectActivitySummary;
  byCategory: CategoryProgress[];
}

export interface ProjectSummaryItem {
  project: ExtendedProject;
  progress: ProjectProgress;
  engineersCount: number;
}

// ---------- DATOS INICIALES EN MEMORIA ----------

let projectsStore: ExtendedProject[] = [
  {
    id: 'prj-citas',
    code: 'CITAS',
    name: 'Portal de citas web',
    description: 'Plataforma web para agendar y reprogramar citas ciudadanas con integración vía APIs.',
    kind: 'software',
    status: 'activo',
    hasApis: true,
    handlesPersonalData: true,
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-esteban'],
    startDate: '2026-09-01',
    endDate: '2027-02-28',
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
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-esteban'],
    startDate: '2026-10-15',
    endDate: '2027-03-31',
    updatedAt: '2026-12-21T15:10:00Z',
  },
  {
    id: 'prj-autorizaciones',
    code: 'AUTORIZ',
    name: 'Mejora del proceso de autorizaciones',
    description: 'Rediseño del flujo interno de aprobaciones para reducir tiempos de respuesta.',
    kind: 'proceso',
    status: 'activo',
    hasApis: false,
    handlesPersonalData: false,
    ownerName: 'Helena Rojas',
    assignedUserIds: ['usr-esteban'],
    startDate: '2026-08-20',
    endDate: '2027-01-30',
    updatedAt: '2026-12-20T11:45:00Z',
  },
  {
    id: 'prj-inventario',
    code: 'INVENT',
    name: 'App de inventario',
    description: 'Aplicación móvil para control de activos en bodegas regionales (en pausa temporal).',
    kind: 'software',
    status: 'en_pausa',
    hasApis: false,
    handlesPersonalData: false,
    ownerName: 'Helena Rojas',
    assignedUserIds: [],
    startDate: '2026-07-01',
    endDate: '2027-04-15',
    updatedAt: '2026-11-12T10:00:00Z',
  },
];

// Estado por requisito: clave `${projectId}::${docTypeId}`
const requirementOverrides = new Map<
  string,
  { status: RequirementStatus; notApplicableReason?: string }
>([
  // --- Portal de citas web (15 obligatorios -> 3 N/A = 12 aplicables, 7 aprobados = 58%) ---
  ['prj-citas::dt-01-acta', { status: 'aprobado' }],
  ['prj-citas::dt-01-plan', { status: 'aprobado' }],
  ['prj-citas::dt-02-req', { status: 'aprobado' }],
  ['prj-citas::dt-03-minuta', { status: 'aprobado' }],
  ['prj-citas::dt-04-mockups', { status: 'aprobado' }],
  ['prj-citas::dt-04-arq', { status: 'aprobado' }],
  ['prj-citas::dt-05-repo', { status: 'aprobado' }],
  ['prj-citas::dt-05-inst', { status: 'pendiente' }],
  ['prj-citas::dt-05-apis', { status: 'pendiente' }],
  ['prj-citas::dt-06-seg', { status: 'rechazado' }],
  ['prj-citas::dt-07-plan', { status: 'no_aplica', notApplicableReason: 'Cubierto por plan maestro de QA del trimestre.' }],
  ['prj-citas::dt-07-evid', { status: 'no_aplica', notApplicableReason: 'Se adjunta evidencia consolidada en acta final.' }],
  ['prj-citas::dt-08-manual', { status: 'falta' }],
  ['prj-citas::dt-08-acta', { status: 'falta' }],
  ['prj-citas::dt-09-cambios', { status: 'no_aplica', notApplicableReason: 'Sin solicitudes de cambio en esta fase.' }],

  // --- Tablero de indicadores (13 obligatorios -> 3 N/A = 10 aplicables, 4 aprobados = 40%) ---
  ['prj-tablero::dt-01-acta', { status: 'aprobado' }],
  ['prj-tablero::dt-01-plan', { status: 'aprobado' }],
  ['prj-tablero::dt-02-req', { status: 'aprobado' }],
  ['prj-tablero::dt-03-minuta', { status: 'aprobado' }],
  ['prj-tablero::dt-04-mockups', { status: 'pendiente' }],
  ['prj-tablero::dt-04-arq', { status: 'rechazado' }],
  ['prj-tablero::dt-05-repo', { status: 'falta' }],
  ['prj-tablero::dt-05-inst', { status: 'falta' }],
  ['prj-tablero::dt-07-plan', { status: 'no_aplica', notApplicableReason: 'Tablero de solo lectura validado con usuarios clave.' }],
  ['prj-tablero::dt-07-evid', { status: 'no_aplica', notApplicableReason: 'Validación registrada en minuta de revisión.' }],
  ['prj-tablero::dt-08-manual', { status: 'falta' }],
  ['prj-tablero::dt-08-acta', { status: 'falta' }],
  ['prj-tablero::dt-09-cambios', { status: 'no_aplica', notApplicableReason: 'Alcance cerrado sin cambios aprobados.' }],

  // --- Mejora del proceso de autorizaciones (11 obligatorios -> 8 aprobados = 72%) ---
  ['prj-autorizaciones::dt-01-acta', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-01-plan', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-02-req', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-03-minuta', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-04-mockups', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-04-arq', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-07-plan', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-07-evid', { status: 'aprobado' }],
  ['prj-autorizaciones::dt-08-manual', { status: 'pendiente' }],
  ['prj-autorizaciones::dt-08-acta', { status: 'falta' }],
  ['prj-autorizaciones::dt-09-cambios', { status: 'falta' }],

  // --- App de inventario (13 obligatorios, en pausa -> 2 aprobados = 15%) ---
  ['prj-inventario::dt-01-acta', { status: 'aprobado' }],
  ['prj-inventario::dt-01-plan', { status: 'aprobado' }],
  ['prj-inventario::dt-02-req', { status: 'pendiente' }],
]);

function makeDoc(
  id: string,
  project: ExtendedProject,
  docTypeId: string,
  version: number,
  status: DocumentStatus,
  uploadedAt: string,
  uploadedById = 'usr-esteban',
  uploadedByName = 'Esteban Mora',
  correctionRequested = false,
): ManagedDocument {
  const dt = CATALOG_DOC_TYPES.find((d) => d.id === docTypeId)!;
  const cat = CATALOG_CATEGORIES.find((c) => c.code === dt.categoryCode)!;
  return {
    id,
    projectId: project.id,
    projectName: project.name,
    projectCode: project.code,
    docTypeId,
    docTypeName: dt.name,
    categoryCode: cat.code,
    categoryName: cat.name,
    systemName: buildDocumentSystemName(project.code, cat.code, dt.code, uploadedAt, version),
    version,
    status,
    correctionRequested,
    uploadedById,
    uploadedByName,
    uploadedAt,
  };
}

let documentsStore: ManagedDocument[] = [
  // Citas
  makeDoc('doc-c1', projectsStore[0], 'dt-01-acta', 1, 'aprobado', '2026-09-05T10:00:00Z'),
  makeDoc('doc-c2', projectsStore[0], 'dt-01-plan', 2, 'aprobado', '2026-09-18T11:30:00Z'),
  makeDoc('doc-c3', projectsStore[0], 'dt-02-req', 2, 'aprobado', '2026-10-02T09:15:00Z'),
  makeDoc('doc-c4', projectsStore[0], 'dt-03-minuta', 1, 'aprobado', '2026-09-10T16:00:00Z'),
  makeDoc('doc-c5', projectsStore[0], 'dt-04-mockups', 3, 'aprobado', '2026-10-25T14:20:00Z'),
  makeDoc('doc-c6', projectsStore[0], 'dt-04-arq', 1, 'aprobado', '2026-11-01T12:00:00Z'),
  makeDoc('doc-c7', projectsStore[0], 'dt-05-repo', 1, 'aprobado', '2026-11-10T09:00:00Z'),
  makeDoc('doc-c8', projectsStore[0], 'dt-05-inst', 1, 'pendiente', '2026-12-16T08:20:00Z'),
  makeDoc('doc-c9', projectsStore[0], 'dt-05-apis', 2, 'pendiente', '2026-12-19T14:00:00Z', 'usr-esteban', 'Esteban Mora', true),
  makeDoc('doc-c10', projectsStore[0], 'dt-06-seg', 1, 'rechazado', '2026-12-10T15:30:00Z'),

  // Tablero
  makeDoc('doc-t1', projectsStore[1], 'dt-01-acta', 1, 'aprobado', '2026-10-18T10:00:00Z'),
  makeDoc('doc-t2', projectsStore[1], 'dt-01-plan', 1, 'aprobado', '2026-10-22T12:00:00Z'),
  makeDoc('doc-t3', projectsStore[1], 'dt-02-req', 1, 'aprobado', '2026-11-02T09:00:00Z'),
  makeDoc('doc-t4', projectsStore[1], 'dt-03-minuta', 1, 'aprobado', '2026-10-20T16:30:00Z'),
  makeDoc('doc-t5', projectsStore[1], 'dt-04-mockups', 1, 'pendiente', '2026-12-14T10:15:00Z'),
  makeDoc('doc-t6', projectsStore[1], 'dt-04-arq', 1, 'rechazado', '2026-12-08T13:00:00Z'),

  // Autorizaciones
  makeDoc('doc-a1', projectsStore[2], 'dt-01-acta', 1, 'aprobado', '2026-08-22T09:00:00Z'),
  makeDoc('doc-a2', projectsStore[2], 'dt-01-plan', 1, 'aprobado', '2026-08-30T11:00:00Z'),
  makeDoc('doc-a3', projectsStore[2], 'dt-02-req', 1, 'aprobado', '2026-09-12T10:00:00Z'),
  makeDoc('doc-a4', projectsStore[2], 'dt-03-minuta', 1, 'aprobado', '2026-08-25T15:00:00Z'),
  makeDoc('doc-a5', projectsStore[2], 'dt-04-mockups', 1, 'aprobado', '2026-09-28T13:30:00Z'),
  makeDoc('doc-a6', projectsStore[2], 'dt-04-arq', 1, 'aprobado', '2026-10-05T11:45:00Z'),
  makeDoc('doc-a7', projectsStore[2], 'dt-07-plan', 1, 'aprobado', '2026-11-04T10:00:00Z'),
  makeDoc('doc-a8', projectsStore[2], 'dt-07-evid', 1, 'aprobado', '2026-11-22T14:20:00Z'),
  makeDoc('doc-a9', projectsStore[2], 'dt-08-manual', 1, 'pendiente', '2026-12-20T09:40:00Z'),

  // Inventario (en pausa)
  makeDoc('doc-i1', projectsStore[3], 'dt-01-acta', 1, 'aprobado', '2026-07-05T09:00:00Z'),
  makeDoc('doc-i2', projectsStore[3], 'dt-01-plan', 1, 'aprobado', '2026-07-12T11:00:00Z'),
  makeDoc('doc-i3', projectsStore[3], 'dt-02-req', 1, 'pendiente', '2026-11-08T16:10:00Z'),
];

let notesStore: ProjectNote[] = [
  {
    id: 'not-1',
    projectId: 'prj-citas',
    authorId: 'usr-helena',
    authorName: 'Helena Rojas',
    createdAt: '2026-12-19T10:20:00Z',
    updatedAt: '2026-12-19T10:20:00Z',
    body: 'Priorizar la corrección de evaluación de seguridad antes de la revisión de enero.',
  },
  {
    id: 'not-2',
    projectId: 'prj-citas',
    authorId: 'usr-esteban',
    authorName: 'Esteban Mora',
    createdAt: '2026-12-20T15:00:00Z',
    updatedAt: '2026-12-20T15:00:00Z',
    body: 'Se subió la versión 2 de documentación de APIs con los endpoints de cancelación.',
  },
];

const headNoticesStore: HeadNotice[] = [
  {
    id: 'av-1',
    title: 'Nuevo documento pendiente en Tablero de indicadores (Mockups)',
    createdAt: '2026-12-21T14:15:00Z',
    read: false,
    to: '/app/revision',
  },
  {
    id: 'av-2',
    title: 'Portal de citas web: se pidió corrección en Documentación de APIs',
    createdAt: '2026-12-20T09:30:00Z',
    read: false,
    to: '/app/revision',
  },
  {
    id: 'av-3',
    title: 'Mejora del proceso de autorizaciones alcanzó 72 % de avance',
    createdAt: '2026-12-18T16:00:00Z',
    read: true,
    to: '/app/proyectos/prj-autorizaciones',
  },
];

// ---------- HELPERS DE CÁLCULO ----------

export function computeRequirementsForProject(project: ExtendedProject): ManagedRequirement[] {
  const mandatoryTypes = getMandatoryDocTypesForProject(project);
  return mandatoryTypes.map((dt) => {
    const cat = CATALOG_CATEGORIES.find((c) => c.code === dt.categoryCode)!;
    const override = requirementOverrides.get(`${project.id}::${dt.id}`);
    const latestDoc = documentsStore
      .filter((d) => d.projectId === project.id && d.docTypeId === dt.id)
      .sort((a, b) => b.version - a.version)[0];

    let conditionalLabel: string | undefined;
    if (dt.requiresApis) conditionalLabel = 'Obligatorio por APIs';
    else if (dt.requiresPersonalData) conditionalLabel = 'Obligatorio por datos personales';
    else if (dt.categoryCode === '05') conditionalLabel = 'Solo Software';

    return {
      docTypeId: dt.id,
      categoryCode: cat.code,
      categoryName: cat.name,
      docTypeName: dt.name,
      docTypeCode: dt.code,
      conditionalLabel,
      status: override?.status ?? 'falta',
      notApplicableReason: override?.notApplicableReason,
      currentVersionId: latestDoc?.id,
    };
  });
}

function formatDocActionLabel(doc: ManagedDocument): string {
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

export function computeProjectProgress(project: ExtendedProject): ProjectProgress {
  const reqs = computeRequirementsForProject(project);
  const projectDocs = documentsStore
    .filter((d) => d.projectId === project.id)
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

  let approved = 0;
  let notApplicable = 0;
  let pending = 0;
  let rejected = 0;
  let missing = 0;

  for (const r of reqs) {
    if (r.status === 'aprobado') approved += 1;
    else if (r.status === 'no_aplica') notApplicable += 1;
    else if (r.status === 'pendiente') pending += 1;
    else if (r.status === 'rechazado') rejected += 1;
    else missing += 1;
  }

  const applicable = reqs.length - notApplicable;
  const percentage = applicable > 0 ? Math.floor((approved / applicable) * 100) : 0;

  const byCategory: CategoryProgress[] = CATALOG_CATEGORIES.filter((cat) =>
    cat.appliesTo.includes(project.kind),
  )
    .map((cat): CategoryProgress | null => {
      const catReqs = reqs.filter((r) => r.categoryCode === cat.code);
      if (catReqs.length === 0) return null;
      const catNA = catReqs.filter((r) => r.status === 'no_aplica').length;
      const catApproved = catReqs.filter((r) => r.status === 'aprobado').length;
      const catApplicable = catReqs.length - catNA;
      const allNotApplicable = catNA === catReqs.length;
      const hasPendingOrRejected = catReqs.some(
        (r) => r.status === 'pendiente' || r.status === 'rechazado',
      );
      const latestDoc = projectDocs.find((d) => d.categoryCode === cat.code);

      return {
        code: cat.code,
        name: cat.name,
        approved: catApproved,
        applicable: catApplicable,
        percentage: catApplicable > 0 ? Math.floor((catApproved / catApplicable) * 100) : 0,
        allNotApplicable,
        hasPendingOrRejected,
        lastActionLabel: latestDoc
          ? formatDocActionLabel(latestDoc)
          : allNotApplicable
            ? 'Marcado como No aplica'
            : undefined,
        lastActionBy: latestDoc
          ? latestDoc.uploadedByName
          : allNotApplicable
            ? project.ownerName
            : undefined,
        lastActionAt: latestDoc?.uploadedAt,
      };
    })
    .filter((c): c is CategoryProgress => Boolean(c));

  const latestOverall = projectDocs[0];
  const lastActivity: ProjectActivitySummary | undefined = latestOverall
    ? {
        label: formatDocActionLabel(latestOverall),
        by: latestOverall.uploadedByName,
        at: latestOverall.uploadedAt,
      }
    : {
        label: 'Proyecto creado',
        by: project.ownerName,
        at: project.updatedAt,
      };

  return {
    approved,
    applicable,
    totalMandatory: reqs.length,
    notApplicable,
    pending,
    rejected,
    missing,
    percentage,
    lastActivity,
    byCategory,
  };
}

function makeProjectCode(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '');
  return (cleaned.slice(0, 8) || 'PROY');
}

function calcWaitingDays(isoDate: string): number {
  const diffMs = new Date('2026-12-22T10:00:00Z').getTime() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
}

// ---------- ENDPOINTS ASÍNCRONOS ----------

export interface PendingReviewItem {
  documentId: string;
  projectId: string;
  projectName: string;
  docTypeName: string;
  systemName: string;
  waitingDays: number;
  uploadedAt: string;
}

export interface HeadDashboardPayload {
  globalApproved: number;
  globalApplicable: number;
  globalPercentage: number;
  activeCount: number;
  pausedCount: number;
  pendingReviews: PendingReviewItem[];
  mostMissingProjects: ProjectSummaryItem[];
  unreadNoticesCount: number;
  recentNotices: HeadNotice[];
}

export async function fetchHeadDashboard(): Promise<HeadDashboardPayload> {
  requireHead();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return {
      globalApproved: 0,
      globalApplicable: 0,
      globalPercentage: 0,
      activeCount: 0,
      pausedCount: 0,
      pendingReviews: [],
      mostMissingProjects: [],
      unreadNoticesCount: 0,
      recentNotices: [],
    };
  }

  const activeProjects = projectsStore.filter((p) => p.status === 'activo');
  const pausedCount = projectsStore.filter((p) => p.status === 'en_pausa').length;

  let globalApproved = 0;
  let globalApplicable = 0;

  const summaries: ProjectSummaryItem[] = activeProjects.map((project) => {
    const progress = computeProjectProgress(project);
    globalApproved += progress.approved;
    globalApplicable += progress.applicable;
    return {
      project: { ...project },
      progress,
      engineersCount: project.assignedUserIds.length,
    };
  });

  const globalPercentage =
    globalApplicable > 0 ? Math.floor((globalApproved / globalApplicable) * 100) : 0;

  const pendingReviews: PendingReviewItem[] = documentsStore
    .filter((d) => d.status === 'pendiente')
    .sort((a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime())
    .map((d) => ({
      documentId: d.id,
      projectId: d.projectId,
      projectName: d.projectName,
      docTypeName: d.docTypeName,
      systemName: d.systemName,
      waitingDays: calcWaitingDays(d.uploadedAt),
      uploadedAt: d.uploadedAt,
    }));

  const mostMissingProjects = [...summaries]
    .filter((s) => s.progress.missing > 0)
    .sort((a, b) => b.progress.missing - a.progress.missing)
    .slice(0, 4);

  return {
    globalApproved,
    globalApplicable,
    globalPercentage,
    activeCount: activeProjects.length,
    pausedCount,
    pendingReviews,
    mostMissingProjects,
    unreadNoticesCount: headNoticesStore.filter((n) => !n.read).length,
    recentNotices: headNoticesStore.slice(0, 3).map((n) => ({ ...n })),
  };
}

export async function fetchProjectsList(): Promise<ProjectSummaryItem[]> {
  requireHead();
  await waitLatency(220);

  if (getSimulationMode() === 'empty') {
    return [];
  }

  return projectsStore.map((project) => ({
    project: { ...project, assignedUserIds: [...project.assignedUserIds] },
    progress: computeProjectProgress(project),
    engineersCount: project.assignedUserIds.length,
  }));
}

export interface ProjectDetailPayload {
  project: ExtendedProject;
  progress: ProjectProgress;
  requirements: ManagedRequirement[];
  documents: ManagedDocument[];
  notes: ProjectNote[];
  assignedEngineers: UserAccount[];
  availableActiveEngineers: UserAccount[];
}

export async function fetchProjectDetail(id: string): Promise<ProjectDetailPayload> {
  requireHead();
  await waitLatency(220);

  const project = projectsStore.find((p) => p.id === id);
  if (!project) {
    throw new ApiError(
      'No se encontró el proyecto solicitado.',
      generateSupportCode(),
      'PROYECTO_NO_ENCONTRADO',
    );
  }

  const assignedEngineers = project.assignedUserIds
    .map((uid) => DEMO_USERS.find((u) => u.id === uid))
    .filter((u): u is UserAccount => Boolean(u))
    .map((u) => ({ ...u }));

  const availableActiveEngineers = DEMO_USERS.filter(
    (u) => u.role === 'ENGINEER' && u.status === 'activo' && !project.assignedUserIds.includes(u.id),
  ).map((u) => ({ ...u }));

  return {
    project: { ...project, assignedUserIds: [...project.assignedUserIds] },
    progress: computeProjectProgress(project),
    requirements: computeRequirementsForProject(project),
    documents: documentsStore
      .filter((d) => d.projectId === project.id)
      .sort((a, b) => a.categoryCode.localeCompare(b.categoryCode) || b.version - a.version)
      .map((d) => ({ ...d })),
    notes: notesStore
      .filter((n) => n.projectId === project.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((n) => ({ ...n })),
    assignedEngineers,
    availableActiveEngineers,
  };
}

export interface SaveProjectInput {
  id?: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  kind: ProjectKind;
  hasApis: boolean;
  handlesPersonalData: boolean;
}

export async function saveProject(input: SaveProjectInput): Promise<ExtendedProject> {
  const actor = requireHead();
  await waitLatency(240);

  if (input.endDate < input.startDate) {
    throw new ApiError(
      'La fecha de fin no puede ser anterior a la fecha de inicio.',
      generateSupportCode(),
      'FECHA_INVALIDA',
    );
  }

  const now = new Date().toISOString();

  if (input.id) {
    const target = projectsStore.find((p) => p.id === input.id);
    if (!target) {
      throw new ApiError('No se encontró el proyecto.', generateSupportCode(), 'PROYECTO_NO_ENCONTRADO');
    }
    target.name = input.name.trim();
    target.description = input.description.trim();
    target.startDate = input.startDate;
    target.endDate = input.endDate;
    target.kind = input.kind;
    target.hasApis = input.kind === 'software' ? input.hasApis : false;
    target.handlesPersonalData = input.handlesPersonalData;
    target.updatedAt = now;
    return { ...target };
  }

  const created: ExtendedProject = {
    id: `prj-${Date.now().toString(36)}`,
    code: makeProjectCode(input.name),
    name: input.name.trim(),
    description: input.description.trim(),
    kind: input.kind,
    status: 'activo',
    hasApis: input.kind === 'software' ? input.hasApis : false,
    handlesPersonalData: input.handlesPersonalData,
    ownerName: actor.fullName,
    assignedUserIds: [],
    startDate: input.startDate,
    endDate: input.endDate,
    updatedAt: now,
  };

  projectsStore.unshift(created);
  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'otro',
    target: created.name,
    detail: `Proyecto creado (${created.kind}) con estructura estándar de categorías.`,
    outcome: 'permitido',
  });

  return { ...created };
}

export async function changeProjectStatus(
  id: string,
  nextStatus: ProjectStatus,
  closeReason?: string,
  missingDocs?: string[],
): Promise<ExtendedProject> {
  const actor = requireHead();
  await waitLatency(220);

  const target = projectsStore.find((p) => p.id === id);
  if (!target) {
    throw new ApiError('No se encontró el proyecto.', generateSupportCode(), 'PROYECTO_NO_ENCONTRADO');
  }

  target.status = nextStatus;
  target.updatedAt = new Date().toISOString();
  if (nextStatus === 'cerrado') {
    target.closeReason = closeReason?.trim();
    target.closedMissingDocs = missingDocs ?? [];
  }

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'otro',
    target: target.name,
    detail:
      nextStatus === 'cerrado' && missingDocs && missingDocs.length > 0
        ? `Cerrado con ${missingDocs.length} faltante(s). Motivo: ${closeReason ?? ''}`
        : `Estado del proyecto actualizado a ${nextStatus}.`,
    outcome: 'permitido',
  });

  return { ...target };
}

export async function deleteProjectById(id: string): Promise<void> {
  const actor = requireHead();
  await waitLatency(220);

  const target = projectsStore.find((p) => p.id === id);
  if (!target) {
    throw new ApiError('No se encontró el proyecto.', generateSupportCode(), 'PROYECTO_NO_ENCONTRADO');
  }

  projectsStore = projectsStore.filter((p) => p.id !== id);
  documentsStore = documentsStore.filter((d) => d.projectId !== id);
  notesStore = notesStore.filter((n) => n.projectId !== id);

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Desactivó',
    category: 'otro',
    target: target.name,
    detail: 'Proyecto eliminado tras confirmación por nombre.',
    outcome: 'permitido',
  });
}

export async function markRequirementNotApplicable(
  projectId: string,
  docTypeId: string,
  reason: string,
): Promise<void> {
  requireHead();
  await waitLatency(200);
  requirementOverrides.set(`${projectId}::${docTypeId}`, {
    status: 'no_aplica',
    notApplicableReason: reason.trim(),
  });
}

export async function restoreRequirementStatus(
  projectId: string,
  docTypeId: string,
): Promise<void> {
  requireHead();
  await waitLatency(200);
  const latestDoc = documentsStore
    .filter((d) => d.projectId === projectId && d.docTypeId === docTypeId)
    .sort((a, b) => b.version - a.version)[0];
  requirementOverrides.set(`${projectId}::${docTypeId}`, {
    status: latestDoc ? latestDoc.status : 'falta',
  });
}

export async function addProjectNote(projectId: string, body: string): Promise<ProjectNote> {
  const actor = requireHead();
  await waitLatency(200);
  const now = new Date().toISOString();
  const note: ProjectNote = {
    id: `not-${Date.now().toString(36)}`,
    projectId,
    authorId: actor.id,
    authorName: actor.fullName,
    createdAt: now,
    updatedAt: now,
    body: body.trim(),
  };
  notesStore.unshift(note);
  return { ...note };
}

export async function updateProjectNote(noteId: string, body: string): Promise<ProjectNote> {
  const actor = requireHead();
  await waitLatency(200);
  const target = notesStore.find((n) => n.id === noteId && n.authorId === actor.id);
  if (!target) {
    throw new ApiError('Solo puedes editar tus propias notas.', generateSupportCode(), 'ACCESO_DENEGADO');
  }
  target.body = body.trim();
  target.updatedAt = new Date().toISOString();
  return { ...target };
}

export async function addEngineerToProject(projectId: string, engineerId: string): Promise<void> {
  requireHead();
  await waitLatency(200);
  const project = projectsStore.find((p) => p.id === projectId);
  const engineer = DEMO_USERS.find((u) => u.id === engineerId && u.role === 'ENGINEER' && u.status === 'activo');
  if (!project || !engineer) {
    throw new ApiError('Solo puedes asignar ingenieros activos.', generateSupportCode(), 'ASIGNACION_INVALIDA');
  }
  if (!project.assignedUserIds.includes(engineer.id)) {
    project.assignedUserIds.push(engineer.id);
  }
}

export async function getEngineerPendingDocsCount(projectId: string, engineerId: string): Promise<number> {
  return documentsStore.filter(
    (d) => d.projectId === projectId && d.uploadedById === engineerId && d.status === 'pendiente',
  ).length;
}

export async function removeEngineerFromProject(
  projectId: string,
  engineerId: string,
  reassignToUserId?: string,
): Promise<void> {
  requireHead();
  await waitLatency(220);
  const project = projectsStore.find((p) => p.id === projectId);
  if (!project) return;

  project.assignedUserIds = project.assignedUserIds.filter((uid) => uid !== engineerId);

  if (reassignToUserId) {
    const newOwner = DEMO_USERS.find((u) => u.id === reassignToUserId);
    if (newOwner) {
      documentsStore = documentsStore.map((d) =>
        d.projectId === projectId && d.uploadedById === engineerId && d.status === 'pendiente'
          ? { ...d, uploadedById: newOwner.id, uploadedByName: newOwner.fullName }
          : d,
      );
    }
  }
}
