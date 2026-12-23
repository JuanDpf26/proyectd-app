# Informe de pruebas de seguridad

Una sección por ronda. Se completa después de cada ejecución de la sección 3.2 de `../ciclo-de-desarrollo.md`.

## Ronda ____ (fecha: ____ · versión del código: ____)
| Prueba | Herramienta y versión | Alcance | Resultado | Críticas | Altas | Medias | Bajas | Evidencia |
|---|---|---|---|---|---|---|---|---|
| Secretos | Gitleaks | Historial completo | | | | | | |
| Dependencias | pnpm audit / Dependabot | apps y packages | | | | | | |
| Código (SAST) | ESLint y SonarLint | apps/web y apps/api | | | | | | |
| App en ejecución (DAST) | OWASP ZAP baseline | URL de dev | | | | | | |
| Infraestructura | Checkov y Trivy | infra/ | | | | | | |
| Casos de seguridad de la API | Postman | /api/v1 | | | | | | |

**Gate:** 0 críticas y 0 altas abiertas → ☐ cumple ☐ no cumple
**Conclusión y acciones:** ____
