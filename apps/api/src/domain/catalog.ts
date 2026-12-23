/** Catálogo estándar (specs/001-proyectd/catalogo-categorias-y-avance.md). */
export type ProjectKind = 'software' | 'proceso';
export type Condition = 'apis' | 'datos';

export interface Category { code: string; name: string; onlyKind?: ProjectKind }
export interface DocType {
  id: string;
  categoryCode: string;
  name: string;
  required: 'si' | 'no' | 'condicional';
  condition?: Condition;
  form: 'archivo' | 'enlace' | 'ambos';
}

export const CATEGORIES: Category[] = [
  { code: '01', name: 'Inicio y planeación' },
  { code: '02', name: 'Levantamiento de requerimientos' },
  { code: '03', name: 'Reuniones' },
  { code: '04', name: 'Diseño y requisitos técnicos' },
  { code: '05', name: 'Desarrollo y código', onlyKind: 'software' },
  { code: '06', name: 'Seguridad' },
  { code: '07', name: 'Pruebas' },
  { code: '08', name: 'Implementación y entrega' },
  { code: '09', name: 'Control de cambios y otros' },
];

const t = (id: string, categoryCode: string, name: string, required: DocType['required'], form: DocType['form'] = 'archivo', condition?: Condition): DocType =>
  ({ id, categoryCode, name, required, form, ...(condition ? { condition } : {}) });

export const DOC_TYPES: DocType[] = [
  t('acta-inicio', '01', 'Acta de inicio', 'si'),
  t('plan-trabajo', '01', 'Plan de trabajo y cronograma', 'si'),
  t('matriz-riesgos', '01', 'Matriz de interesados y riesgos', 'no'),
  t('contrato-sow', '01', 'Contrato o SOW', 'no'),
  t('doc-requerimientos', '02', 'Documento de requerimientos', 'si'),
  t('flujograma', '02', 'Flujograma del proceso', 'si'),
  t('historias-usuario', '02', 'Historias de usuario o especificación', 'no'),
  t('acta-reunion', '03', 'Acta de reunión', 'si'),
  t('grabacion', '03', 'Grabación de reunión', 'no', 'ambos'),
  t('req-tecnicos', '04', 'Requisitos técnicos de servicios e integraciones', 'si'),
  t('mockups', '04', 'Mockups', 'si', 'ambos'),
  t('arquitectura', '04', 'Diagrama de arquitectura', 'no'),
  t('modelo-datos', '04', 'Modelo de datos', 'no'),
  t('repositorio', '05', 'Repositorio y estructura del código', 'si', 'enlace'),
  t('guia-instalacion', '05', 'Guía de instalación y configuración', 'si'),
  t('doc-apis', '05', 'Documentación de APIs', 'condicional', 'ambos', 'apis'),
  t('notas-version', '05', 'Notas de versión', 'no'),
  t('revision-codigo', '05', 'Informe de revisión de código o análisis estático', 'no'),
  t('modelo-amenazas', '06', 'Modelo de amenazas o evaluación de seguridad', 'condicional', 'archivo', 'datos'),
  t('plan-pruebas', '07', 'Plan de pruebas', 'si'),
  t('informe-pruebas', '07', 'Informe de resultados de pruebas', 'si'),
  t('manual-usuario', '08', 'Manual de usuario', 'si'),
  t('manual-tecnico', '08', 'Manual técnico', 'no'),
  t('acta-entrega', '08', 'Acta de entrega y cierre', 'si'),
  t('solicitud-cambio', '09', 'Solicitud de cambio', 'no'),
  t('otros', '09', 'Otros documentos', 'no'),
];
