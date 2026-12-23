import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileImage,
  FileSpreadsheet,
  FileText,
  Globe,
  Link2,
  Lock,
  Maximize2,
  Minimize2,
  Presentation,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DocumentStatus } from '../../types';
import { formatDate, formatDateTime } from '../../utils/format';
import { StatusBadge } from './StatusBadge';

export interface DocumentViewerVersion {
  version: number;
  systemName: string;
  uploadedAt: string;
  uploadedByName: string;
  status: DocumentStatus;
  reviewNote?: string;
}

export interface DocumentViewerData {
  id: string;
  title: string;
  systemName: string;
  projectName: string;
  projectCode?: string;
  categoryCode: string;
  categoryName: string;
  version: number;
  status: DocumentStatus;
  correctionRequested?: boolean;
  deliverableType: 'archivo' | 'enlace';
  resourceLabel: string;
  resourceUrl?: string;
  fileFormat?: string;
  fileSizeLabel?: string;
  authorName: string;
  uploadedAt: string;
  summary: string;
  tags: string[];
  notesText?: string;
  reviewNote?: string;
  history?: DocumentViewerVersion[];
}

export interface DocumentViewerProps {
  document: DocumentViewerData;
  compact?: boolean;
  className?: string;
}

type ViewerFormat = 'PDF' | 'DOCX' | 'XLSX' | 'PPTX' | 'PNG' | 'JPG' | 'HTTPS';
type SheetKey = 'resumen' | 'control' | 'versiones';

const ZOOM_STEPS = [75, 100, 125, 150] as const;
type ZoomLevel = (typeof ZOOM_STEPS)[number];

const ZOOM_WIDTH_CLASSES: Record<ZoomLevel, string> = {
  75: 'w-[75%] min-w-[260px] mx-auto',
  100: 'w-full',
  125: 'w-[125%] min-w-[680px]',
  150: 'w-[150%] min-w-[820px]',
};

const SHEET_TABS: { key: SheetKey; label: string }[] = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'control', label: 'Control' },
  { key: 'versiones', label: 'Versiones' },
];

const STATUS_TEXT: Record<DocumentStatus, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

function resolveFormat(doc: DocumentViewerData): ViewerFormat {
  if (doc.deliverableType === 'enlace') return 'HTTPS';
  const raw = (doc.fileFormat ?? 'PDF').trim().toUpperCase();
  if (raw === 'DOCX' || raw === 'DOC') return 'DOCX';
  if (raw === 'XLSX' || raw === 'XLS' || raw === 'CSV') return 'XLSX';
  if (raw === 'PPTX' || raw === 'PPT') return 'PPTX';
  if (raw === 'PNG') return 'PNG';
  if (raw === 'JPG' || raw === 'JPEG') return 'JPG';
  return 'PDF';
}

function getFormatIcon(format: ViewerFormat) {
  switch (format) {
    case 'XLSX':
      return FileSpreadsheet;
    case 'PPTX':
      return Presentation;
    case 'PNG':
    case 'JPG':
      return FileImage;
    case 'HTTPS':
      return Link2;
    default:
      return FileText;
  }
}

function getTotalPages(format: ViewerFormat): number {
  if (format === 'PDF' || format === 'DOCX' || format === 'PPTX') return 3;
  return 1;
}

function getSafeHost(url?: string): string {
  if (!url) return 'Enlace externo';
  try {
    const parsed = new URL(url);
    return parsed.hostname;
  } catch {
    return url;
  }
}

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function escapeCsvCell(value: string): string {
  const safe = value.replaceAll('"', '""');
  return `"${safe}"`;
}

function buildDownloadPayload(doc: DocumentViewerData, format: ViewerFormat) {
  const historyRows = doc.history ?? [];
  const baseName = doc.systemName.replaceAll(/[^A-Za-z0-9_-]/g, '_');

  if (format === 'XLSX') {
    const lines = [
      ['Campo', 'Valor'].map(escapeCsvCell).join(','),
      ['Código de sistema', doc.systemName].map(escapeCsvCell).join(','),
      ['Tipo documental', doc.title].map(escapeCsvCell).join(','),
      ['Proyecto', doc.projectName].map(escapeCsvCell).join(','),
      ['Categoría', `${doc.categoryCode} ${doc.categoryName}`].map(escapeCsvCell).join(','),
      ['Versión vigente', `v${doc.version}`].map(escapeCsvCell).join(','),
      ['Estado', STATUS_TEXT[doc.status]].map(escapeCsvCell).join(','),
      ['Autor', doc.authorName].map(escapeCsvCell).join(','),
      ['Fecha de carga', formatDateTime(doc.uploadedAt)].map(escapeCsvCell).join(','),
      ['Etiquetas', doc.tags.join(', ')].map(escapeCsvCell).join(','),
      ['Resumen', doc.summary].map(escapeCsvCell).join(','),
    ];
    if (historyRows.length > 0) {
      lines.push('');
      lines.push(['Versión', 'Código', 'Autor', 'Fecha', 'Estado', 'Observación'].map(escapeCsvCell).join(','));
      for (const h of historyRows) {
        lines.push(
          [
            `v${h.version}`,
            h.systemName,
            h.uploadedByName,
            formatDate(h.uploadedAt),
            STATUS_TEXT[h.status],
            h.reviewNote ?? '',
          ]
            .map(escapeCsvCell)
            .join(','),
        );
      }
    }
    return {
      filename: `${baseName}.csv`,
      mime: 'text/csv;charset=utf-8',
      content: lines.join('\n'),
    };
  }

  const lines = [
    'PROYECTD — FICHA DEL DOCUMENTO',
    '========================================',
    `Tipo documental : ${doc.title}`,
    `Código de sistema: ${doc.systemName}`,
    `Archivo / origen : ${doc.resourceLabel}`,
    `Formato          : ${format}${doc.fileSizeLabel ? ` (${doc.fileSizeLabel})` : ''}`,
    `Proyecto         : ${doc.projectName}`,
    `Categoría        : ${doc.categoryCode} ${doc.categoryName}`,
    `Versión vigente  : v${doc.version}`,
    `Estado           : ${STATUS_TEXT[doc.status]}${doc.correctionRequested ? ' (Corrección pedida)' : ''}`,
    `Autor            : ${doc.authorName}`,
    `Fecha de carga   : ${formatDateTime(doc.uploadedAt)}`,
    doc.resourceUrl ? `Enlace           : ${doc.resourceUrl}` : '',
    '',
    'RESUMEN',
    '----------------------------------------',
    doc.summary,
    '',
    `Etiquetas: ${doc.tags.join(', ') || 'Sin etiquetas'}`,
    doc.reviewNote ? `\nObservación de revisión:\n${doc.reviewNote}` : '',
    doc.notesText ? `\nNotas internas:\n${doc.notesText}` : '',
  ];

  if (historyRows.length > 0) {
    lines.push('', 'HISTORIAL DE VERSIONES', '----------------------------------------');
    for (const h of historyRows) {
      lines.push(
        `- v${h.version} | ${STATUS_TEXT[h.status]} | ${h.uploadedByName} | ${formatDate(h.uploadedAt)} | ${h.systemName}`,
      );
      if (h.reviewNote) lines.push(`  Nota: ${h.reviewNote}`);
    }
  }

  return {
    filename: `${baseName}.txt`,
    mime: 'text/plain;charset=utf-8',
    content: lines.filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n'),
  };
}

function getDeliverableChecks(doc: DocumentViewerData): { item: string; detail: string }[] {
  return [
    {
      item: 'Nomenclatura institucional',
      detail: `Código asignado: ${doc.systemName}.`,
    },
    {
      item: 'Clasificación documental',
      detail: `Asignado a ${doc.categoryCode} ${doc.categoryName} · ${doc.title}.`,
    },
    {
      item: 'Metadatos y etiquetas',
      detail:
        doc.tags.length > 0
          ? `Etiquetas verificadas: ${doc.tags.join(', ')}.`
          : 'Sin etiquetas adicionales registradas.',
    },
    {
      item: 'Trazabilidad de versión',
      detail: `Versión vigente v${doc.version} registrada por ${doc.authorName}.`,
    },
  ];
}

export function DocumentViewer({ document: doc, compact = false, className = '' }: DocumentViewerProps) {
  const format = useMemo(() => resolveFormat(doc), [doc]);
  const totalPages = getTotalPages(format);
  const FormatIcon = getFormatIcon(format);

  const [page, setPage] = useState(1);
  const [zoomIndex, setZoomIndex] = useState(1); // 100%
  const [activeSheet, setActiveSheet] = useState<SheetKey>('resumen');
  const [fullscreen, setFullscreen] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const expandBtnRef = useRef<HTMLButtonElement>(null);
  const closeModalBtnRef = useRef<HTMLButtonElement>(null);
  const wasFullscreenRef = useRef(false);

  // Reiniciar vista cuando cambia el documento seleccionado
  useEffect(() => {
    setPage(1);
    setZoomIndex(1);
    setActiveSheet('resumen');
    setDownloadMsg(null);
  }, [doc.id, doc.version]);

  // Gestión de teclado y foco en modo pantalla completa
  useEffect(() => {
    if (fullscreen) {
      wasFullscreenRef.current = true;
      closeModalBtnRef.current?.focus();

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          setFullscreen(false);
        } else if (e.key === 'ArrowLeft' && totalPages > 1) {
          setPage((p) => Math.max(1, p - 1));
        } else if (e.key === 'ArrowRight' && totalPages > 1) {
          setPage((p) => Math.min(totalPages, p + 1));
        }
      };

      const prevOverflow = window.document.body.style.overflow;
      window.document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);

      return () => {
        window.document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    if (wasFullscreenRef.current) {
      wasFullscreenRef.current = false;
      expandBtnRef.current?.focus();
    }
  }, [fullscreen, totalPages]);

  const zoomLevel: ZoomLevel = ZOOM_STEPS[zoomIndex];

  const handleDownload = () => {
    const payload = buildDownloadPayload(doc, format);
    const blob = new Blob([payload.content], { type: payload.mime });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = payload.filename;
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDownloadMsg(`Ficha descargada: ${payload.filename}`);
    window.setTimeout(() => setDownloadMsg(null), 3200);
  };

  const renderPaperContent = (isModal: boolean) => {
    const checks = getDeliverableChecks(doc);
    const history =
      doc.history && doc.history.length > 0
        ? doc.history
        : [
            {
              version: doc.version,
              systemName: doc.systemName,
              uploadedAt: doc.uploadedAt,
              uploadedByName: doc.authorName,
              status: doc.status,
              reviewNote: doc.reviewNote,
            },
          ];

    // ENLACE EXTERNO HTTPS
    if (format === 'HTTPS') {
      const safe = isSafeHttpsUrl(doc.resourceUrl);
      const host = getSafeHost(doc.resourceUrl);
      return (
        <div className="mx-auto max-w-2xl rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
          <div className="bg-accent px-4 py-3 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Lock className="h-4 w-4 shrink-0 text-accent-sky" aria-hidden="true" />
              <span className="text-xs font-medium truncate">{host}</span>
            </div>
            <span className="text-[11px] font-semibold tracking-wide text-accent-sky shrink-0">
              HTTPS
            </span>
          </div>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-lg bg-accent-tint text-accent flex items-center justify-center shrink-0">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h4 className="text-sm sm:text-base font-semibold text-ink break-words">
                  {doc.resourceLabel}
                </h4>
                <p className="text-xs font-mono text-ink-muted break-all">
                  {doc.resourceUrl ?? 'URL no disponible'}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-subtle/60 p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                Resumen del recurso
              </p>
              <p className="text-xs sm:text-sm text-ink leading-relaxed">{doc.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-secondary border-t border-line pt-3">
              <StatusBadge status={doc.status} />
              <span>Proyecto: {doc.projectName}</span>
              <span>Autor: {doc.authorName}</span>
              <span className="tabular-nums">v{doc.version}</span>
            </div>

            {safe && doc.resourceUrl ? (
              <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-[11px] text-ink-muted">
                  Por seguridad, los enlaces externos se abren en una pestaña nueva.
                </p>
                <a
                  href={doc.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover active:scale-[0.97] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shrink-0"
                >
                  <span>Abrir enlace</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <p className="text-xs text-err">
                La dirección registrada no utiliza el protocolo seguro HTTPS.
              </p>
            )}
          </div>
        </div>
      );
    }

    // HOJA DE CÁLCULO (XLSX)
    if (format === 'XLSX') {
      const sheetRows =
        activeSheet === 'resumen'
          ? [
              ['A1', 'Código de sistema', doc.systemName, doc.projectCode ?? doc.categoryCode, STATUS_TEXT[doc.status]],
              ['A2', 'Tipo documental', doc.title, doc.categoryName, `v${doc.version}`],
              ['A3', 'Proyecto', doc.projectName, doc.authorName, formatDate(doc.uploadedAt)],
              ['A4', 'Archivo fuente', doc.resourceLabel, doc.fileSizeLabel ?? 'N/D', 'XLSX'],
              ['A5', 'Etiquetas', doc.tags.join(', ') || 'Sin etiquetas', `${doc.tags.length} ét.`, 'Vigente'],
              ['A6', 'Resumen', doc.summary, 'IA sugerido', 'Revisar'],
            ]
          : activeSheet === 'control'
            ? checks.map((c, idx) => [`C${idx + 1}`, c.item, c.detail, `v${doc.version}`, 'Verificado'])
            : history.map((h, idx) => [
                `V${idx + 1}`,
                `v${h.version}`,
                h.systemName,
                `${h.uploadedByName} · ${formatDate(h.uploadedAt)}`,
                STATUS_TEXT[h.status],
              ]);

      const headers =
        activeSheet === 'resumen'
          ? ['Ref.', 'Campo', 'Valor', 'Referencia', 'Estado']
          : activeSheet === 'control'
            ? ['Ref.', 'Criterio', 'Detalle', 'Versión', 'Control']
            : ['Ref.', 'Versión', 'Código', 'Autor y fecha', 'Estado'];

      return (
        <div className="rounded-lg border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
          {/* Barra superior de hoja */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-subtle px-3 py-2 border-b border-line">
            <div className="flex items-center gap-1.5 text-xs font-medium text-accent">
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{doc.resourceLabel}</span>
            </div>
            <span className="text-[11px] font-mono text-ink-muted">
              fx: =CONTAR.REGISTROS({sheetRows.length})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-xs">
              <thead>
                <tr className="bg-accent text-white">
                  <th className="w-10 border-r border-white/20 px-2 py-2 text-center font-semibold">#</th>
                  {headers.map((head, idx) => (
                    <th
                      key={head}
                      className="border-r border-white/20 last:border-r-0 px-3 py-2 text-left font-semibold whitespace-nowrap"
                    >
                      <span className="text-accent-sky mr-1.5 font-mono text-[10px]">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sheetRows.map((row, rowIdx) => (
                  <tr key={`${activeSheet}-${rowIdx}`} className={rowIdx % 2 === 1 ? 'bg-subtle/40' : 'bg-surface'}>
                    <td className="border-r border-line bg-subtle/70 px-2 py-2.5 text-center font-mono text-[11px] text-ink-muted tabular-nums">
                      {rowIdx + 1}
                    </td>
                    {row.map((cell, cellIdx) => (
                      <td
                        key={`${activeSheet}-${rowIdx}-${cellIdx}`}
                        className={`border-r border-line last:border-r-0 px-3 py-2.5 align-top ${
                          cellIdx === 0
                            ? 'font-mono text-[11px] text-ink-muted whitespace-nowrap'
                            : cellIdx === 1
                              ? 'font-medium text-ink'
                              : 'text-ink-secondary'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pestañas de hojas */}
          <div
            role="tablist"
            aria-label="Hojas del libro"
            className="flex items-center gap-1 border-t border-line bg-subtle/75 px-2 py-1.5 overflow-x-auto"
          >
            {SHEET_TABS.map((sheet) => {
              const selected = activeSheet === sheet.key;
              return (
                <button
                  key={sheet.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveSheet(sheet.key)}
                  className={`min-h-[36px] px-3 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    selected
                      ? 'bg-surface text-accent border border-line-strong shadow-xs'
                      : 'text-ink-secondary hover:bg-surface/60 hover:text-ink border border-transparent'
                  }`}
                >
                  {sheet.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // PRESENTACIÓN (PPTX)
    if (format === 'PPTX') {
      return (
        <div className="mx-auto max-w-3xl aspect-[16/10] sm:aspect-[16/9] rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col">
          {page === 1 && (
            <div className="flex-1 bg-accent text-white p-6 sm:p-10 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-xs text-accent-sky">
                <span className="font-semibold tracking-wide uppercase">ProyecTD</span>
                <span className="font-mono">{doc.categoryCode} · v{doc.version}</span>
              </div>
              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-medium text-accent-sky">
                  {doc.projectName}
                </p>
                <h4 className="text-lg sm:text-2xl font-bold leading-tight text-white">
                  {doc.title}
                </h4>
                <p className="text-xs font-mono text-accent-sky break-all">{doc.systemName}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-accent-sky border-t border-white/20 pt-3">
                <span>Elaborado por {doc.authorName}</span>
                <span className="tabular-nums">{formatDate(doc.uploadedAt)}</span>
              </div>
            </div>
          )}

          {page === 2 && (
            <div className="flex-1 flex flex-col">
              <div className="bg-accent px-5 py-3 text-white flex items-center justify-between">
                <h4 className="text-sm sm:text-base font-semibold">Resumen ejecutivo</h4>
                <span className="text-xs text-accent-sky tabular-nums">Diapositiva 2</span>
              </div>
              <div className="flex-1 p-5 sm:p-8 flex flex-col justify-between gap-4 overflow-auto">
                <p className="text-xs sm:text-sm text-ink leading-relaxed">{doc.summary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {checks.slice(0, 4).map((c) => (
                    <div key={c.item} className="rounded-lg border border-line bg-subtle/60 p-2.5">
                      <p className="text-xs font-semibold text-accent">{c.item}</p>
                      <p className="text-[11px] text-ink-secondary mt-0.5">{c.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {page === 3 && (
            <div className="flex-1 flex flex-col">
              <div className="bg-accent-teal px-5 py-3 text-white flex items-center justify-between">
                <h4 className="text-sm sm:text-base font-semibold">Estado e historial</h4>
                <span className="text-xs text-accent-sky tabular-nums">Diapositiva 3</span>
              </div>
              <div className="flex-1 p-5 sm:p-8 space-y-3 overflow-auto">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={doc.status} />
                  <span className="text-xs text-ink-secondary">
                    {doc.categoryCode} {doc.categoryName}
                  </span>
                </div>
                <ul className="divide-y divide-line border border-line rounded-lg overflow-hidden">
                  {history.map((h) => (
                    <li key={`slide-${h.version}`} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-ink">v{h.version} · {h.uploadedByName}</span>
                      <StatusBadge status={h.status} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      );
    }

    // IMAGEN / MOCKUP (PNG / JPG)
    if (format === 'PNG' || format === 'JPG') {
      return (
        <div className="mx-auto max-w-3xl rounded-xl border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden">
          <div className="bg-subtle/80 border-b border-line px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink truncate">{doc.resourceLabel}</span>
            <span className="text-[11px] font-mono text-ink-muted shrink-0">
              {format} · Vista gráfica
            </span>
          </div>
          <div className="p-4 sm:p-6 bg-canvas">
            <div className="rounded-lg border border-accent-line bg-surface overflow-hidden shadow-xs">
              <div className="bg-accent px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent-sky/70" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-accent-cyan" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/80" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium text-white truncate max-w-[70%]">
                  {doc.title}
                </span>
              </div>
              <div className="p-4 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-accent-tint/70 border border-accent-line p-3 space-y-1">
                    <p className="text-[11px] font-semibold text-accent uppercase">Proyecto</p>
                    <p className="text-xs font-medium text-ink">{doc.projectName}</p>
                  </div>
                  <div className="rounded-lg bg-subtle border border-line p-3 space-y-1">
                    <p className="text-[11px] font-semibold text-ink-secondary uppercase">Categoría</p>
                    <p className="text-xs font-medium text-ink">{doc.categoryCode} {doc.categoryName}</p>
                  </div>
                  <div className="rounded-lg bg-subtle border border-line p-3 space-y-1">
                    <p className="text-[11px] font-semibold text-ink-secondary uppercase">Versión</p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-ink">v{doc.version}</span>
                      <StatusBadge status={doc.status} />
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-dashed border-line-strong bg-subtle/40 p-4 text-center space-y-1">
                  <FileImage className="h-7 w-7 text-accent mx-auto" aria-hidden="true" />
                  <p className="text-xs font-medium text-ink">{doc.summary}</p>
                  <p className="text-[11px] text-ink-muted font-mono">{doc.systemName}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // DOCUMENTO PAGINADO (PDF / DOCX)
    return (
      <article
        className={`mx-auto max-w-[780px] rounded-lg border border-line bg-surface shadow-[var(--shadow-card)] overflow-hidden flex flex-col ${
          isModal ? 'min-h-[68vh]' : compact ? 'min-h-[380px]' : 'min-h-[460px]'
        }`}
      >
        {/* Membrete institucional azul */}
        <div className="bg-accent px-5 sm:px-7 py-3.5 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-sky">
              ProyecTD · Control Documental
            </p>
            <p className="text-xs sm:text-sm font-semibold truncate">{doc.projectName}</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[11px] font-mono text-accent-sky block">
              {format} · v{doc.version}
            </span>
            <span className="text-[11px] text-white/90 tabular-nums">
              Página {page} de {totalPages}
            </span>
          </div>
        </div>

        {/* Cuerpo de página */}
        <div className="flex-1 px-5 sm:px-7 py-5 sm:py-6 space-y-5">
          {page === 1 && (
            <>
              <div className="border-b border-line pb-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                    {doc.categoryCode} {doc.categoryName}
                  </span>
                  <StatusBadge status={doc.status} />
                </div>
                <h4 className="text-base sm:text-lg font-bold text-ink leading-snug">
                  {doc.title}
                </h4>
                <p className="text-xs font-mono text-ink-muted break-all">{doc.systemName}</p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-line bg-subtle/50 p-4 text-xs">
                <div>
                  <dt className="font-semibold text-ink-secondary">Archivo entregado</dt>
                  <dd className="mt-0.5 text-ink break-all">{doc.resourceLabel}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-secondary">Responsable</dt>
                  <dd className="mt-0.5 text-ink">{doc.authorName}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-secondary">Fecha de carga</dt>
                  <dd className="mt-0.5 text-ink tabular-nums">{formatDateTime(doc.uploadedAt)}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-secondary">Tamaño y formato</dt>
                  <dd className="mt-0.5 text-ink tabular-nums">
                    {format} · {doc.fileSizeLabel ?? '1.2 MB'}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-accent">
                  1. Resumen ejecutivo
                </h5>
                <p className="text-xs sm:text-sm text-ink leading-relaxed">{doc.summary}</p>
              </div>

              {doc.tags.length > 0 && (
                <div className="space-y-1.5">
                  <h5 className="text-xs font-semibold uppercase tracking-wide text-accent">
                    2. Palabras clave
                  </h5>
                  <p className="text-xs text-ink-secondary">{doc.tags.join(' · ')}</p>
                </div>
              )}
            </>
          )}

          {page === 2 && (
            <>
              <div className="border-b border-line pb-3">
                <h4 className="text-sm sm:text-base font-bold text-ink">
                  3. Alcance y criterios de verificación
                </h4>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Lista de control correspondiente a {doc.categoryCode} {doc.categoryName}.
                </p>
              </div>

              <ul className="space-y-2.5">
                {checks.map((check) => (
                  <li
                    key={check.item}
                    className="flex items-start gap-2.5 rounded-lg border border-line bg-subtle/40 p-3"
                  >
                    <CheckCircle2
                      className="h-4 w-4 text-accent shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink">{check.item}</p>
                      <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                        {check.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              {(doc.notesText || doc.reviewNote) && (
                <div className="space-y-2 pt-1">
                  <h5 className="text-xs font-semibold uppercase tracking-wide text-accent">
                    4. Notas registradas
                  </h5>
                  {doc.reviewNote && (
                    <div className="rounded-lg border border-warn-line bg-warn-surface px-3.5 py-2.5 text-xs text-ink leading-relaxed">
                      <span className="font-semibold text-warn block mb-0.5">
                        Observación de revisión
                      </span>
                      {doc.reviewNote}
                    </div>
                  )}
                  {doc.notesText && (
                    <p className="text-xs text-ink-secondary bg-subtle/50 rounded-lg px-3.5 py-2.5 leading-relaxed">
                      {doc.notesText}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {page === 3 && (
            <>
              <div className="border-b border-line pb-3">
                <h4 className="text-sm sm:text-base font-bold text-ink">
                  5. Control de versiones y aprobaciones
                </h4>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Solo la versión vigente aprobada suma al avance del proyecto.
                </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full min-w-[460px] text-xs border-collapse">
                  <thead>
                    <tr className="bg-accent text-white">
                      <th className="px-3 py-2 text-left font-semibold">Versión</th>
                      <th className="px-3 py-2 text-left font-semibold">Responsable</th>
                      <th className="px-3 py-2 text-left font-semibold">Fecha</th>
                      <th className="px-3 py-2 text-left font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {history.map((h) => (
                      <tr key={`doc-ver-${h.version}`} className="bg-surface">
                        <td className="px-3 py-2.5 font-mono text-ink whitespace-nowrap">
                          v{h.version}
                          {h.version === doc.version ? ' (Vigente)' : ''}
                        </td>
                        <td className="px-3 py-2.5 text-ink">{h.uploadedByName}</td>
                        <td className="px-3 py-2.5 text-ink-secondary tabular-nums whitespace-nowrap">
                          {formatDate(h.uploadedAt)}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={h.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="rounded-lg border border-line bg-subtle/50 p-3 space-y-1 text-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Elaboración
                  </p>
                  <p className="font-semibold text-ink">{doc.authorName}</p>
                  <p className="text-ink-muted tabular-nums">{formatDateTime(doc.uploadedAt)}</p>
                </div>
                <div className="rounded-lg border border-line bg-subtle/50 p-3 space-y-1 text-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Estado de revisión
                  </p>
                  <StatusBadge status={doc.status} />
                  {doc.correctionRequested && <StatusBadge status="correccion_pedida" className="ml-2" />}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Pie de página */}
        <div className="border-t border-line bg-subtle/60 px-5 sm:px-7 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="font-mono truncate max-w-[75%]">{doc.systemName}</span>
          <span className="tabular-nums">
            {page} / {totalPages}
          </span>
        </div>
      </article>
    );
  };

  const renderToolbar = (isModal: boolean) => (
    <div className="bg-accent text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
      {/* Identificador de archivo */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-semibold tracking-wide shrink-0">
          <FormatIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{format}</span>
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-white truncate">{doc.resourceLabel}</p>
          <p className="text-[11px] text-accent-sky tabular-nums truncate">
            {format === 'HTTPS'
              ? getSafeHost(doc.resourceUrl)
              : `${doc.fileSizeLabel ?? '1.2 MB'} · v${doc.version}`}
          </p>
        </div>
      </div>

      {/* Controles del visor */}
      <div className="flex flex-wrap items-center gap-1 shrink-0">
        {totalPages > 1 && (
          <div className="inline-flex items-center rounded-md bg-white/10 overflow-hidden mr-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              aria-label="Página anterior"
              className="min-h-[44px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-2 text-xs font-medium tabular-nums select-none whitespace-nowrap">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              aria-label="Página siguiente"
              className="min-h-[44px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {format !== 'HTTPS' && (
          <div className="inline-flex items-center rounded-md bg-white/10 overflow-hidden mr-1">
            <button
              type="button"
              onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
              disabled={zoomIndex <= 0}
              aria-label="Reducir zoom"
              className="min-h-[44px] min-w-[38px] sm:min-h-[34px] sm:min-w-[32px] inline-flex items-center justify-center hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoomIndex(1)}
              aria-label="Restablecer zoom al 100 por ciento"
              className="min-h-[44px] sm:min-h-[34px] px-2 text-xs font-medium tabular-nums hover:bg-white/20 cursor-pointer inline-flex items-center gap-1"
            >
              <span>{zoomLevel}%</span>
              {zoomIndex !== 1 && <RotateCcw className="h-3 w-3 opacity-80" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
              disabled={zoomIndex >= ZOOM_STEPS.length - 1}
              aria-label="Aumentar zoom"
              className="min-h-[44px] min-w-[38px] sm:min-h-[34px] sm:min-w-[32px] inline-flex items-center justify-center hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleDownload}
          aria-label="Descargar ficha del documento"
          title={format === 'XLSX' ? 'Descargar tabla (.csv)' : 'Descargar ficha (.txt)'}
          className="min-h-[44px] min-w-[40px] sm:min-h-[34px] sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span className="hidden md:inline">Descargar</span>
        </button>

        {isModal ? (
          <button
            ref={closeModalBtnRef}
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Cerrar visor en pantalla completa"
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-md bg-white text-accent hover:bg-accent-tint cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            ref={expandBtnRef}
            type="button"
            onClick={() => setFullscreen(true)}
            aria-label="Abrir visor en pantalla completa"
            title="Pantalla completa"
            className="min-h-[44px] min-w-[40px] sm:min-h-[34px] sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-md bg-white text-accent hover:bg-accent-tint text-xs font-semibold cursor-pointer active:scale-[0.97] transition-[background-color,transform] duration-150"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Ampliar</span>
          </button>
        )}
      </div>
    </div>
  );

  const renderViewport = (isModal: boolean) => (
    <div
      className={`overflow-auto bg-subtle p-3 sm:p-5 ${
        isModal ? 'flex-1' : compact ? 'max-h-[460px]' : 'max-h-[600px]'
      }`}
    >
      <div className={format === 'HTTPS' ? 'w-full' : ZOOM_WIDTH_CLASSES[zoomLevel]}>
        {renderPaperContent(isModal)}
      </div>
    </div>
  );

  const renderFooter = () => (
    <div className="border-t border-line bg-surface px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
      <span>
        Vista previa generada a partir de los metadatos del documento en modo demostración.
      </span>
      {downloadMsg ? (
        <span role="status" className="font-medium text-ok flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{downloadMsg}</span>
        </span>
      ) : totalPages > 1 ? (
        <span className="hidden sm:inline">Usa las flechas ← → en pantalla completa.</span>
      ) : null}
    </div>
  );

  return (
    <>
      <div
        className={`rounded-xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)] ${className}`}
        aria-label={`Visor de documento: ${doc.title}`}
      >
        {renderToolbar(false)}
        {renderViewport(false)}
        {renderFooter()}
      </div>

      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visor en pantalla completa: ${doc.title}`}
          className="fixed inset-0 z-50 flex flex-col bg-surface animate-backdrop-enter"
        >
          {renderToolbar(true)}
          {renderViewport(true)}
          <div className="border-t border-line bg-surface px-4 py-2 flex items-center justify-between gap-2 text-xs text-ink-secondary">
            <span className="truncate">
              {doc.title} · {doc.projectName}
            </span>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-subtle cursor-pointer shrink-0"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Salir (Esc)</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
