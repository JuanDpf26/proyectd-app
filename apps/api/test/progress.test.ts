import { describe, expect, it } from 'vitest';
import { globalProgress, mandatoryTypes, percentOf, progressOf, requirementsOf } from '../src/domain/progress.js';
import type { DocumentRecord, Project } from '../src/domain/types.js';

const base: Project = { id: 'p', name: 'P', description: '', startDate: '2026-01-01', endDate: '2026-12-31', kind: 'software', hasApis: false, handlesPersonalData: false, status: 'activo', engineerIds: [], notApplicable: {} };
const doc = (typeId: string, status: DocumentRecord['status']): DocumentRecord => ({ id: typeId + status, projectId: 'p', typeId, status, version: 1, uploadedBy: 'x', createdAt: '' });

describe('catálogo y obligatorios', () => {
  it('software: 13 obligatorios; con APIs y datos personales: 15', () => {
    expect(mandatoryTypes(base)).toHaveLength(13);
    expect(mandatoryTypes({ ...base, hasApis: true, handlesPersonalData: true })).toHaveLength(15);
  });
  it('proceso: 11 obligatorios y sin la categoría 05', () => {
    const m = mandatoryTypes({ ...base, kind: 'proceso' });
    expect(m).toHaveLength(11);
    expect(m.some((d) => d.categoryCode === '05')).toBe(false);
  });
});

describe('cálculo del avance', () => {
  it('solo cuentan los aprobados; pendiente y rechazado no suman', () => {
    const reqs = requirementsOf(base, [doc('acta-inicio', 'aprobado'), doc('plan-trabajo', 'pendiente'), doc('flujograma', 'rechazado')]);
    expect(progressOf(reqs)).toEqual({ approved: 1, applicable: 13, percent: 8 });
    expect(reqs.find((r) => r.typeId === 'plan-trabajo')?.status).toBe('pendiente');
    expect(reqs.find((r) => r.typeId === 'flujograma')?.status).toBe('rechazado');
    expect(reqs.find((r) => r.typeId === 'mockups')?.status).toBe('falta');
  });
  it('"No aplica" sale del total', () => {
    const p = { ...base, notApplicable: { mockups: { reason: 'No hay interfaz', at: '' } } };
    expect(progressOf(requirementsOf(p, [])).applicable).toBe(12);
  });
  it('una versión aprobada sigue contando si la nueva se rechaza', () => {
    const reqs = requirementsOf(base, [doc('acta-inicio', 'aprobado'), doc('acta-inicio', 'rechazado')]);
    expect(reqs.find((r) => r.typeId === 'acta-inicio')?.status).toBe('aprobado');
  });
  it('ejemplo de la especificación: 5 aprobados de 8 aplicables = 63 %', () => {
    expect(percentOf(5, 8)).toBe(63);
  });
  it('sin obligatorios aplicables: 0 %', () => {
    expect(progressOf([]).percent).toBe(0);
  });
  it('el avance global suma, no promedia', () => {
    expect(globalProgress([{ approved: 1, applicable: 2, percent: 50 }, { approved: 9, applicable: 18, percent: 50 }, { approved: 0, applicable: 1, percent: 0 }]))
      .toEqual({ approved: 10, applicable: 21, percent: 48 });
  });
});
