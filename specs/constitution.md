# Constitución de ProyecTD

Reglas que se cumplen en toda tarea. Cambiarlas exige una decisión explícita y un commit propio.

1. **Datos ficticios siempre.** Nunca datos reales en desarrollo, pruebas ni capturas. Correos de prueba a la cuenta personal del desarrollador.
2. **Mínimo privilegio.** Los roles están separados: Super Admin y Soporte administran solo el aplicativo (sin ver proyectos ni documentos); Jefa e Ingenieros trabajan con proyectos y documentos. La API valida el rol en cada petición; ocultar un botón no es protección.
3. **Seguridad desde el diseño.** Verificación en dos pasos con app autenticadora (sin SMS), sin secretos en el repositorio, entradas validadas con zod, errores genéricos al usuario y detalle solo en logs, auditoría de las acciones administrativas.
4. **Costo mínimo.** Servicios serverless bajo demanda, límites de tamaño de archivo y de texto enviado a la IA, retención corta de logs, alertas en AWS Budgets. Quedan fuera NAT Gateway, VPC, RDS, WAF, Secrets Manager y dominio propio.
5. **Primero local.** Todo se construye y prueba en local (DynamoDB Local, serverless-offline, datos en memoria). Los pasos en AWS los hace la persona a mano y quedan explicados.
6. **Un solo gestor y una sola base de código.** pnpm y monorepo; TypeScript estricto; ESLint sin errores antes de cada commit.
7. **"Eliminar" usuario es desactivar,** para conservar el historial de auditoría.
8. **La IA propone, la persona decide.** El agente sugiere categoría, nombre, etiquetas y resumen; la persona confirma o corrige, y la Jefa aprueba o rechaza el documento.
9. **Trazabilidad.** Todo código se enlaza a una tarea; toda tarea, a una historia; toda historia, a un requisito.
10. **Español para la persona usuaria, inglés para el código.**

## Convenciones
- Campos de datos en inglés camelCase; textos de pantalla en español; commits en español con prefijo (feat, fix, docs, test, chore).
- Archivos: componentes y páginas en PascalCase (`UsersPage.tsx`), módulos en camelCase (`users.ts`), rutas en minúscula.
- Una carpeta por área: `pages/admin`, `pages/app`, `api`, `layouts`, `auth`.
- Estilo visual: azul #1E3A8A (principal), #1D4ED8 (acento), fondo #F8FAFC; Tailwind, sin librerías de componentes extra.

## Prohibiciones (no se hacen sin aprobación escrita en esta carpeta)
- Cambiar el stack, agregar servicios de AWS fuera de la lista o usar otro gestor de paquetes.
- Agregar roles, estados, campos o pantallas que no estén en `spec.md`.
- Guardar secretos, tokens o datos reales en el código, en el repositorio o en capturas.
- Desactivar o saltarse validaciones, auditoría o verificación de rol "para probar".
- Dar a Super Admin o Soporte acceso a proyectos o documentos.
- Guardar nada de IA (instrucciones, historial) dentro del repositorio.

## Quién decide qué
- **Persona desarrolladora:** alcance, roles, datos, decisiones de costo y de AWS.
- **Asistente (IA):** propone y redacta dentro del marco; si algo no está en la especificación, lo marca `[POR CONFIRMAR]` y no lo inventa.
