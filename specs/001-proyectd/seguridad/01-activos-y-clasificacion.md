# Activos y clasificación de información

Estado: borrador · Responsable: persona desarrolladora · Fecha: ____ · Todo con datos ficticios.

| ID | Activo | Tipo | Clasificación | Dueño | Ubicación |
|---|---|---|---|---|---|
| A-01 | Cuentas de usuario y roles | Datos | Confidencial | Super Admin | Cognito y DynamoDB |
| A-02 | Documentos de proyecto y versiones | Datos | Interna | Jefa | S3 |
| A-03 | Metadatos, resúmenes y etiquetas | Datos | Interna | Jefa | DynamoDB |
| A-04 | Registros de auditoría | Datos | Confidencial | Super Admin | DynamoDB |
| A-05 | Tickets y comentarios | Datos | Interna | Soporte | DynamoDB |
| A-06 | Código fuente y configuración | Código | Interna | Persona desarrolladora | Repositorio |
| A-07 | Secretos y parámetros | Configuración | Restringida | Persona desarrolladora | SSM Parameter Store |
| A-08 | Modelo de IA y sus entradas | Servicio | Interna | Persona desarrolladora | Bedrock |

## Requisitos legales y de seguridad aplicables
- Protección de datos personales (Ley 1581 de 2012): se guardan nombre, correo y teléfono de usuarios; en el MVP son ficticios.
- Constitución de ProyecTD, puntos 2 y 3 (mínimo privilegio y seguridad desde el diseño).

## Riesgos iniciales
| ID | Riesgo | Probabilidad | Impacto | Tratamiento |
|---|---|---|---|---|
| R-01 | Un rol ve datos que no le corresponden | Media | Alto | Validación de rol en cada petición de la API; pruebas por rol |
| R-02 | Secretos en el repositorio | Media | Alto | Gitleaks en hook y CI; SSM |
| R-03 | Documento malicioso o demasiado grande | Media | Medio | Tipos y tamaño permitidos; análisis con límite de texto |
| R-04 | Costo inesperado en AWS (IA, almacenamiento) | Media | Medio | Límites, Budgets a $1, $5 y $10 |
| R-05 | Dependencias con fallas conocidas | Alta | Medio | SCA semanal y gate |
| R-06 | Respuesta de la IA incorrecta o inyección en el texto | Media | Medio | La persona confirma; el código arma el nombre; salida validada con zod |
