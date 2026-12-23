# Controles implementados

| Control (constitución) | Dónde se cumple | Evidencia | Estado |
|---|---|---|---|
| MFA con app autenticadora, sin SMS | Cognito; US-01 | Prueba de ingreso | ☐ |
| Mínimo privilegio y rol validado en la API | Middleware de la API; RN-03, RN-04 | Pruebas por rol (Vitest, Postman) | ☐ |
| Sin secretos en el repositorio | Gitleaks; SSM | Informe de la ronda | ☐ |
| Entradas validadas | zod en API y formularios | Pruebas de entradas inválidas | ☐ |
| Errores genéricos con requestId | Manejador central | Prueba de error | ☐ |
| Auditoría inmodificable | Tabla de auditoría; RN-12 | Prueba de solo escritura | ☐ |
| Límites de tamaño y texto a la IA | Configuración; EC-01, EC-04 | Prueba con archivos grandes | ☐ |
| Cifrado en tránsito y en reposo | HTTPS, S3 y DynamoDB | Configuración revisada con Checkov | ☐ |
| Dependencias al día | Dependabot; gate | Informe de la ronda | ☐ |
| Costo controlado | Budgets, retención de logs | Captura de alertas | ☐ |
