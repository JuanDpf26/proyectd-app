export type ProjectStatus = 'activo' | 'en_pausa' | 'cerrado';
export type RequirementStatus = 'falta' | 'pendiente' | 'rechazado' | 'aprobado' | 'no_aplica';

export interface Progress { approved: number; applicable: number; percent: number }

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  kind: 'software' | 'proceso';
  hasApis: boolean;
  handlesPersonalData: boolean;
  status: ProjectStatus;
  engineerIds: string[];
  progress: Progress;
  pending: number;
}

export interface Requirement {
  typeId: string;
  name: string;
  categoryCode: string;
  form: 'archivo' | 'enlace' | 'ambos';
  status: RequirementStatus;
  notApplicableReason?: string;
}

export interface ProjectDetail extends ProjectSummary {
  engineers: { id: string; fullName: string }[];
  closure?: { reason: string; missing: string[]; at: string };
  categories: { code: string; name: string; progress: Progress; requirements: Requirement[] }[];
}

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = { activo: 'Activo', en_pausa: 'En pausa', cerrado: 'Cerrado' };
export const KIND_LABEL = { software: 'Software', proceso: 'Proceso' } as const;
