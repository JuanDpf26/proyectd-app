# Tareas: ProyecTD

Formato: `T-xxx · historia · descripción`. Cada tarea es pequeña (un paso de trabajo), toca pocos archivos y termina cuando cumple su criterio.

**Definición de terminado (DoD):** compila sin errores de TypeScript, ESLint sin errores, los criterios AC de la tarea se probaron a mano o con prueba automática, no hay datos reales ni secretos, `checklist.md` actualizado, commit local hecho y, si cambió algo de la especificación, `spec.md` actualizado en el mismo commit.

**Plantilla de tarea atómica:**
```
T-xxx · US-xx · Título
Archivos: ruta/a/archivo.ts (nuevo o editar)
Hace: una frase
Criterios: AC-xx.y, AC-xx.z, EC-xx
Prueba: cómo se verifica
```

Formato corto: `[x]` terminada, `[ ]` pendiente. El repositorio real se construye desde cero (diciembre 2026). Los pasos de la demo `CDC-ProyecTD-prueba` solo sirven de referencia; las tareas que se hicieron allí vuelven a quedar pendientes aquí hasta rehacerlas.

## Fase 0: base
- [x] T-001 · — · Repositorio local, monorepo pnpm y scaffold Vite + Tailwind (pasos 1 y 2)
- [x] T-002 · US-01 · Sesión ficticia, login con 4 usuarios, rutas por rol y layouts (paso 3)

## Fase 1: BackOffice con datos ficticios
- [x] T-010 · US-02 · Lista de usuarios con búsqueda y filtros (paso 4)
- [x] T-011 · US-02 · Crear usuario y activar o desactivar (paso 5)
- [ ] T-012 · US-07 · Lista y detalle de tickets (paso 6)
- [ ] T-013 · US-04, US-08 · Auditoría y salud del sistema (paso 7)
- [ ] T-014 · US-02 · Editar usuario y cambiar rol
- [ ] T-015 · US-03 · Restablecer acceso con confirmación
- [ ] T-016 · US-05 · Configuración del Super Admin
- [ ] T-017 · US-09 · Configuración de Soporte
- [ ] T-018 · US-06 · Perfil del BackOffice
- [ ] T-019 · — · Inicio del BackOffice con tarjetas y últimas acciones

## Fase 2: PWA con datos ficticios
- [ ] T-020 · US-10 · Proyectos: CRUD, estado y avance global (paso 8)
- [ ] T-021 · US-10 · Detalle de proyecto con pestañas Documentos, Notas y Equipo (paso 9)
- [ ] T-022 · US-11 · Equipo del proyecto: asignar y quitar ingenieros (paso 10)
- [ ] T-023 · US-12 · Categorías y plantillas (paso 11)
- [ ] T-024 · US-16 · Subir documento con sugerencia simulada de la IA (paso 12)
- [ ] T-025 · US-17 · Detalle de documento y versiones
- [ ] T-026 · US-13 · Aprobar o rechazar con motivo (paso 13)
- [ ] T-027 · US-15, US-13 · Avisos y recálculo del avance al revisar
- [ ] T-028 · US-18 · Buscar documentos
- [ ] T-029 · US-14 · Notas del proyecto
- [ ] T-030 · US-19 · Reportar un problema (crea tickets)
- [ ] T-031 · US-01 · Ingreso de la PWA y perfil
- [ ] T-032 · — · Instalación como PWA (manifest y service worker)

## Fase 3: testing y seguridad (antes de la nube; ver ciclo-de-desarrollo.md)
- [ ] T-040 · — · ESLint sin errores y TypeScript estricto
- [ ] T-041 · todas · Pruebas Vitest de reglas (usuarios, proyectos, documentos, nombre del archivo)
- [ ] T-042 · todas · Pruebas Playwright de un flujo por rol
- [ ] T-043 · — · Revisión de seguridad según la constitución
- [ ] T-044 · — · Gitleaks: hook pre-commit y revisión del historial
- [ ] T-045 · — · SCA: `pnpm audit` y Dependabot (o Snyk)
- [ ] T-046 · — · SAST: ESLint con reglas de seguridad y SonarLint
- [ ] T-047 · — · DAST: OWASP ZAP baseline contra la app en dev
- [ ] T-048 · — · IaC: Checkov y Trivy sobre `infra/` (cuando exista)
- [ ] T-049 · — · Documentar seguridad: completar `seguridad/01` a `06` y pasar el gate (0 críticas, 0 altas)

## Fase 4: API real en local
- [x] T-050 · — · Paquete `shared` con tipos y esquemas zod
- [ ] T-051 · — · API con serverless-offline y DynamoDB Local, rutas de usuarios y proyectos (parcial: hecha la base de seguridad y las rutas `/me` y `/users` con base en memoria; faltan DynamoDB Local, serverless-offline y proyectos)
- [ ] T-052 · — · Resto de rutas del contrato (plan.md, sección 5)
- [ ] T-053 · US-20 · `analyzeDocument()` en modo simulado y límites de tamaño
- [ ] T-054 · — · Reemplazar `src/api/*` por llamadas HTTP

## Fase 5: despliegue en dev (AWS, pasos manuales explicados; solo stage dev)
- [ ] T-060 · — · Cuenta, presupuesto y alertas (AWS Budgets)
- [ ] T-061 · — · Cognito con TOTP y roles
- [ ] T-062 · — · Despliegue de la API (Serverless Framework)
- [ ] T-063 · US-20 · Bedrock real con límites
- [ ] T-064 · — · S3 y CloudFront para la aplicación web
- [ ] T-065 · — · Prueba de punta a punta y cierre de costos

## Fase 7: QA del MVP en dev
- [ ] T-080 · todas · Ejecutar `checklist.md` completo en dev con evidencia
- [ ] T-081 · — · Registrar y cerrar defectos críticos y altos
- [ ] T-082 · — · Demo por rol (Super Admin, Soporte, Jefa, Ingeniero) y `seguridad/07-informe-qa.md`

## Fase 6: informe
- [ ] T-070 · — · Incrustar los 27 PNG de Stitch en las secciones 8.4.5 y 8.4.6
- [x] T-071 · — · Resolver la matriz de trazabilidad: queda fuera de la versión 1 (informe ajustado)
- [ ] T-072 · — · Casos de prueba (8.5.1) a partir de los criterios AC-xx

## Siguiente tarea detallada
Orden acordado (2026-12-21): primero todo el BackOffice, con la seguridad incluida, y cada pantalla conectada a la API real.

T-011 · US-02 · Crear usuario y activar o desactivar, conectado a la API
Archivos: `apps/web/src/api/http.ts` (cliente con token en memoria), `apps/web/src/api/users.ts` (llamadas a `/api/v1/users`), `apps/web/src/pages/admin/UsersPage.tsx` (formulario, botones y confirmación)
Hace: la interfaz deja de usar datos en memoria; el Super Admin crea un usuario (queda Invitado) y lo activa o desactiva con confirmación; no existe borrado.
Criterios: AC-02.1, AC-02.4, RN-02, EC-10
Prueba: con `pnpm dev` en `apps/api` y en `apps/web`, Carla crea un usuario ficticio, lo activa y lo desactiva; el último Super Admin no se puede desactivar.

Después, por orden: T-014 a T-019, T-012 y T-013 con sus rutas (`/audit`, `/tickets`, `/health`, `/settings`), el repositorio DynamoDB y serverless-offline, y las pruebas de seguridad de la Fase 3.
