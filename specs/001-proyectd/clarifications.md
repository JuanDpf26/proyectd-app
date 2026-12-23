# Clarificaciones: ProyecTD

Se resuelven antes de planificar o codificar. Estado: CERRADA (con la decisión) o ABIERTA.

| ID | Pregunta | Estado | Decisión |
|---|---|---|---|
| CL-01 | ¿Super Admin y Soporte ven proyectos o documentos? | CERRADA | No. Administran solo el aplicativo. |
| CL-02 | ¿Qué es "eliminar" un usuario? | CERRADA | Desactivar (INACTIVE); no hay borrado definitivo. |
| CL-03 | ¿La IA es simulada o real? | CERRADA | Real desde la primera versión (Bedrock), con límites; simulada en local. |
| CL-04 | ¿Quién aprueba los documentos? | CERRADA | Solo la Jefa; el rechazo exige motivo. |
| CL-05 | ¿Qué ve el ingeniero? | CERRADA | Solo los proyectos donde está asignado. |
| CL-06 | ¿PWA y BackOffice son una o dos aplicaciones? | CERRADA | Una sola aplicación web, un despliegue (`/app` y `/admin`). |
| CL-07 | ¿Región de AWS? | CERRADA (2026-12-23) | us-east-1. |
| CL-08 | ¿Un usuario puede desactivarse a sí mismo? | CERRADA (por defecto) | No. |
| CL-09 | ¿Matriz de trazabilidad entre documentos? | CERRADA (por defecto) | Fuera de la versión 1. |
| CL-10 | ¿Voz en las anotaciones? | CERRADA | Versión posterior; en la 1 solo texto. |
| CL-11 | ¿Avance en tiempo real? | CERRADA | Versión posterior; en la 1 se recalcula al subir o aprobar. |
| CL-12 | ¿Qué hace el sistema si la IA falla o se pasa del límite? | CERRADA | Sigue con metadatos manuales y avisa a la persona. |
| CL-13 | ¿Acceso a GitHub y Actions? | ABIERTA | Depende de terceros; no bloquea el trabajo local. |
| CL-14 | ¿Fórmula del avance de un proyecto? | CERRADA (por defecto) | Documentos obligatorios APROBADOS ÷ documentos obligatorios totales. |
| CL-15 | ¿Tipos de archivo y tamaño máximo iniciales? | CERRADA (por defecto) | PDF, DOCX, XLSX, PNG, JPG, MP4 y TXT; 10 MB por archivo (configurable). |
| CL-16 | ¿Quién es el Super Admin y su suplente? | ABIERTA | Pendiente; EC-10 exige que siempre quede uno ACTIVE. |
| CL-17 | ¿Lista final de categorías y cuáles son obligatorias? ¿Se agregan Contrato y SOW? | ABIERTA | Pendiente; las obligatorias cuentan para el avance (CL-14). |
| CL-18 | ¿Qué eventos generan avisos? | ABIERTA | Propuesta: documento pendiente, aprobado, rechazado, proyecto detenido y ticket. |
| CL-19 | ¿Cuántos intentos fallidos del código antes del bloqueo (EC-11)? | ABIERTA | Propuesta: 5. |
| CL-20 | ¿El ingeniero recibe aviso también cuando se aprueba su documento? | ABIERTA | Propuesta: sí (la demo ya lo hace); la planificación solo menciona pendientes y rechazados. |
| CL-21 | ¿Cuándo se recalcula el avance? | CERRADA | Al subir y al aprobar un documento (RN-09). Con la fórmula de CL-14 el cambio visible ocurre al aprobar. |
| CL-22 | ¿El nombre del documento conserva mayúsculas y guiones del proyecto, categoría y tipo, o va todo en mayúsculas? | ABIERTA | Por defecto: se conservan sin tildes y con guiones en lugar de espacios (`buildDocumentName`). |

Las "por defecto" se cambian aquí y en `spec.md` si no sirven.
