# Ciclo de desarrollo de ProyecTD (MVP)

**Meta:** un MVP de práctica que **funciona en el ambiente de desarrollo (dev)**. No hay producción ni QA formal de la organización en esta etapa. Todo con datos ficticios, costo mínimo y la seguridad documentada.

```
1 Specs → 2 Implementación → 3 Testing → 4 Seguridad documentada → 5 Despliegue (dev) → 6 QA
```
Una fase no empieza sin cumplir la salida de la anterior. Si algo falla, se vuelve a la fase donde nació y se corrige primero la especificación.

## 1. Specs (esta carpeta)
- **Hace:** aclarar, especificar, planificar y dividir en tareas (`clarifications.md`, `spec.md`, `plan.md`, `tasks.md`).
- **Salida:** `spec.md` sin `[POR CONFIRMAR]` que afecten la fase y puerta de aprobación del plan firmada (plan.md, sección 10).
- **MVP:** solo la versión 1 de `spec.md` (sección 5). Lo de la versión 2 no se toca.

## 2. Implementación
- **Cómo:** una tarea de `tasks.md` a la vez, con los pasos y comandos de siempre (.md y .txt acumulados), código explícito y un commit local por tarea.
- **Orden:** Fase 0 → 1 → 2 (datos ficticios en memoria) → 4 (API real en local) → 5 parcial (AWS, a mano).
- **Salida:** DoD de `tasks.md` cumplida (TypeScript estricto, ESLint sin errores, criterios AC probados a mano, sin datos reales ni secretos).
- **Regla:** nada de herramientas de asistencia dentro del repositorio (constitución, prohibiciones).

## 3. Testing
Dos frentes, en este orden. Lo que se usa sale de las herramientas aprobadas por los lineamientos de desarrollo seguro; para un MVP se usa la versión liviana.

**3.1 Funcional**
| Herramienta | Qué prueba | Tarea |
|---|---|---|
| Vitest | Reglas: nombre del documento, avance, estados, validaciones de archivo, permisos por rol | T-041 |
| Playwright | Un flujo de punta a punta por rol (Super Admin, Soporte, Jefa, Ingeniero) | T-042 |
| Postman | Colección de la API con casos de seguridad (token ausente, rol incorrecto, entradas inválidas) | T-052 |

**3.2 Seguridad (marco de los lineamientos de desarrollo seguro)**
| Herramienta | Tipo | Qué revisa | Cuándo | Tarea |
|---|---|---|---|---|
| Gitleaks | Secretos | Historial y archivos del repo | Antes de cada commit (hook) y en CI | T-044 |
| `pnpm audit` y Dependabot (o Snyk) | SCA | Dependencias con fallas conocidas y licencias | Cada tarea y semanal | T-045 |
| ESLint + SonarLint (SonarQube cuando haya servidor) | SAST | Código inseguro y malos olores | Cada commit | T-046 |
| OWASP ZAP (baseline) | DAST | La app y la API corriendo en dev | Una vez por fase y antes del cierre | T-047 |
| Checkov y Trivy | IaC | `serverless.yml` y configuración de AWS | Cuando exista `infra/` | T-048 |

**Puerta de salida del testing (gate):** cero vulnerabilidades críticas y cero altas. Una alta solo pasa con plan compensatorio y aceptación de riesgo escrita; una crítica nunca. Las medias y bajas quedan en la matriz con fecha objetivo.

## 4. Seguridad documentada
Todo lo de seguridad queda escrito en `seguridad/` (en el repo: `docs/seguridad/`), con los formatos de esta carpeta:

| Documento | Contenido | Se escribe en |
|---|---|---|
| `01-activos-y-clasificacion.md` | Activos, clasificación de información, requisitos legales y riesgos | Fase 1 (borrador) y Fase 4 |
| `02-modelo-de-amenazas.md` | Modelo STRIDE por componente y controles de diseño | Fase 1 y se actualiza |
| `03-informe-pruebas-seguridad.md` | Resultados de SAST, SCA, DAST, secretos e IaC por fecha | Después de cada ronda de 3.2 |
| `04-matriz-vulnerabilidades.md` | Cada hallazgo: severidad, estado, responsable, fecha, evidencia | Continuo |
| `05-aceptacion-de-riesgos.md` | Riesgos aceptados con justificación y fecha de revisión | Solo si hace falta |
| `06-controles-implementados.md` | Qué control de la constitución se cumple y dónde (MFA, secretos, validación, auditoría, mínimo privilegio) | Fase 4 |

**Salida:** los 6 documentos completos, matriz sin críticas ni altas abiertas, y el informe de la práctica puede citar el resumen.

## 5. Despliegue (solo dev)
- **Ambiente:** `dev` en la cuenta personal de AWS, con Serverless Framework y un stage `dev`. No se crean `test` ni `prod`.
- **Pasos de AWS:** se explican y se hacen a mano (Budgets, Cognito, Bedrock con límites, S3, CloudFront).
- **Antes de desplegar:** gate del testing en verde y secretos fuera del repo (SSM Parameter Store).
- **Después:** humo (smoke test) en dev, alerta de presupuesto activa y plan de desmontaje (`serverless remove`).
- **Salida:** la PWA y el BackOffice funcionan en una URL de dev con los 4 roles y datos ficticios.

## 6. QA (MVP)
- **Qué se verifica:** cada criterio AC de `checklist.md` en dev, con evidencia (captura o resultado de prueba) y el resultado en `[x]`.
- **Qué se cubre:** los flujos F-01 a F-05, los casos límite EC-01 a EC-14 que apliquen a la versión 1, y los controles de seguridad de la sección 4.
- **Defectos:** se registran con severidad (crítico, alto, medio, bajo); críticos y altos se corrigen antes de cerrar.
- **Criterio de cierre del MVP:** 100 % de los AC de la versión 1 aprobados, 0 defectos críticos o altos abiertos, matriz de seguridad al día y demo completa grabada o paso a paso por rol.
- **Salida:** informe de QA corto (`07-informe-qa.md`) y checklist cerrado.

## Fuera del alcance del MVP
Producción, ambiente de QA formal de la organización, pruebas de penetración externas, SonarQube con servidor propio, WAF y alta disponibilidad.
