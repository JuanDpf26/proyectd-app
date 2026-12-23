# Spec-driven development en ProyecTD

Versión de las specs: 0.4 (2026-12-09), alineadas con la Planificación v1.2.

La especificación manda: primero se escribe y se aprueba qué se construye, después cómo, y al final el código. Si algo cambia, se cambia primero la especificación.

## Estructura (copiar a la raíz del repo, carpeta `specs/`)

```
specs/
  README.md               este archivo
  constitution.md         reglas que no cambian (seguridad, costo, datos ficticios, pnpm)
  001-proyectd/
    spec.md               QUÉ y POR QUÉ: historias, criterios de aceptación, fuera de alcance
    plan.md               CÓMO: stack, arquitectura, modelo de datos, API
    clarifications.md     preguntas y decisiones, antes de planificar
    tasks.md              tareas pequeñas y ordenadas, con estado
    checklist.md          criterios de aceptación y su verificación
    informe-mapa.md       qué fuente alimenta cada sección del informe y cómo cambiar algo
    ciclo-de-desarrollo.md  fases del MVP: specs, implementación, testing, seguridad, despliegue y QA
    seguridad/            documentos de seguridad (01 a 07), se completan durante el ciclo
```

## Flujo de trabajo (por cada funcionalidad)

0. **Aclarar:** las dudas se escriben en `clarifications.md` y se cierran antes de seguir.
1. **Especificar:** se escribe o ajusta la historia en `spec.md` con sus criterios de aceptación. Lo dudoso se marca `[POR CONFIRMAR]`.
2. **Planificar:** se ajusta `plan.md` solo si cambia la arquitectura, el modelo de datos o la API, y se pasa su puerta de aprobación (sección 8).
3. **Dividir:** se agregan tareas en `tasks.md`, cada una con su historia (US-xx) y su criterio de terminado.
4. **Implementar:** una tarea a la vez, con los pasos y comandos de siempre (.md y .txt acumulados).
5. **Verificar:** cada criterio de aceptación se prueba (Vitest o Playwright cuando existan) y se marca la tarea.
6. **Actualizar:** si el código obligó a cambiar algo, se corrige la especificación en el mismo commit.

## Reglas de edición

- Un identificador nunca se reutiliza: US-xx (historias), AC-xx.y (criterios), T-xxx (tareas), FR-xx (requisitos del informe).
- Los nombres de campos van en inglés camelCase; los textos de pantalla, en español.
- El informe de práctica sale de `spec.md` y `plan.md`; no al revés. No nombra documentos internos de la clínica.
