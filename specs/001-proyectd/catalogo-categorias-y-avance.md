# ProyecTD — Categorías, tipos de documento y cálculo del avance

Propuesta para aprobar. Marca con ✏️ lo que quieras cambiar. Parte del catálogo estándar de las specs (8 categorías, 16 tipos) con ajustes.

## 1. Catálogo estándar

Cada proyecto nace con estas categorías. **Obligatorio** = cuenta para el avance. **Responsable** = quién suele aportarlo (el sistema solo lo sugiere). **Forma** = archivo, o enlace (https, p. ej. al repositorio).

| # | Categoría | Tipo de documento | Obligatorio | Forma | Responsable |
|---|---|---|:-:|:-:|---|
| 01 | Inicio y planeación | Acta de inicio | Sí | Archivo | Jefa |
| 01 | | Plan de trabajo y cronograma | Sí | Archivo | Jefa |
| 01 | | Matriz de interesados y riesgos | No | Archivo | Jefa |
| 01 | | Contrato o SOW | No | Archivo | Jefa |
| 02 | Levantamiento de requerimientos | Documento de requerimientos | Sí | Archivo | Jefa |
| 02 | | Flujograma del proceso | Sí | Archivo | Jefa |
| 02 | | Historias de usuario o especificación | No | Archivo | Ingeniero |
| 03 | Reuniones | Acta de reunión (al menos una) | Sí | Archivo | Jefa |
| 03 | | Grabación de reunión | No | Archivo o enlace | Jefa |
| 04 | Diseño y requisitos técnicos | Requisitos técnicos de servicios e integraciones | Sí | Archivo | Ingeniero |
| 04 | | Mockups | Sí | Archivo o enlace | Ingeniero |
| 04 | | Diagrama de arquitectura | No | Archivo | Ingeniero |
| 04 | | Modelo de datos | No | Archivo | Ingeniero |
| 05 | **Desarrollo y código** (solo proyectos de software) | Repositorio y estructura del código | Sí | Enlace | Ingeniero |
| 05 | | Guía de instalación y configuración | Sí | Archivo | Ingeniero |
| 05 | | Documentación de APIs (OpenAPI, Postman) | Condicional (tiene APIs) | Archivo o enlace | Ingeniero |
| 05 | | Notas de versión | No | Archivo | Ingeniero |
| 05 | | Informe de revisión de código o análisis estático | No | Archivo | Ingeniero |
| 06 | Seguridad | Modelo de amenazas o evaluación de seguridad | Condicional (datos personales o sensibles) | Archivo | Ingeniero |
| 07 | Pruebas | Plan de pruebas | Sí | Archivo | Ingeniero |
| 07 | | Informe de resultados de pruebas | Sí | Archivo | Ingeniero |
| 08 | Implementación y entrega | Manual de usuario | Sí | Archivo | Ingeniero |
| 08 | | Manual técnico | No | Archivo | Ingeniero |
| 08 | | Acta de entrega y cierre | Sí | Archivo | Jefa |
| 09 | Control de cambios y otros | Solicitud de cambio | No | Archivo | Todos |
| 09 | | Otros documentos | No | Archivo | Todos |

**Datos del proyecto que activan lo condicional** (la Jefa los marca al crearlo y puede cambiarlos):
- **Tipo:** Software o Proceso. En un proyecto de Proceso la categoría 05 no aplica y no cuenta.
- **Tiene APIs:** vuelve obligatoria la Documentación de APIs.
- **Maneja datos personales o sensibles:** vuelve obligatorio el tipo de Seguridad.

**Recuento de obligatorios (proyecto de Software):** 01 → 2, 02 → 2, 03 → 1, 04 → 2, 05 → 2 (3 con APIs), 06 → 0 (1 con datos personales), 07 → 2, 08 → 2, 09 → 0. Total **13**, hasta **15** con APIs y datos personales. Un proyecto de Proceso queda en **11**.

**Sobre el código:** la plataforma no guarda el código, guarda la evidencia: el enlace al repositorio y su documentación. Un enlace solo se acepta si es https y de un dominio permitido en la configuración del Super Admin (p. ej. el del repositorio de la organización).

## 2. Estado de cada requisito del proyecto

Cada tipo obligatorio muestra uno de estos estados en el Resumen del proyecto:

| Estado | Significado | ¿Cuenta para el avance? |
|---|---|:-:|
| Falta | Aún no hay documento | No |
| Pendiente | Subido, esperando revisión | No |
| Rechazado | La Jefa lo rechazó con motivo | No |
| Aprobado | Versión vigente aprobada | **Sí** |
| No aplica | La Jefa lo excluyó con motivo | Sale del cálculo |

## 3. Cómo se calcula el avance

- **Avance del proyecto** = obligatorios **aprobados** ÷ obligatorios **aplicables** (los marcados "No aplica" no cuentan en el total).
- **Avance por categoría** = lo mismo, solo dentro de la categoría; las categorías sin obligatorios (08) no muestran porcentaje.
- **Avance global** (de la Jefa) = suma de aprobados ÷ suma de aplicables de todos los proyectos Activos (no el promedio de porcentajes), para que un proyecto grande pese más.
- **Versiones:** cuenta la versión vigente aprobada. Si sube una versión nueva de un documento ya aprobado, la anterior sigue contando hasta que la nueva se apruebe; si la nueva se rechaza, la aprobada anterior sigue vigente.
- **Acta de reunión:** cuenta una vez, con al menos una aprobada.
- **Sin obligatorios aplicables:** avance 0 % con mensaje de ayuda.
- Se recalcula al subir y al revisar un documento y al marcar o quitar "No aplica".
- Todos los obligatorios pesan lo mismo ✏️.

Ejemplo: proyecto con 9 obligatorios, 5 aprobados, 1 pendiente, 1 marcado "No aplica" → 5 ÷ 8 = **63 %**.

## 4. Reglas de uso

- Solo la Jefa edita el catálogo (crear, renombrar, marcar obligatorio) y marca "No aplica" (siempre con motivo, queda en auditoría).
- Cambiar el catálogo estándar afecta a los **proyectos nuevos**; los existentes conservan su estructura salvo que la Jefa los actualice a mano.
- Un tipo con documentos subidos no se elimina; se archiva.
- El agente de IA solo propone categoría y tipo del catálogo del proyecto; nunca crea categorías nuevas.
- El nombre del documento se arma con proyecto, categoría, tipo, fecha y versión: `PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN`.
- **Cerrar el proyecto no exige tener todos los documentos:** la Jefa puede cerrar con documentos faltantes escribiendo un motivo; los faltantes quedan registrados en el cierre y en auditoría, y el avance final se conserva tal cual.

## 5. Decisiones

Cerradas (2026-12-22): Contrato o SOW opcional; Seguridad condicional a datos personales; pesos iguales; "No aplica" con motivo; Flujograma del proceso obligatorio; Mockups obligatorios (separados del diagrama de arquitectura); cierre de proyecto sin exigir todos los documentos, con motivo; categoría de Desarrollo y código con evidencia (enlace al repositorio, guía de instalación, documentación de APIs) que sí cuenta para el avance.

Abierta ✏️: semáforo de riesgo del avance (propuesta: después del MVP).
