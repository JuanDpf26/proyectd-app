import { CATEGORIES, DOC_TYPES, type DocType, type ProjectKind } from './catalog.js';
import type { DocumentRecord, Project } from './types.js';

export type RequirementStatus = 'falta' | 'pendiente' | 'rechazado' | 'aprobado' | 'no_aplica';

export interface Requirement {
  typeId: string;
  name: string;
  categoryCode: string;
  form: DocType['form'];
  status: RequirementStatus;
  notApplicableReason?: string;
}

export interface Progress { approved: number; applicable: number; percent: number }

export function percentOf(approved: number, applicable: number): number {
  return applicable === 0 ? 0 : Math.round((approved / applicable) * 100);
}

const categoryApplies = (code: string, kind: ProjectKind) => {
  const c = CATEGORIES.find((x) => x.code === code);
  return !!c && (!c.onlyKind || c.onlyKind === kind);
};

/** Obligatorios que aplican a un proyecto según su tipo y sus datos (APIs, datos personales). */
export function mandatoryTypes(p: Pick<Project, 'kind' | 'hasApis' | 'handlesPersonalData'>): DocType[] {
  return DOC_TYPES.filter((d) => {
    if (!categoryApplies(d.categoryCode, p.kind)) return false;
    if (d.required === 'si') return true;
    if (d.required === 'condicional') return d.condition === 'apis' ? p.hasApis : p.handlesPersonalData;
    return false;
  });
}

function statusOf(docs: DocumentRecord[]): RequirementStatus {
  if (docs.some((d) => d.status === 'aprobado')) return 'aprobado';
  if (docs.some((d) => d.status === 'pendiente')) return 'pendiente';
  if (docs.some((d) => d.status === 'rechazado')) return 'rechazado';
  return 'falta';
}

export function requirementsOf(p: Project, docs: DocumentRecord[]): Requirement[] {
  return mandatoryTypes(p).map((d) => {
    const na = p.notApplicable[d.id];
    if (na) return { typeId: d.id, name: d.name, categoryCode: d.categoryCode, form: d.form, status: 'no_aplica', notApplicableReason: na.reason };
    return { typeId: d.id, name: d.name, categoryCode: d.categoryCode, form: d.form, status: statusOf(docs.filter((x) => x.typeId === d.id)) };
  });
}

/** Avance = obligatorios aprobados ÷ obligatorios aplicables (los "No aplica" salen del total). */
export function progressOf(reqs: Requirement[]): Progress {
  const applicable = reqs.filter((r) => r.status !== 'no_aplica');
  const approved = applicable.filter((r) => r.status === 'aprobado').length;
  return { approved, applicable: applicable.length, percent: percentOf(approved, applicable.length) };
}

/** Avance global: suma de aprobados ÷ suma de aplicables (no el promedio de porcentajes). */
export function globalProgress(list: Progress[]): Progress {
  const approved = list.reduce((s, x) => s + x.approved, 0);
  const applicable = list.reduce((s, x) => s + x.applicable, 0);
  return { approved, applicable, percent: percentOf(approved, applicable) };
}
