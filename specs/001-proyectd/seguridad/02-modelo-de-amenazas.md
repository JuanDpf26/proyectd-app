# Modelo de amenazas (STRIDE)

Estado: borrador · Se actualiza cuando cambie la arquitectura (plan.md, sección 1).

Componentes: PWA/BackOffice (React), CloudFront y S3, API Gateway, Cognito, Lambda, DynamoDB, S3 de documentos, Bedrock, CloudWatch.

| Componente | S Suplantación | T Manipulación | R Repudio | I Divulgación | D Denegación | E Elevación | Control |
|---|---|---|---|---|---|---|---|
| Ingreso (Cognito) | Robo de credenciales | — | Negar acciones | Enumeración de usuarios | Fuerza bruta | — | MFA con app autenticadora, mensajes genéricos, bloqueo temporal (CL-19) |
| API Gateway y Lambda | Token falso | Entradas alteradas | Acciones sin rastro | Errores con detalle | Ráfagas de peticiones | Rol manipulado | Validación completa del JWT, zod, errores genéricos con requestId, throttling, rol validado por petición |
| DynamoDB | — | Cambios directos | Auditoría editable | Lectura de otros proyectos | Consultas costosas | — | IAM mínimo por función, auditoría de solo escritura, consultas por clave |
| S3 de documentos | URL reutilizada | Archivo reemplazado | — | Acceso público | Subidas masivas | — | URL prefirmada de vida corta, bucket privado, cifrado, límite de tamaño, ciclo de vida |
| Bedrock (IA) | — | Inyección en el texto del documento | — | Envío de datos sensibles | Costo por abuso | — | Límite de texto, modelo pequeño, salida validada, la persona confirma |
| Aplicación web | Phishing | Script inyectado (XSS) | — | Token en almacenamiento | — | — | Escape por defecto de React, CSP, token en memoria, HTTPS |

## Controles de diseño (resumen)
Mínimo privilegio, verificación en dos pasos, sin secretos en el repo, validación de entradas, errores genéricos, auditoría inmodificable y límites de tamaño y costo.

## Amenazas aceptadas en el MVP
Ver `05-aceptacion-de-riesgos.md`.
