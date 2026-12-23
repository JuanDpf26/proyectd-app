# Checklist de validación: criterios de aceptación

Se marca cuando el criterio se probó contra la pantalla o la API. Prueba: M = manual, V = Vitest, P = Playwright.

| Criterio | Resumen | Tarea | Prueba | Estado |
|---|---|---|---|---|
| AC-01.1 | Dado un usuario INVITED, cuando ingresa por primera vez, entonces comp | T-002, T-031 | M | [ ] |
| AC-01.2 | Dado un usuario ACTIVE, cuando ingresa con correo, contraseña y código | T-002, T-031 | M | [ ] |
| AC-01.3 | Dado un usuario INACTIVE, cuando intenta ingresar, entonces se le nieg | T-002, T-031 | M | [ ] |
| AC-01.4 | Dado un usuario sin permiso para una ruta, cuando la abre, entonces se | T-002, T-031 | M | [ ] |
| AC-02.1 | Puede crear un usuario con fullName, email, phone y role; el estado in | T-010, T-011 | M | [ ] |
| AC-02.2 | Puede buscar por nombre o correo y filtrar por rol y estado. | T-010, T-011 | M | [ ] |
| AC-02.3 | Puede editar datos y cambiar el rol. | T-014 | M | [ ] |
| AC-02.4 | Puede cambiar el estado entre ACTIVE e INACTIVE; no existe borrado def | T-010, T-011 | M | [ ] |
| AC-02.5 | No puede desactivarse a sí mismo ni desactivar al último Super Admin A | T-014 | M | [ ] |
| AC-02.6 | Cada creación y cambio de estado queda en auditoría. | T-010, T-011 | M | [ ] |
| AC-03.1 | Puede enviar un enlace de restablecimiento de contraseña o reiniciar l | T-015 | M | [ ] |
| AC-03.2 | La acción queda en auditoría. | T-015 | M | [ ] |
| AC-04.1 | Ve fecha y hora, quién, qué hizo y detalle. | T-013 | M | [ ] |
| AC-04.2 | Filtra por usuario, acción y rango de fechas. | T-013 | M | [ ] |
| AC-04.3 | Los registros no se pueden editar ni borrar. | T-013 | M | [ ] |
| AC-05.1 | Ajusta MFA obligatoria, duración de la sesión y política de contraseña | T-016 | M | [ ] |
| AC-05.2 | Ajusta tamaño máximo por archivo y tipos permitidos. | T-016 | M | [ ] |
| AC-05.3 | La convención de nombres PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN se mues | T-016 | M | [ ] |
| AC-06.1 | Ve y edita fullName y phone; el rol es solo lectura. | T-018 | M | [ ] |
| AC-06.2 | Cambia su contraseña y vuelve a registrar la app autenticadora. | T-018 | M | [ ] |
| AC-07.1 | Lista tickets con búsqueda y filtros por estado, prioridad y persona q | T-012 | M | [ ] |
| AC-07.2 | En el detalle lee el problema, quién lo reportó y los comentarios. | T-012 | M | [ ] |
| AC-07.3 | Cambia estado (OPEN, IN_PROGRESS, RESOLVED, CLOSED) y prioridad (LOW,  | T-012 | M | [ ] |
| AC-07.4 | Responde con comentarios al usuario que lo creó. | T-012 | M | [ ] |
| AC-08.1 | Ve el estado de base de datos, API y almacenamiento (En línea o Con fa | T-013 | M | [ ] |
| AC-08.2 | "Revisar ahora" actualiza el estado y lista los últimos errores. | T-013 | M | [ ] |
| AC-08.3 | Una respuesta de API por encima del umbral se marca "Lenta". | T-013 | M | [ ] |
| AC-09.1 | Activa o desactiva avisos de ticket nuevo, prioridad alta y servicio c | T-017 | M | [ ] |
| AC-09.2 | Define el umbral de respuesta de la API. | T-017 | M | [ ] |
| AC-10.1 | Crea un proyecto con name, description, startDate y endDate; nace Acti | T-020 | M | [ ] |
| AC-10.2 | La fecha de fin no puede ser anterior a la de inicio. | T-020 | M | [ ] |
| AC-10.3 | Edita, cambia el estado (Active, On_Hold, Closed) y elimina con confir | T-020 | M | [ ] |
| AC-10.4 | Ve el avance de cada proyecto y el avance global. | T-020, T-021 | M | [ ] |
| AC-11.1 | Agrega y quita ingenieros de un proyecto. | T-022 | M | [ ] |
| AC-11.2 | El ingeniero ve solo los proyectos donde está asignado. | T-021, T-022 | M | [ ] |
| AC-12.1 | Crea, edita y elimina categorías y los tipos de documento que aceptan, | T-023 | M | [ ] |
| AC-13.1 | Ve los documentos pendientes con los metadatos del agente. | T-026, T-027 | M | [ ] |
| AC-13.2 | Aprueba con un clic. | T-026, T-027 | M | [ ] |
| AC-13.3 | Rechaza solo si escribe un motivo. | T-026, T-027 | M | [ ] |
| AC-13.4 | El ingeniero ve el estado y el motivo. | T-026, T-027 | M | [ ] |
| AC-14.1 | Jefa e ingenieros dejan notas en un proyecto, con autor y fecha. (Por  | T-029 | M | [ ] |
| AC-15.1 | La Jefa ve avisos de documentos pendientes; el ingeniero, de pendiente | T-027 | M | [ ] |
| AC-15.2 | Cada aviso enlaza al documento. | T-027 | M | [ ] |
| AC-16.1 | Arrastra o elige un archivo; se valida tipo y tamaño contra la configu | T-024 | M | [ ] |
| AC-16.2 | Ve la sugerencia del agente (categoría, nombre, etiquetas, resumen) y  | T-024 | M | [ ] |
| AC-16.3 | El nombre sigue PROYECTO_CATEGORIA_TIPO_AAAA-MM-DD_vN. | T-024 | M | [ ] |
| AC-16.4 | El documento queda PENDING y se genera el aviso a la Jefa. | T-024 | M | [ ] |
| AC-16.5 | El avance del proyecto se recalcula al subir. | T-024, T-027 | M | [ ] |
| AC-17.1 | Sube una nueva versión de un documento; el historial conserva todas. | T-025 | M | [ ] |
| AC-17.2 | Descarga la vigente o una anterior. | T-025 | M | [ ] |
| AC-18.1 | Busca por texto y filtra por proyecto, categoría, estado, etiqueta y f | T-028 | M | [ ] |
| AC-19.1 | Crea un ticket con title, description y priority; ve sus tickets y su  | T-030 | M | [ ] |
| AC-20.1 | Extrae texto, devuelve JSON con categoría, etiquetas y resumen, y el c | T-053, T-063 | M | [ ] |
| AC-20.2 | Respeta límites de tamaño de archivo y de texto enviado. | T-053, T-063 | M | [ ] |
| AC-20.3 | Si el modelo falla o se pasa del límite, el flujo sigue con metadatos  | T-053, T-063 | M | [ ] |
| AC-20.4 | Funciona en modo simulado (local) y en modo real (Amazon Bedrock) con  | T-053, T-063 | M | [ ] |
| AC-13.5 | Al aprobar o rechazar, el avance del proyecto se recalcula y el ingeni | T-026, T-027 | M | [ ] |
| AC-15.3 | La persona marca sus avisos como leídos y ve cuántos le faltan. | T-027 | M | [ ] |
| AC-15.4 | Al subir un documento, la Jefa recibe un aviso con quién lo subió. [PO | T-027 | M | [ ] |

Nota: los criterios de las historias ya implementadas con datos ficticios (US-02, US-04, US-07, US-08 y US-10) están listos para probarse a mano; se marcan cuando Juan confirme cada paso. Los casos límite EC-01 a EC-14 se verifican en la tarea donde aplican.
