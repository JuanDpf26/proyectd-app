import { CatalogCategory, CatalogDocType, ProjectRecord } from '../types';

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    code: '01',
    name: 'Inicio y planeación',
    shortCode: 'INI',
    description: 'Acta de inicio, alcance, cronograma y responsables.',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '02',
    name: 'Levantamiento de requerimientos',
    shortCode: 'REQ',
    description: 'Necesidades funcionales, reglas de negocio y criterios de aceptación.',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '03',
    name: 'Reuniones',
    shortCode: 'REU',
    description: 'Minutas, acuerdos y seguimiento de sesiones de trabajo.',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '04',
    name: 'Diseño y requisitos técnicos',
    shortCode: 'DIS',
    description: 'Mockups obligatorios, flujos, arquitectura y especificaciones.',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '05',
    name: 'Desarrollo y código',
    shortCode: 'DEV',
    description: 'Repositorio, guía de instalación y documentación de APIs (solo Software).',
    appliesTo: ['software'],
  },
  {
    code: '06',
    name: 'Seguridad',
    shortCode: 'SEG',
    description: 'Controles y evaluación de riesgos (obligatoria si maneja datos personales).',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '07',
    name: 'Pruebas',
    shortCode: 'PRU',
    description: 'Plan de pruebas, escenarios y evidencias de validación.',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '08',
    name: 'Implementación y entrega',
    shortCode: 'ENT',
    description: 'Manuales de operación, despliegue y acta de entrega.',
    appliesTo: ['software', 'proceso'],
  },
  {
    code: '09',
    name: 'Control de cambios y otros',
    shortCode: 'CAM',
    description: 'Solicitudes de cambio, anexos y documentación complementaria.',
    appliesTo: ['software', 'proceso'],
  },
];

export const CATALOG_DOC_TYPES: CatalogDocType[] = [
  // 01 Inicio y planeación (2)
  {
    id: 'dt-01-acta',
    categoryCode: '01',
    code: 'ACTA_INICIO',
    name: 'Acta de inicio',
    deliverableMode: 'archivo',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  {
    id: 'dt-01-plan',
    categoryCode: '01',
    code: 'PLAN_PROYECTO',
    name: 'Plan de proyecto',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  // 02 Levantamiento de requerimientos (1)
  {
    id: 'dt-02-req',
    categoryCode: '02',
    code: 'REQUERIMIENTOS',
    name: 'Documento de requerimientos',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  // 03 Reuniones (1)
  {
    id: 'dt-03-minuta',
    categoryCode: '03',
    code: 'MINUTA_ARRANQUE',
    name: 'Minuta de arranque',
    deliverableMode: 'archivo',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  // 04 Diseño y requisitos técnicos (2 — Mockups obligatorios)
  {
    id: 'dt-04-mockups',
    categoryCode: '04',
    code: 'MOCKUPS',
    name: 'Mockups',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  {
    id: 'dt-04-arq',
    categoryCode: '04',
    code: 'DISENO_TECNICO',
    name: 'Diseño técnico o diagrama de flujo',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  // 05 Desarrollo y código (solo Software: 2 base + 1 APIs)
  {
    id: 'dt-05-repo',
    categoryCode: '05',
    code: 'REPOSITORIO',
    name: 'Enlace al repositorio',
    deliverableMode: 'enlace',
    appliesTo: ['software'],
    mandatory: true,
  },
  {
    id: 'dt-05-inst',
    categoryCode: '05',
    code: 'GUIA_INSTALACION',
    name: 'Guía de instalación',
    deliverableMode: 'ambos',
    appliesTo: ['software'],
    mandatory: true,
  },
  {
    id: 'dt-05-apis',
    categoryCode: '05',
    code: 'DOC_APIS',
    name: 'Documentación de APIs',
    deliverableMode: 'ambos',
    appliesTo: ['software'],
    mandatory: true,
    requiresApis: true,
  },
  // 06 Seguridad (obligatoria si maneja datos personales)
  {
    id: 'dt-06-seg',
    categoryCode: '06',
    code: 'EVAL_SEGURIDAD',
    name: 'Evaluación de seguridad y privacidad',
    deliverableMode: 'archivo',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
    requiresPersonalData: true,
  },
  // 07 Pruebas (2)
  {
    id: 'dt-07-plan',
    categoryCode: '07',
    code: 'PLAN_PRUEBAS',
    name: 'Plan de pruebas',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  {
    id: 'dt-07-evid',
    categoryCode: '07',
    code: 'EVIDENCIA_PRUEBAS',
    name: 'Evidencia de pruebas',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  // 08 Implementación y entrega (2)
  {
    id: 'dt-08-manual',
    categoryCode: '08',
    code: 'MANUAL_USUARIO',
    name: 'Manual de usuario',
    deliverableMode: 'archivo',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  {
    id: 'dt-08-acta',
    categoryCode: '08',
    code: 'ACTA_ENTREGA',
    name: 'Acta de entrega',
    deliverableMode: 'archivo',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
  // 09 Control de cambios y otros (1 obligatorio)
  {
    id: 'dt-09-cambios',
    categoryCode: '09',
    code: 'CONTROL_CAMBIOS',
    name: 'Registro de control de cambios',
    deliverableMode: 'ambos',
    appliesTo: ['software', 'proceso'],
    mandatory: true,
  },
];

export function getMandatoryDocTypesForProject(project: ProjectRecord): CatalogDocType[] {
  return CATALOG_DOC_TYPES.filter((dt) => {
    if (!dt.mandatory) return false;
    if (!dt.appliesTo.includes(project.kind)) return false;
    if (dt.requiresApis && !project.hasApis) return false;
    if (dt.requiresPersonalData && !project.handlesPersonalData) return false;
    return true;
  });
}

/**
 * Genera el nombre estándar del sistema:
 * PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN
 */
export function buildDocumentSystemName(
  projectCode: string,
  categoryCode: string,
  docTypeCode: string,
  isoDate: string,
  version: number,
): string {
  const datePart = isoDate.slice(0, 10);
  return `${projectCode}_${categoryCode}_${docTypeCode}_${datePart}_v${version}`;
}
