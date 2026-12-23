# Especificación: ProyecTD

**Estado:** listo para aprobar · **Versión:** 0.4 · **Fecha:** 2026-12-09 · **Alineada con:** Planificación v1.2

## 1. Propósito
Organizar y controlar la documentación de los proyectos del área de Transformación Digital: estructura estándar, nombres automáticos, versiones, aprobación y avance.

## 2. Activos y roles
- **PWA** (`/app`, primero celular): Jefa de Transformación Digital (`HEAD`), Ingenieros TD (`ENGINEER`) y el Agente de IA (rol del sistema, sin usuario).
- **BackOffice** (`/admin`, escritorio): Super Admin (`SUPER_ADMIN`) y Soporte (`SUPPORT`). Administran solo el aplicativo.

## 3. Historias de usuario y criterios de aceptación

### Acceso (todos)
**US-01 Ingresar con verificación en dos pasos** (FR-01, FR-02)
- AC-01.1 Dado un usuario INVITED, cuando ingresa por primera vez, entonces completa un asistente de datos y registro de la app autenticadora y pasa a ACTIVE.
- AC-01.2 Dado un usuario ACTIVE, cuando ingresa con correo, contraseña y código de 6 dígitos válidos, entonces llega al inicio de su rol.
- AC-01.3 Dado un usuario INACTIVE, cuando intenta ingresar, entonces se le niega con un mensaje genérico.
- AC-01.4 Dado un usuario sin permiso para una ruta, cuando la abre, entonces se le redirige a su inicio.

### BackOffice: Super Admin
**US-02 Gestionar usuarios** (FR-03)
- AC-02.1 Puede crear un usuario con fullName, email, phone y role; el estado inicial es INVITED y se envía invitación.
- AC-02.2 Puede buscar por nombre o correo y filtrar por rol y estado.
- AC-02.3 Puede editar datos y cambiar el rol.
- AC-02.4 Puede cambiar el estado entre ACTIVE e INACTIVE; no existe borrado definitivo.
- AC-02.5 No puede desactivarse a sí mismo ni desactivar al último Super Admin ACTIVE (EC-10).
- AC-02.6 Cada creación y cambio de estado queda en auditoría.

**US-03 Restablecer acceso** (FR-04)
- AC-03.1 Puede enviar un enlace de restablecimiento de contraseña o reiniciar la verificación en dos pasos de un usuario, con confirmación previa.
- AC-03.2 La acción queda en auditoría.

**US-04 Consultar auditoría** (FR-16)
- AC-04.1 Ve fecha y hora, quién, qué hizo y detalle.
- AC-04.2 Filtra por usuario, acción y rango de fechas.
- AC-04.3 Los registros no se pueden editar ni borrar.

**US-05 Configurar el aplicativo** (FR-05)
- AC-05.1 Ajusta MFA obligatoria, duración de la sesión y política de contraseñas.
- AC-05.2 Ajusta tamaño máximo por archivo y tipos permitidos.
- AC-05.3 La convención de nombres PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN se muestra solo lectura.

**US-06 Perfil** (FR-05)
- AC-06.1 Ve y edita fullName y phone; el rol es solo lectura.
- AC-06.2 Cambia su contraseña y vuelve a registrar la app autenticadora.

### BackOffice: Soporte
**US-07 Atender tickets** (FR-13)
- AC-07.1 Lista tickets con búsqueda y filtros por estado, prioridad y persona que lo creó.
- AC-07.2 En el detalle lee el problema, quién lo reportó y los comentarios.
- AC-07.3 Cambia estado (OPEN, IN_PROGRESS, RESOLVED, CLOSED) y prioridad (LOW, MEDIUM, HIGH), y asigna el ticket.
- AC-07.4 Responde con comentarios al usuario que lo creó.

**US-08 Ver la salud del sistema** (FR-18)
- AC-08.1 Ve el estado de base de datos, API y almacenamiento (En línea o Con fallas).
- AC-08.2 "Revisar ahora" actualiza el estado y lista los últimos errores.
- AC-08.3 Una respuesta de API por encima del umbral se marca "Lenta".

**US-09 Configuración y perfil de Soporte** (FR-05)
- AC-09.1 Activa o desactiva avisos de ticket nuevo, prioridad alta y servicio con fallas.
- AC-09.2 Define el umbral de respuesta de la API.

### PWA: Jefa
**US-10 Gestionar proyectos** (FR-07, FR-15)
- AC-10.1 Crea un proyecto con name, description, startDate y endDate; nace Active con la estructura estándar de categorías.
- AC-10.2 La fecha de fin no puede ser anterior a la de inicio.
- AC-10.3 Edita, cambia el estado (Active, On_Hold, Closed) y elimina con confirmación.
- AC-10.4 Ve el avance de cada proyecto y el avance global.

**US-11 Asignar ingenieros** (FR-08)
- AC-11.1 Agrega y quita ingenieros de un proyecto.
- AC-11.2 El ingeniero ve solo los proyectos donde está asignado.

**US-12 Administrar categorías y plantillas** (FR-06)
- AC-12.1 Crea, edita y elimina categorías y los tipos de documento que aceptan, marcando los obligatorios.

**US-13 Aprobar o rechazar documentos** (FR-11)
- AC-13.1 Ve los documentos pendientes con los metadatos del agente.
- AC-13.2 Aprueba con un clic.
- AC-13.3 Rechaza solo si escribe un motivo.
- AC-13.4 El ingeniero ve el estado y el motivo.
- AC-13.5 Al aprobar o rechazar, el avance del proyecto se recalcula y el ingeniero que subió el documento recibe un aviso (con el motivo si fue rechazo).

**US-14 Anotaciones escritas** (FR-15)
- AC-14.1 Jefa e ingenieros dejan notas en un proyecto, con autor y fecha. (Por voz: versión posterior.)

**US-15 Avisos** (FR-17)
- AC-15.1 La Jefa ve avisos de documentos pendientes; el ingeniero, de pendientes o rechazados.
- AC-15.2 Cada aviso enlaza al proyecto o documento.
- AC-15.3 La persona marca sus avisos como leídos y ve cuántos le faltan.
- AC-15.4 Al subir un documento, la Jefa recibe un aviso con quién lo subió. [POR CONFIRMAR: el ingeniero también recibe aviso de aprobado, no solo de rechazado; ver CL-20]

### PWA: Ingeniero
**US-16 Subir un documento con ayuda de la IA** (FR-09, FR-14)
- AC-16.1 Arrastra o elige un archivo; se valida tipo y tamaño contra la configuración.
- AC-16.2 Ve la sugerencia del agente (categoría, nombre, etiquetas, resumen) y la confirma o corrige.
- AC-16.3 El nombre sigue PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN.
- AC-16.4 El documento queda PENDING y se genera el aviso a la Jefa.
- AC-16.5 El avance del proyecto se recalcula al subir un documento (y al aprobarlo, AC-13.5).

**US-17 Versiones** (FR-10)
- AC-17.1 Sube una nueva versión de un documento; el historial conserva todas.
- AC-17.2 Descarga la vigente o una anterior.

**US-18 Buscar documentos** (FR-12)
- AC-18.1 Busca por texto y filtra por proyecto, categoría, estado, etiqueta y fecha.

### Todos en la PWA
**US-19 Reportar un problema** (FR-13)
- AC-19.1 Crea un ticket con title, description y priority; ve sus tickets y su estado.

### Agente de IA
**US-20 Analizar documentos** (FR-14)
- AC-20.1 Extrae texto, devuelve JSON con categoría, etiquetas y resumen, y el código construye el nombre.
- AC-20.2 Respeta límites de tamaño de archivo y de texto enviado.
- AC-20.3 Si el modelo falla o se pasa del límite, el flujo sigue con metadatos manuales y se informa a la persona.
- AC-20.4 Funciona en modo simulado (local) y en modo real (Amazon Bedrock) con la misma función `analyzeDocument()`.

## 3.1 Flujos de usuario con entradas y salidas

**F-01 Ingreso:** entrada = correo, contraseña, código de 6 dígitos. Salida = sesión con rol, o error genérico. Rutas: `/login` → `/app` o `/admin`.

**F-02 Subir un documento (ingeniero):** entrada = archivo + proyecto. Pasos: validar archivo → guardar → análisis de IA → confirmar o corregir → registrar. Salida = documento PENDING con nombre PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN, versión, análisis, aviso a la Jefa y avance recalculado.

**F-03 Revisión (Jefa):** entrada = documento PENDING + decisión (+ motivo si rechaza). Salida = APPROVED o REJECTED, aviso al ingeniero, avance recalculado, auditoría.

**F-04 Gestión de un usuario (Super Admin):** entrada = datos del usuario. Salida = usuario INVITED con invitación; cambios de estado o rol; auditoría de cada acción.

**F-05 Ticket:** entrada = title, description, priority (+ projectId opcional). Salida = ticket OPEN visible para Soporte; Soporte cambia estado, prioridad, asignación y comenta.

## 3.2 Casos límite
- EC-01 Archivo vacío, más grande que el máximo o de tipo no permitido: se rechaza con mensaje claro; no se guarda ni se llama a la IA.
- EC-02 Dos documentos con el mismo nombre el mismo día: el número de versión (vN) los distingue.
- EC-03 La IA tarda, falla o devuelve algo que no es el JSON esperado: se reintenta una vez; si sigue fallando, la persona completa los metadatos a mano.
- EC-04 Texto del documento mayor al límite: se envía solo la parte inicial dentro del límite y se avisa.
- EC-05 Proyecto sin ingenieros o sin documentos: avance 0 % y mensaje de ayuda.
- EC-06 Proyecto Closed u On_Hold: no recibe documentos nuevos; se ven los existentes.
- EC-07 Ingeniero quitado de un proyecto: deja de verlo; sus versiones y notas se conservan.
- EC-08 Rechazo sin motivo o motivo vacío: no se permite.
- EC-09 Usuario INACTIVE con sesión abierta: la siguiente petición falla y vuelve al ingreso.
- EC-10 Último Super Admin ACTIVE: no se puede desactivar ni cambiar de rol.
- EC-11 Código de verificación errado varias veces: bloqueo temporal [POR CONFIRMAR: 5 intentos].
- EC-12 Sin conexión en la PWA: se muestra el último estado y se avisa que no hay conexión; no se sube nada sin red.
- EC-13 Dos personas editan lo mismo a la vez: gana la última escritura y queda en auditoría.
- EC-14 Fechas: fin anterior a inicio se rechaza.

## 3.3 Reglas de negocio (de la planificación v1.2)
- RN-01 Un usuario INACTIVE no puede ingresar (AC-01.3).
- RN-02 No existe el borrado definitivo de usuarios (AC-02.4).
- RN-03 Super Admin y Soporte no ven proyectos ni documentos (constitución 2).
- RN-04 El ingeniero solo ve los proyectos donde está asignado (AC-11.2).
- RN-05 Todo documento nuevo queda en PENDING hasta que la Jefa lo apruebe o rechace (AC-16.4).
- RN-06 Rechazar un documento exige un motivo (AC-13.3, EC-08).
- RN-07 El nombre sigue PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN (AC-16.3).
- RN-08 Cada versión nueva se conserva; la anterior no se borra (AC-17.1).
- RN-09 El avance se recalcula al subir o aprobar un documento (AC-13.5, AC-16.5).
- RN-10 La fecha de fin del proyecto no puede ser anterior a la de inicio (AC-10.2, EC-14).
- RN-11 Los archivos respetan el tamaño máximo y los tipos permitidos de la configuración (AC-05.2, EC-01).
- RN-12 Las acciones administrativas quedan en auditoría y no se pueden editar ni borrar (AC-04.3).

## 4. Requisitos no funcionales
- NFR-01 Seguridad: ver constitución, puntos 2 y 3.
- NFR-02 Costo: dentro del nivel gratuito o de unos pocos dólares al mes, con alerta de presupuesto.
- NFR-03 Usabilidad: PWA instalable, pensada primero para celular; BackOffice para escritorio.
- NFR-04 Disponibilidad: sin requisito de alta disponibilidad en la primera versión.
- NFR-05 Auditoría: acciones administrativas con quién, qué y cuándo.

## 5. Alcance por versión
**Versión 1 (antes de que termine la práctica):** todas las historias de este documento, con IA real (Bedrock) y avance recalculado al subir o aprobar.
**Versión 2 (después):** avance en tiempo real, notas por voz, notificaciones push, panel de salud ampliado y mejoras del agente (consulta en lenguaje natural, transcripción).

## 5.1 Fuera de alcance (versión 1)
Apps móviles nativas, notas por voz, avance en tiempo real, notificaciones push, editor de ofimática, otras áreas de la organización, datos reales, dominio propio.

## 6. Clarificaciones
Ver `clarifications.md`. Abiertas: CL-13 (GitHub), CL-16 (Super Admin y suplente), CL-17 (categorías obligatorias), CL-18 (eventos de avisos), CL-19 (intentos del código, EC-11) y CL-20 (avisos de aprobado). Ninguna bloquea el trabajo local.
