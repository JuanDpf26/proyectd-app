# Mapa de coherencia: planeación, especificación, plan e informe

Una sola fuente por tema. Si cambia algo, se cambia primero en la fuente y después en lo que depende de ella.

| Tema | Fuente (se edita aquí primero) | Depende de ella en el informe |
|---|---|---|
| Roles y funciones | `ProyecTD-planificacion-completa-v1.2.txt` secciones 2 y 3 → `spec.md` historias | 5.2, 5.3 · 8.3.5 actores · RF (8.2.1) |
| Requisitos funcionales | `spec.md` (RF-xx por historia) | 8.2.1 · tabla de trazabilidad pantallas ↔ RF (8.4.5, 8.4.6) |
| Reglas de negocio | Planificación sección 4 | 8.2.3 |
| Alcance y fuera de alcance | Planificación secciones 1 y 9 | 5 (alcance, 5.4) · 8.3.3 |
| Casos de uso, actividades, secuencia | `spec.md` flujos F-01 a F-05 | 8.2.5 (fuentes `.puml`) |
| Arquitectura y componentes | `plan.md` secciones 1 y 6 | 8.2.5.5 · 8.3.1, 8.3.2 |
| Stack | `plan.md` sección 2 / Planificación sección 7 | 8.3.6 tabla de herramientas · RNF |
| Modelo de datos | `plan.md` sección 4 | 8.4.1 diagrama · 8.4.2 diccionario |
| Pantallas | Planificación sección 6 + prompts de Stitch | 8.4.4 mapa · 8.4.5 y 8.4.6 |
| Cronograma | `tasks.md` fases | 7 (sprints) |
| Casos de prueba | `checklist.md` (criterios AC) | 8.5.1 |
| Calendario, costo y riesgos | Planificación v1.2 secciones 10 a 12 → `plan.md` secciones 8 y 9 | 7 (cronograma) |

## Cómo se hace un cambio (protocolo)
1. Anotar la duda o el cambio en `clarifications.md` (ID nuevo, estado ABIERTA).
2. Decidir y cerrarla con la decisión escrita.
3. Editar la fuente de la tabla de arriba y subir la versión (`spec.md` v0.x).
4. Ajustar lo que depende de ella, en este orden: `plan.md` → `tasks.md` y `checklist.md` → informe → código.
5. Un solo commit por cambio, con el ID de la clarificación en el mensaje.

## Correspondencia de identificadores
- Informe RF-01 a RF-18 ↔ spec `FR-xx` (mismo número) ↔ historias US-xx (ver paréntesis de cada historia).
- Informe RNF ↔ spec NFR-xx.
- Informe 8.5.1 CP-xx ↔ criterios AC-xx.y.
- Informe "Figura N" de pantallas ↔ archivos `NN-nombre.png` (numeración 01 a 27).

## Estado de coherencia (2026-12-09)
- Specs v0.3 alineadas con la Planificación v1.2: se agregaron reglas de negocio RN-01 a RN-12, alcance por versión, calendario, costo y las clarificaciones CL-16 a CL-21.
- Informe: tablas y estilos ya siguen la plantilla de la tesis (2026-12-07).

## Estado anterior (2026-12-01)
- Roles: Super Admin y Soporte (BackOffice), Jefa e Ingenieros (PWA), Agente de IA. Sin Supervisor. Coherente en planeación, spec e informe (5, 8.2 a 8.4).
- Matriz de trazabilidad: fuera de la versión 1. Informe ajustado (1, 5, 6.3, 7, glosario): la trazabilidad se entiende como historial de cada documento.
- IA: real con Bedrock y límites; simulada solo en local. Informe ajustado (RNF-10, 8.3.3, 8.3.6).
- Pendiente de ajustar cuando lleguen: PNG de Stitch (8.4.5 y 8.4.6), casos de prueba (8.5.1) y sección 10 (conclusiones).
