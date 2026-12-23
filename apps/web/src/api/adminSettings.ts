import { ApiError } from '../types';
import {
  appendAuditEntry,
  generateSupportCode,
  getMemorySession,
  waitLatency,
} from './store';

/**
 * Funciones asíncronas en memoria para C3 (Super Admin):
 * Seguridad, Configuración global, Integraciones y Cambios/Versiones.
 */

function requireSuperAdmin() {
  const session = getMemorySession();
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    throw new ApiError(
      'No cuentas con permiso para modificar estos ajustes administrativos.',
      generateSupportCode(),
      'ACCESO_DENEGADO',
    );
  }
  return session.user;
}

// ---------- SEGURIDAD ----------

export interface SecurityPolicy {
  mfaRequired: boolean;
  sessionDurationMinutes: number;
  passwordMinLength: number;
  requireUppercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
  maxCodeAttempts: number;
  lockoutMinutes: number;
}

export interface SecurityStatusSnapshot {
  lastReviewDate: string;
  criticalFindings: number;
  highFindings: number;
  pendingPatches: number;
}

export interface SecurityScreenData {
  policy: SecurityPolicy;
  status: SecurityStatusSnapshot;
}

let securityPolicyState: SecurityPolicy = {
  mfaRequired: true,
  sessionDurationMinutes: 60,
  passwordMinLength: 12,
  requireUppercase: true,
  requireNumbers: true,
  requireSymbols: true,
  maxCodeAttempts: 5,
  lockoutMinutes: 15,
};

const securityStatusSnapshot: SecurityStatusSnapshot = {
  lastReviewDate: '2026-12-16T15:30:00Z',
  criticalFindings: 0,
  highFindings: 1,
  pendingPatches: 2,
};

export async function fetchSecuritySettings(): Promise<SecurityScreenData> {
  requireSuperAdmin();
  await waitLatency(220);
  return {
    policy: { ...securityPolicyState },
    status: { ...securityStatusSnapshot },
  };
}

export async function saveSecurityPolicy(next: SecurityPolicy): Promise<SecurityPolicy> {
  const actor = requireSuperAdmin();
  await waitLatency(260);

  securityPolicyState = { ...next };

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Política de seguridad',
    detail: `2FA obligatoria: ${next.mfaRequired ? 'Sí' : 'No'}, sesión: ${next.sessionDurationMinutes} min, clave mín.: ${next.passwordMinLength}, intentos: ${next.maxCodeAttempts}.`,
    outcome: 'permitido',
  });

  return { ...securityPolicyState };
}

// ---------- CONFIGURACIÓN GLOBAL ----------

export interface GlobalConfigData {
  maxFileSizeMb: number;
  allowedFileTypes: string[];
  allowedEmailDomains: string[];
  allowedLinkDomains: string[];
  maintenanceEnabled: boolean;
  maintenanceMessage: string;
  auditRetentionMonths: number;
}

let globalConfigState: GlobalConfigData = {
  maxFileSizeMb: 25,
  allowedFileTypes: ['PDF', 'DOCX', 'XLSX', 'PPTX', 'PNG', 'JPG'],
  allowedEmailDomains: ['ejemplo.test'],
  allowedLinkDomains: ['git.ejemplo.test', 'docs.ejemplo.test'],
  maintenanceEnabled: false,
  maintenanceMessage:
    'Realizaremos mantenimiento programado el domingo de 02:00 a 04:00. El acceso se restablecerá al finalizar.',
  auditRetentionMonths: 24,
};

export async function fetchGlobalConfig(): Promise<GlobalConfigData> {
  requireSuperAdmin();
  await waitLatency(220);
  return {
    ...globalConfigState,
    allowedFileTypes: [...globalConfigState.allowedFileTypes],
    allowedEmailDomains: [...globalConfigState.allowedEmailDomains],
    allowedLinkDomains: [...globalConfigState.allowedLinkDomains],
  };
}

export async function saveGlobalConfig(next: GlobalConfigData): Promise<GlobalConfigData> {
  const actor = requireSuperAdmin();
  await waitLatency(260);

  globalConfigState = {
    ...next,
    allowedFileTypes: [...next.allowedFileTypes],
    allowedEmailDomains: [...next.allowedEmailDomains],
    allowedLinkDomains: [...next.allowedLinkDomains],
  };

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Configuración global',
    detail: `Máx. archivo: ${next.maxFileSizeMb} MB, mantenimiento: ${next.maintenanceEnabled ? 'Visible' : 'Oculto'}, retención: ${next.auditRetentionMonths} meses.`,
    outcome: 'permitido',
  });

  return fetchGlobalConfig();
}

// ---------- INTEGRACIONES Y CONTINUIDAD ----------

export type AiAgentMode = 'simulado' | 'real';

export interface AiAgentSettings {
  mode: AiAgentMode;
  textLimitChars: number;
  status: 'conectado' | 'simulado' | 'error';
}

export interface EmailServiceStatus {
  sender: string;
  status: 'operativo' | 'degradado';
}

export interface BackupRun {
  id: string;
  at: string;
  result: 'exitoso' | 'fallido';
  trigger: 'automático' | 'manual';
  sizeLabel: string;
}

export interface IntegrationsState {
  aiAgent: AiAgentSettings;
  emailService: EmailServiceStatus;
  backups: BackupRun[];
}

let integrationsState: IntegrationsState = {
  aiAgent: {
    mode: 'simulado',
    textLimitChars: 8000,
    status: 'simulado',
  },
  emailService: {
    sender: 'avisos@ejemplo.test',
    status: 'operativo',
  },
  backups: [
    {
      id: 'bkp-03',
      at: '2026-12-22T03:00:00Z',
      result: 'exitoso',
      trigger: 'automático',
      sizeLabel: '1.4 GB',
    },
    {
      id: 'bkp-02',
      at: '2026-12-21T03:00:00Z',
      result: 'exitoso',
      trigger: 'automático',
      sizeLabel: '1.4 GB',
    },
  ],
};

export async function fetchIntegrationsState(): Promise<IntegrationsState> {
  requireSuperAdmin();
  await waitLatency(220);
  return {
    aiAgent: { ...integrationsState.aiAgent },
    emailService: { ...integrationsState.emailService },
    backups: integrationsState.backups.map((b) => ({ ...b })),
  };
}

export async function saveAiAgentSettings(input: {
  mode: AiAgentMode;
  textLimitChars: number;
}): Promise<AiAgentSettings> {
  const actor = requireSuperAdmin();
  await waitLatency(240);

  integrationsState.aiAgent = {
    mode: input.mode,
    textLimitChars: input.textLimitChars,
    status: input.mode === 'real' ? 'conectado' : 'simulado',
  };

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Agente de IA',
    detail: `Modo: ${input.mode === 'real' ? 'Real' : 'Simulado'}, límite de texto: ${input.textLimitChars} caracteres.`,
    outcome: 'permitido',
  });

  return { ...integrationsState.aiAgent };
}

export async function triggerManualBackup(): Promise<BackupRun> {
  const actor = requireSuperAdmin();
  await waitLatency(380);

  const run: BackupRun = {
    id: `bkp-${String(integrationsState.backups.length + 2).padStart(2, '0')}`,
    at: new Date().toISOString(),
    result: 'exitoso',
    trigger: 'manual',
    sizeLabel: '1.4 GB',
  };

  integrationsState.backups.unshift(run);

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Respaldo manual',
    detail: `Respaldo ejecutado correctamente (${run.sizeLabel}).`,
    outcome: 'permitido',
  });

  return { ...run };
}

export async function submitRestorationRequest(reason: string): Promise<{ supportCode: string }> {
  const actor = requireSuperAdmin();
  await waitLatency(320);

  const trimmed = reason.trim();
  if (trimmed.length < 10) {
    throw new ApiError(
      'Describe brevemente el motivo de la restauración (mínimo 10 caracteres).',
      generateSupportCode(),
      'MOTIVO_INVALIDO',
    );
  }

  const supportCode = generateSupportCode();

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: 'Solicitud de restauración',
    detail: `Motivo: ${trimmed} · Referencia: ${supportCode}.`,
    outcome: 'permitido',
    supportCode,
  });

  return { supportCode };
}

// ---------- CAMBIOS Y VERSIONES ----------

export type ChangeType = 'parche' | 'mejora' | 'seguridad';

export const CHANGE_TYPE_LABELS: Record<ChangeType, string> = {
  parche: 'Parche',
  mejora: 'Mejora',
  seguridad: 'Cambio de seguridad',
};

export interface ChangeLogRecord {
  id: string;
  version: string;
  date: string;
  summary: string;
  type: ChangeType;
  approvedBy: string;
  sharedWithSupport: boolean;
}

const changeLogEntries: ChangeLogRecord[] = [
  {
    id: 'chg-004',
    version: '2.4.1',
    date: '2026-12-18T17:00:00Z',
    summary: 'Ajuste en el bloqueo temporal por intentos fallidos del código de verificación.',
    type: 'seguridad',
    approvedBy: 'Carla Ruiz',
    sharedWithSupport: true,
  },
  {
    id: 'chg-003',
    version: '2.4.0',
    date: '2026-12-09T11:30:00Z',
    summary: 'Exportación CSV de auditoría con codificación compatible para hojas de cálculo.',
    type: 'mejora',
    approvedBy: 'Iván Soto',
    sharedWithSupport: true,
  },
  {
    id: 'chg-002',
    version: '2.3.4',
    date: '2026-11-26T09:45:00Z',
    summary: 'Corrección de validación en enlaces https para repositorios con subrutas largas.',
    type: 'parche',
    approvedBy: 'Carla Ruiz',
    sharedWithSupport: false,
  },
  {
    id: 'chg-001',
    version: '2.3.0',
    date: '2026-11-10T16:15:00Z',
    summary: 'Incorporación de sugerencias automáticas de categoría y resumen al subir documentos.',
    type: 'mejora',
    approvedBy: 'Carla Ruiz',
    sharedWithSupport: true,
  },
];

// Lista compartida en memoria para que Soporte pueda consultar las novedades publicadas.
export const SUPPORT_NEWS_FROM_CHANGES: ChangeLogRecord[] = changeLogEntries.filter(
  (c) => c.sharedWithSupport,
);

export async function fetchChangeLog(): Promise<ChangeLogRecord[]> {
  requireSuperAdmin();
  await waitLatency(220);
  return changeLogEntries.map((c) => ({ ...c }));
}

export async function registerChangeLog(input: {
  version: string;
  summary: string;
  type: ChangeType;
  shareWithSupport: boolean;
}): Promise<ChangeLogRecord> {
  const actor = requireSuperAdmin();
  await waitLatency(260);

  const record: ChangeLogRecord = {
    id: `chg-${String(changeLogEntries.length + 1).padStart(3, '0')}`,
    version: input.version.trim(),
    date: new Date().toISOString(),
    summary: input.summary.trim(),
    type: input.type,
    approvedBy: actor.fullName,
    sharedWithSupport: input.shareWithSupport,
  };

  changeLogEntries.unshift(record);
  if (record.sharedWithSupport) {
    SUPPORT_NEWS_FROM_CHANGES.unshift(record);
  }

  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'Cambió configuración',
    category: 'cambio_configuracion',
    target: `Versión ${record.version}`,
    detail: `${CHANGE_TYPE_LABELS[record.type]}: ${record.summary}${record.sharedWithSupport ? ' · Publicado como novedad para Soporte.' : ''}`,
    outcome: 'permitido',
  });

  return { ...record };
}
