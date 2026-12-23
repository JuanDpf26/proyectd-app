# Lista de revisión por entrega (procedimiento de desarrollo seguro)

Antes de cada merge a `main`:

- [ ] Sin secretos en el código ni en el historial (gitleaks en verde).
- [ ] Toda ruta de la API autenticada y con rol exigido; solo `/health` es pública.
- [ ] Entradas validadas con zod; errores genéricos con código de solicitud.
- [ ] Las acciones administrativas quedan en auditoría (solo se agrega).
- [ ] Token solo en memoria en la web; nada sensible en la URL ni en localStorage.
- [ ] `pnpm audit` sin vulnerabilidades altas ni críticas.
- [ ] Pruebas pasando (typecheck, test, build).
- [ ] Datos ficticios; nada de la organización en el repo.
- [ ] Cambios de permisos de AWS solo con el mínimo privilegio necesario.
