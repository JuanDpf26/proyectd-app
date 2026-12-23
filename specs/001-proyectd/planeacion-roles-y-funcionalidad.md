# ProyecTD — Planeación de roles, pantallas y funcionalidad

Versión de trabajo para aprobar antes de construir. Marca con ✏️ lo que quieras cambiar.

## 1. Qué es
Aplicación para organizar y controlar la documentación de los proyectos del área de Transformación Digital: estructura estándar, nombres automáticos, versiones, aprobación y avance, con un agente de IA que sugiere la clasificación.

Dos activos en un solo despliegue:
- **PWA** (`/app`, primero celular): uso diario de la Jefa y los Ingenieros.
- **BackOffice** (`/admin`, escritorio): administra solo el aplicativo.

## 2. Roles

| Rol | Activo | Qué hace | Qué NO ve |
|---|---|---|---|
| Super Admin | BackOffice | Identidades y roles, seguridad, configuración global, integraciones, auditoría | Proyectos, documentos, tickets |
| Soporte | BackOffice | Tickets, salud y incidentes, guías de ayuda, avisos y umbrales | Proyectos, documentos, usuarios, auditoría |
| Jefa (HEAD) | PWA | Proyectos, equipos, categorías y plantillas, revisión de documentos, seguimiento de avance, reportes, notas | BackOffice |
| Ingeniero (ENGINEER) | PWA | Sus proyectos, subir documentos y versiones, responder correcciones, proponer "No aplica", búsqueda, notas | Proyectos donde no está asignado, BackOffice |
| Agente de IA | Sistema | Sugiere categoría, etiquetas y resumen; la persona decide | No es un usuario |

Estados de usuario: Invitado → Activo ⇄ Inactivo (no existe borrado). Siempre debe haber al menos un Super Admin activo.

## 3. Matriz de permisos

| Función | Super Admin | Soporte | Jefa | Ingeniero |
|---|:-:|:-:|:-:|:-:|
| Ingresar con correo, contraseña y código | ✔ | ✔ | ✔ | ✔ |
| Crear, editar, activar/desactivar usuarios | ✔ | — | — | — |
| Restablecer acceso de un usuario | ✔ | — | — | — |
| Reenviar o revocar invitaciones | ✔ | — | — | — |
| Cerrar sesiones activas de un usuario | ✔ | — | — | — |
| Desbloquear a quien superó los intentos del código | ✔ | — | — | — |
| Asignar o quitar el rol de Super Admin | ✔ | — | — | — |
| Ver y exportar auditoría (solo lectura) | ✔ | — | — | — |
| Configurar seguridad (2FA, sesión, contraseñas, intentos) | ✔ | — | — | — |
| Configurar archivos, dominios de correo y mensaje de mantenimiento | ✔ | — | — | — |
| Administrar integraciones (agente de IA, correo) | ✔ | — | — | — |
| Lanzar respaldos y solicitar restauraciones | ✔ | — | — | — |
| Ver estado de seguridad (hallazgos y parches) | ✔ | — | — | — |
| Registrar cambios de alto impacto y versiones | ✔ | — | — | — |
| Configurar avisos y umbral de la API | — | ✔ | — | — |
| Atender tickets (responder, notas internas, estado, prioridad, asignación) | — | ✔ | — | — |
| Escalar un ticket al Super Admin (acceso, bloqueo, rol) | — | ✔ | — | — |
| Reabrir tickets cerrados | — | ✔ | — | — |
| Usar respuestas guardadas y publicar guías de ayuda | — | ✔ | — | — |
| Ver métricas de atención | — | ✔ | — | — |
| Ver salud del sistema y registrar incidentes | — | ✔ | — | — |
| Publicar aviso de servicio a todos los usuarios (p. ej. lentitud) | — | ✔ | — | — |
| Crear, editar, cerrar proyectos | — | — | ✔ | — |
| Asignar ingenieros a proyectos | — | — | ✔ | — |
| Categorías y tipos de documento | — | — | ✔ | — |
| Aprobar o rechazar documentos (rechazo con motivo) | — | — | ✔ | — |
| Pedir una corrección con comentario sin rechazar | — | — | ✔ | — |
| Ver documentos obligatorios faltantes por proyecto | — | — | ✔ | — |
| Ver actividad y carga por ingeniero | — | — | ✔ | — |
| Exportar reporte de avance (PDF o CSV) | — | — | ✔ | — |
| Reasignar documentos o proyectos entre ingenieros | — | — | ✔ | — |
| Ver proyectos | — | — | todos | solo asignados |
| Subir documentos y versiones | — | — | — | ✔ |
| Responder una corrección pedida por la Jefa | — | — | — | ✔ |
| Retirar un documento propio que sigue Pendiente | — | — | — | ✔ |
| Ver qué obligatorios faltan en sus proyectos | — | — | ✔ | ✔ |
| Proponer "No aplica" para un obligatorio (la Jefa decide) | — | — | — | ✔ |
| Buscar documentos | — | — | ✔ | ✔ (sus proyectos) |
| Notas del proyecto | — | — | ✔ | ✔ |
| Avisos | — | — | ✔ | ✔ |
| Reportar un problema (ticket) | — | — | ✔ | ✔ |
| Perfil propio | ✔ | ✔ | ✔ | ✔ |

## 4. Pantallas por rol

### Comunes
1. Ingreso (correo, contraseña, código de 6 dígitos)
2. Primer ingreso del Invitado: asistente de datos + registro de la app autenticadora
3. Mi perfil: nombre y teléfono editables; rol solo lectura; cambiar contraseña; volver a registrar la autenticadora
4. Sin permiso (403), No encontrado (404), sesión vencida, error genérico con código de soporte

### Super Admin (BackOffice)
1. **Inicio:** usuarios por estado y rol, alertas de seguridad (bloqueados, invitaciones vencidas, un solo Super Admin activo) y últimas acciones.
2. **Usuarios:** lista con búsqueda y filtros; crear; editar y cambiar rol (incluido Super Admin); activar/desactivar; restablecer acceso; reenviar o revocar invitación; cerrar sesiones activas; desbloquear.
3. **Auditoría:** fecha y hora, quién, qué, detalle; filtros por persona, acción y fechas; exportar a CSV; solo lectura.
4. **Seguridad:** 2FA obligatoria, duración de sesión, política de contraseñas, intentos del código y tiempo de bloqueo; más una tarjeta de solo lectura **Estado de seguridad** (fecha de la última revisión, hallazgos abiertos críticos y altos, parches de dependencias pendientes).
5. **Configuración global:** tamaño máximo y tipos de archivo, dominios de correo permitidos, mensaje de mantenimiento para todos, retención de auditoría, convención de nombres (solo lectura).
6. **Integraciones y continuidad:** agente de IA (modo simulado o real, límite de texto enviado), correo de avisos; respaldos (estado del último, lanzar uno manual) y solicitudes de restauración con motivo y confirmación.
7. **Cambios y versiones:** registro de cambios de alto impacto y parches del aplicativo (versión, fecha, qué cambió, quién lo aprobó); de aquí salen las novedades que ve Soporte.
8. **Mi perfil.**

**Lo que se tomó de un super admin genérico y lo que NO**
- Se toma: gestión de identidades y roles, configuración global, seguridad y MFA, auditoría, integraciones, contingencias (desbloquear, cerrar sesiones, restablecer acceso), respaldos y recuperación, estado de vulnerabilidades y registro de cambios documentados.
- No se toma por no aplicar a la app (servidores, redes, licencias, equipos y su inventario se manejan fuera, en AWS y en la clínica).
- No se toma, por la regla de mínimo privilegio: ver proyectos o documentos, suplantar a un usuario, facturación o medios de pago, borrar cuentas o registros de auditoría.
- Buena práctica adoptada: al menos dos Super Admin activos y una cuenta de uso rutinario distinta a la de contingencia; cambios de permisos revisados en auditoría.

### Soporte (BackOffice)
1. **Inicio:** tickets abiertos, en curso, de prioridad alta y sin asignar; tickets que llevan más de 24 h sin respuesta; estado de salud.
2. **Tickets:** lista con búsqueda y filtros (estado, prioridad, quién lo creó, asignado a, categoría del problema); vista "Mis tickets" y "Sin asignar".
3. **Detalle de ticket:** descripción y datos de contexto (pantalla, rol y código de soporte del error, sin datos de proyectos ni documentos); hilo con **respuestas al usuario** y **notas internas** (solo Soporte); cambiar estado y prioridad; asignar; categoría del problema; reabrir; **escalar al Super Admin** cuando requiere acceso, desbloqueo o cambio de rol.
4. **Respuestas guardadas:** plantillas cortas para respuestas frecuentes (crear, editar, usar desde el ticket).
5. **Guías y novedades:** artículos cortos de "cómo hacer" visibles en la PWA, que Soporte redacta y publica, y avisos de novedades a partir de los cambios que registra el Super Admin (acompañamiento a los usuarios).
6. **Salud del sistema:** base de datos, API, almacenamiento y agente de IA (En línea / Lenta / Con fallas); "Revisar ahora"; últimos errores con código de soporte; **incidentes** (registrar, actualizar y cerrar con cronología) y **aviso de servicio** visible en toda la app mientras dure; **historial de fallas** con las más frecuentes por servicio y por categoría de ticket.
7. **Métricas de atención:** tickets por estado, tiempo de primera respuesta, tiempo de resolución y reabiertos, con rango de fechas.
8. **Configuración:** avisos (ticket nuevo, prioridad alta, servicio con fallas, ticket sin respuesta), umbral de respuesta de la API y tiempo objetivo de primera respuesta por prioridad.
9. **Mi perfil.**

**Límites de Soporte**
- No ve usuarios, proyectos, documentos ni auditoría. No restablece accesos ni cambia roles: lo escala al Super Admin.
- No ve el contenido de los documentos; si un ticket incluye una captura, se advierte al usuario que no suba datos sensibles.
- Toda respuesta, cambio de estado, escalamiento e incidente queda registrado y visible en el hilo.

### Jefa (PWA)
1. **Inicio:** avance global; proyectos activos y en pausa; documentos pendientes de revisión (con antigüedad); documentos obligatorios que faltan; avisos.
2. **Proyectos:** lista con estado, avance y fechas; filtros por estado; crear (nombre, descripción, fechas, tipo Software o Proceso, tiene APIs, maneja datos personales), editar, cambiar estado (Activo, En pausa, Cerrado) y eliminar con confirmación. Nace con la estructura estándar de categorías.
3. **Detalle de proyecto:** pestañas **Resumen** (avance por categoría y obligatorios que faltan), **Documentos**, **Notas** y **Equipo**.
4. **Equipo:** agregar y quitar ingenieros activos; reasignar los documentos pendientes de quien sale.
5. **Revisión:** cola de pendientes ordenada por antigüedad; cada documento muestra nombre generado, categoría, tipo, etiquetas y resumen sugeridos por el agente, vista previa y versión; acciones **Aprobar**, **Pedir corrección** (comentario, el documento sigue Pendiente) y **Rechazar** (motivo obligatorio).
6. **Categorías y plantillas:** crear, editar y eliminar categorías y tipos de documento; marcar cuáles son obligatorios; ver cuántos proyectos las usan antes de eliminar.
7. **Seguimiento:** vista por ingeniero (documentos subidos, aprobados, rechazados, tiempo medio de revisión) para repartir la carga.
8. **Reportes:** avance por proyecto y global en un rango de fechas; exportar a PDF o CSV.
9. **Buscar documentos** (todos los proyectos).
10. **Avisos:** documentos subidos, correcciones respondidas, incidentes de servicio; marcar como leído.
11. **Reportar un problema** y mis tickets; **Guías y novedades.**
12. **Mi perfil.**

**Límites de la Jefa**
- No ve el BackOffice (usuarios, auditoría, configuración); no crea usuarios ni cambia roles.
- Es la única que aprueba o rechaza; el rechazo siempre lleva motivo y el ingeniero lo ve.
- Eliminar un proyecto pide confirmación escrita del nombre; cerrarlo con documentos pendientes es posible y pide motivo escrito.

### Ingeniero (PWA)
1. **Inicio:** "Qué sigue": correcciones pedidas y rechazados que debo atender, obligatorios que faltan en mis proyectos, documentos míos pendientes de revisión; mis proyectos con su avance; avisos.
2. **Mis proyectos** (solo los asignados): lista con estado, avance y fechas.
3. **Detalle de proyecto:** pestañas **Resumen** (obligatorios por estado: Falta, Pendiente, Rechazado, Aprobado, No aplica), **Documentos** y **Notas**; botón "Subir documento" desde cualquier obligatorio que falte, con la categoría y el tipo ya elegidos.
4. **Subir documento:** arrastrar o elegir archivo → validar tipo y tamaño → el agente sugiere categoría, tipo, etiquetas y resumen → confirmar o corregir → queda Pendiente y avisa a la Jefa. Si el agente falla, se llena a mano.
5. **Detalle de documento:** metadatos, estado, motivo del rechazo o comentario de corrección, historial de versiones, descargar vigente o anterior, **subir nueva versión** y **responder** a la corrección; **retirar** mientras esté Pendiente.
6. **Proponer "No aplica":** desde un obligatorio que falta, con motivo; la Jefa lo aprueba o lo rechaza.
7. **Buscar documentos** (solo mis proyectos): texto libre y filtros por proyecto, categoría, estado, etiqueta y fecha.
8. **Avisos:** aprobado, rechazado (con motivo), corrección pedida, "No aplica" resuelto; marcar como leído.
9. **Reportar un problema** y mis tickets; **Guías y novedades.**
10. **Mi perfil.**

**Límites del Ingeniero**
- No aprueba ni rechaza, no edita el catálogo ni los equipos, no elimina documentos aprobados y no ve proyectos donde no está asignado.
- Si lo quitan de un proyecto, deja de verlo; sus documentos se conservan y la Jefa los reasigna.
- Un documento aprobado solo cambia con una nueva versión, que vuelve a pasar por revisión.

## 5. Reglas del negocio
- Nombre de documento armado por el sistema: `PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN`.
- Documento: Pendiente → Aprobado o Rechazado (el rechazo exige motivo). Las versiones nunca se pierden.
- Al subir, aprobar o rechazar, el avance del proyecto se recalcula y se generan avisos.
- La fecha de fin del proyecto no puede ser anterior a la de inicio.
- Proyecto: Activo, En pausa, Cerrado. Nace con la estructura estándar de categorías.
- La IA propone y la persona decide. Si el modelo falla, se sigue con metadatos manuales.
- Siempre debe haber al menos un Super Admin activo (se recomienda dos); nadie se auto-desactiva ni se quita su propio rol.
- Toda acción administrativa queda en auditoría y los registros no se pueden editar ni borrar.
- Errores genéricos para el usuario, con código de soporte; nunca se revela si un correo existe.

## 6. Flujos principales
- **Ingreso:** correo + contraseña + código → inicio de su rol, o error genérico.
- **Subir documento (Ingeniero):** obligatorio que falta (o búsqueda de tipo) → archivo → validación de tipo y tamaño → análisis de IA → confirmar o corregir → Pendiente → aviso a la Jefa → si pide corrección, responde o sube versión; si aprueba, el avance sube.
- **Revisión (Jefa):** abre pendiente → aprueba, pide corrección (comentario) o rechaza con motivo → aviso al ingeniero → si pidió corrección, el ingeniero responde o sube nueva versión → avance recalculado.
- **Gestión de usuario (Super Admin):** crear (Invitado + invitación) → primer ingreso → Activo → cambios de rol/estado → auditoría.
- **Ticket:** cualquier usuario de la PWA reporta → Soporte lo asigna, responde y cambia estado y prioridad → el usuario ve la respuesta y puede reabrirlo → si necesita acceso o rol, Soporte lo escala al Super Admin, que lo resuelve y queda en auditoría.
- **Incidente:** Soporte detecta una falla en Salud → registra el incidente → publica el aviso de servicio → actualiza la cronología → lo cierra.

## 7. Decisiones (cerradas el 2026-12-22)
1. Región de AWS: **pendiente** (us-east-1 o us-east-2); se decide antes de la fase de AWS y no bloquea el diseño.
2. Intentos del código antes del bloqueo: **5**.
3. Largo mínimo de contraseña: **12**.
4. El ingeniero recibe aviso también cuando se aprueba: **sí**.
5. Categorías obligatorias por defecto: ver `ProyecTD-catalogo-categorias-y-avance.md` (incluye la categoría de Desarrollo y código).
6. Nombre del documento: se conservan mayúsculas y guiones, sin tildes.
7. Super Admin: mínimo **dos activos**; el inicio avisa si solo hay uno.
8. Notas por voz: versión posterior.
9. Primera respuesta de Soporte: Alta 4 h, Media 1 día, Baja 3 días.
10. Guías de ayuda: se publican sin revisión.
11. Cerrar un proyecto sin todos los documentos: **sí**, con motivo escrito.
12. Reportes de avance: PDF y CSV.
13. Segundo revisor cuando la Jefa no está: no en el MVP.
14. El ingeniero retira un documento propio mientras está Pendiente: sí.
15. Subida de archivos: uno por uno en el MVP.
16. El ingeniero propone "No aplica", la Jefa decide: sí.
17. Datos del proyecto (tipo Software o Proceso, tiene APIs, maneja datos personales): los marca la Jefa y activan los obligatorios condicionales.

## 8. Orden de construcción propuesto
1. Planeación aprobada (este archivo).
2. Interfaces en Google AI Studio: BackOffice y luego PWA, pantalla por pantalla, con datos ficticios.
3. Se conectan a la API con seguridad.
4. Pruebas y revisión de seguridad.
5. AWS (pasos tuyos a mano).
