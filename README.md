# ProyecTD

PWA (`/app`) y BackOffice (`/admin`) para organizar y controlar la documentación de proyectos del área. Un agente de IA sugiere categoría, etiquetas y resumen; la persona decide.

Un solo repositorio (monorepo pnpm):

- `apps/web`: React + TypeScript + Vite + Tailwind. Estado: ingreso, layouts y guardas por rol, y módulo Super Admin (inicio, usuarios, auditoría) conectado a la API.
- `apps/api`: API Node/TypeScript (Hono, zod, jose). Local con `pnpm dev:api`; en AWS corre como Lambda (`src/lambda.ts`).
- `specs/001-proyectd`: planeación de roles, catálogo y avance, especificación, plan y seguridad.
- `docs/seguridad`: lista de revisión por entrega. `infra`: infraestructura como código (pendiente).

## Ejecutar en local

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm dev:api    # http://127.0.0.1:4000
pnpm dev:web    # http://localhost:3000
pnpm typecheck && pnpm test && pnpm build
```

Todos los datos son ficticios. Fuera de producción el ingreso usa `POST /api/v1/auth/dev-login`; en producción lo reemplaza Cognito (TOTP). El token vive solo en memoria.
