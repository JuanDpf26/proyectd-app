# Plan técnico: ProyecTD

Depende de: `spec.md` v0.3, `constitution.md` y la Planificación v1.2.

## 1. Arquitectura
Cliente-servidor serverless. Una sola aplicación web (PWA en `/app` y BackOffice en `/admin`) que consume una API REST en `/api/v1`.

```
Usuario → CloudFront → S3 (aplicación web)
Usuario → API Gateway (HTTP API) → Cognito (autoriza) → Lambda (Node 24)
Lambda → DynamoDB · S3 (documentos) · Bedrock (IA) · CloudWatch
```

## 2. Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind, React Router, TanStack Query, React Hook Form + zod, PWA instalable.
- **Backend:** Node.js 24 + TypeScript, Lambda arm64 256 MB, API Gateway HTTP API, Serverless Framework.
- **Datos:** DynamoDB bajo demanda; S3 con límite de tamaño y regla de limpieza.
- **Seguridad:** Cognito (TOTP, sin SMS); la API valida el rol en cada petición.
- **IA:** Bedrock, modelo pequeño, con límites de tamaño.
- **Operación:** CloudWatch Logs 7 a 14 días, AWS Budgets, región por confirmar (CL-07).
- **Desarrollo:** pnpm monorepo, DynamoDB Local, serverless-offline, Vitest, Playwright, ESLint, Stitch.

## 3. Estructura del repositorio
```
apps/web/            PWA y BackOffice (React)
apps/api/            Lambdas y rutas (por crear)
packages/shared/     tipos y esquemas zod compartidos (por crear)
infra/               serverless.yml (por crear)
specs/               esta carpeta
```
Estado actual: solo `apps/web` (rehecho desde cero: base, sesión ficticia, ingreso y layouts), con datos ficticios en memoria bajo `src/api/*`. Cada archivo de `src/api` se reemplazará por llamadas HTTP con la misma firma de funciones.

## 4. Modelo de datos
Entidades (campos en inglés): User, Project, ProjectMember, Category, DocumentType, Document, DocumentVersion, AiAnalysis, Review, Note, Ticket, TicketComment, AuditLog, Notice, AppSetting. Detalle en el informe, sección 8.4.2.

Estados: user INVITED, ACTIVE, INACTIVE · project Active, On_Hold, Closed · document PENDING, APPROVED, REJECTED · ticket OPEN, IN_PROGRESS, RESOLVED, CLOSED · prioridad LOW, MEDIUM, HIGH.

Nombre de documento: `PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN`, construido por el código, no por el modelo.

## 5. Contrato de la API (resumen, `/api/v1`)
| Recurso | Operaciones | Roles |
|---|---|---|
| `/users` | GET, POST, PATCH `{status, role, data}`, POST `/{id}/reset-access` | SUPER_ADMIN |
| `/audit` | GET con filtros | SUPER_ADMIN |
| `/settings` | GET, PUT | SUPER_ADMIN (seguridad y archivos), SUPPORT (avisos y umbrales) |
| `/me` | GET, PATCH | todos |
| `/tickets` | GET, POST, GET `/{id}`, PATCH, POST `/{id}/comments` | SUPPORT (todo); HEAD y ENGINEER (crear y ver los suyos) |
| `/health` | GET | SUPPORT |
| `/projects` | GET, POST, PATCH, DELETE, PUT `/{id}/members` | HEAD (escribe); ENGINEER (lee los suyos) |
| `/categories` | CRUD | HEAD (escribe); ENGINEER (lee) |
| `/projects/{id}/documents` | GET, POST `/upload-url`, POST `/analyze`, POST | HEAD, ENGINEER |
| `/documents/{id}/versions` | GET, POST | HEAD, ENGINEER |
| `/documents/{id}/review` | POST `{decision, reason}` | HEAD |
| `/search` | GET con filtros | HEAD, ENGINEER |
| `/notices` | GET, PATCH | HEAD, ENGINEER |
| `/projects/{id}/notes` | GET, POST | HEAD, ENGINEER |

Errores: JSON `{code, message, requestId}` con mensaje genérico; detalle solo en CloudWatch.

## 6. Flujo de carga con IA
1. La PWA pide una URL prefirmada y sube el archivo a S3.
2. `POST /analyze`: la Lambda lee el archivo, extrae el texto (con límite), llama a `analyzeDocument()`.
3. `analyzeDocument()` devuelve `{category, tags, summary}`; en local usa un simulador, en AWS usa Bedrock.
4. El código arma el nombre; la persona confirma o corrige; se guardan Document, DocumentVersion, AiAnalysis y AuditLog; se crea el Notice para la Jefa.

## 7. Decisiones
- D-01 Datos ficticios en memoria primero, API real después, con las mismas firmas.
- D-02 Una sola aplicación web para PWA y BackOffice (un despliegue).
- D-03 IA real desde la primera versión, con límites de costo.
- D-04 Sin VPC ni NAT: Lambda fuera de VPC y servicios por endpoint público con IAM.
- D-05 (2026-12-21) El repositorio real se construye desde cero y va directo a la API real: `packages/shared` y `apps/api` con DynamoDB Local; la interfaz se conecta a la API en lugar de usar datos en memoria. La persona desarrolladora lo pidió; reemplaza a D-01 desde esta fecha.

## 7.1 Alcance del MVP
Funciona en el ambiente dev (cuenta personal de AWS, stage dev, datos ficticios). No hay test ni prod. Ciclo completo en `ciclo-de-desarrollo.md`: specs, implementación, testing, seguridad documentada, despliegue y QA.

## 8. Calendario (9 sprints de 2 semanas, 16 nov 2026 a 21 mar 2027)
| Sprint | Hasta | Contenido | Fase de tasks.md |
|---|---|---|---|
| S1 | 29 nov | Informe, planeación y mockups | 6 |
| S2 | 13 dic | Repo, monorepo, CI, Cognito con MFA, API base y roles | 0, 4 |
| S3 | 27 dic | Usuarios y roles, invitación y registro, auditoría base | 1, 4 |
| S4 | 10 ene | Proyectos, asignación, categorías, plantillas y checklist | 2 |
| S5 | 24 ene | Documentos: subida a S3, versiones, descarga | 2, 4 |
| S6 | 7 feb | Agente de IA, avance, búsqueda | 2, 4 |
| S7 | 21 feb | Notas, tickets, avisos | 2 |
| S8 | 7 mar | Pruebas, seguridad, pulido, PWA y despliegue final | 3, 5 |
| S9 | 21 mar | Estabilización, manual, informe final y entrega | 6 |

Recorte si hay atraso: 1) avisos, 2) tickets, 3) búsqueda avanzada, 4) resumen del archivo. No se recorta: login con MFA, proyectos, documentos con versiones, auditoría.

## 9. Costo mínimo (resumen; precios por verificar)
Sin NAT, VPC, RDS, WAF, Secrets Manager (SSM estándar), SMS ni dominio propio. HTTP API, Lambda arm64 de 256 MB, logs de 7 a 14 días, DynamoDB bajo demanda, S3 con límites y ciclo de vida, Bedrock con modelo pequeño y límites. AWS Budgets a $1, $5 y $10. Estimado: $0 a $5 al mes. Desmontaje con `serverless remove`.

## 10. Puerta de aprobación del plan (antes de codificar una fase)
- [ ] La especificación no tiene `[POR CONFIRMAR]` que afecten esta fase.
- [ ] El stack usado está en la sección 2 y no rompe la constitución.
- [ ] Los datos de la fase están en el modelo (sección 4) y sus rutas en el contrato (sección 5).
- [ ] El costo estimado de la fase está dentro del presupuesto.
- [ ] Hay un criterio de aceptación probable para cada tarea.
- [ ] La persona desarrolladora aprobó: fecha y nota al final de este archivo.

Aprobaciones:
- Fase 1 y 2 (datos ficticios en memoria): aprobada.
- Fase 3 (calidad): pendiente.
- Fase 4 (API local): aprobada por Juan Diego Pinzón Fontecha, 2026-12-21 (confirmó el registro de su aprobación en la conversación).
- Fase 5 (AWS): pendiente.
