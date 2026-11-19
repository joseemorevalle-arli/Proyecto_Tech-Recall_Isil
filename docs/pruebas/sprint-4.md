# Casos de prueba · Sprint 4 · HU12, HU01 y HU15

Proyecto Recall ISIL · Grupo 1. Las columnas **Resultado QA** y **Validación PO** las completan Carlos León (QA) y el Product Owner. Lo que figura en «Resultado del desarrollador» es lo que se observó al verificar durante el desarrollo; no sustituye la prueba de QA.

- Entorno de la verificación del desarrollador: local, emuladores de Firebase (`demo-recall-isil`), app en `localhost:3000` con `npm run demo`, Node.js 22. Fecha: 18/11/2026. Ejecutado por QA: _(pendiente)_.
- Los cursos de prueba se crearon con `npm run seed:cursos` (sin `GEMINI_API_KEY` en esa máquina). Los enlaces de Zoom son de prueba: no existen en Zoom.
- Algunos envíos se hicieron por script, saltándose el botón del formulario, para comprobar que la regla también la aplica el servidor (se indica en cada caso).
- Claves de Jira de las subtareas: HU12 → SCRUM-60 (Back) y SCRUM-61 (Front); HU01 → SCRUM-62 (Front) y SCRUM-63 (Back); HU15 → SCRUM-64 (Back) y SCRUM-65 (Front).

## HU12 · Detección de clase duplicada

| ID | Escenario | Pasos | Resultado esperado | Resultado del desarrollador | Resultado QA |
|---|---|---|---|---|---|
| HU12-01 | Enlace nuevo (escenario 2) | En un curso, «Registrar clase», escribir un nombre y pegar el enlace de una grabación que no está registrada; pulsar «Registrar clase». | Se ve «Enlace de Zoom válido», la clase se registra y aparece en la lista del curso. | Cumplido. | _(pendiente)_ |
| HU12-02 | Enlace repetido (escenario 1) | En el mismo curso, «Registrar clase» y pegar el enlace de la grabación de HU12-01 (puede traer otros parámetros, por ejemplo `?pwd=`). | En cuanto se pega, se ve «Esta clase ya fue registrada» con el enlace «Ver la clase «…»» a la clase existente; el botón queda deshabilitado. | Cumplido: el enlace lleva al detalle de la clase de HU12-01. | _(pendiente)_ |
| HU12-03 | Enlace repetido enviado al servidor | Repetir HU12-02, pero enviar el formulario sin el botón (por script). | El servidor responde «Esta clase ya fue registrada» con el enlace a la clase existente y no guarda nada. | Cumplido: en el emulador sigue habiendo una sola clase con esa grabación. | _(pendiente)_ |
| HU12-04 | Editar hacia una grabación ya registrada | Editar otra clase del curso y cambiar su enlace por el de la clase de HU12-01. | «Esta clase ya fue registrada» con el enlace a la clase existente; la clase editada conserva su enlace. | Cumplido (envío por script al servidor; el aviso al escribir es el mismo del registro). | _(pendiente)_ |
| HU12-05 | Editar sin cambiar la grabación | Editar la clase de HU12-01, cambiar solo el nombre y guardar. | Se guarda: la propia clase no cuenta como duplicada. | Cumplido. | _(pendiente)_ |
| HU12-06 | Misma grabación en otro curso | En otro curso, registrar la grabación de HU12-01. | Se registra: la detección es por curso, como dice el criterio («en mi curso»). | Cumplido. | _(pendiente)_ |
| HU12-07 | Pruebas automáticas | `npm test` | Pasan las pruebas de `src/lib/classes/schema.test.ts` (código de la grabación, escenarios 1 y 2, edición, mensaje exacto). | 161 de 161 pruebas pasan. | _(pendiente)_ |

## HU01 · Página de inicio con la propuesta de valor

| ID | Escenario | Pasos | Resultado esperado | Resultado del desarrollador | Resultado QA |
|---|---|---|---|---|---|
| HU01-01 | Visitante sin sesión (escenario 1) | En una ventana sin sesión, abrir la dirección de la plataforma (`/`). | Se ve qué hace Recall ISIL, «Cómo funciona» con los 3 pasos (Sílabo, Clase, Repaso) y los botones «Crear cuenta» e «Iniciar sesión». | Cumplido. | _(pendiente)_ |
| HU01-02 | Botones de acceso | Pulsar «Crear cuenta» y luego, desde la página de inicio, «Iniciar sesión». | Llevan a `/crear-cuenta` y a `/iniciar-sesion`. El logo de esas pantallas vuelve a la página de inicio. | Cumplido (enlaces revisados). | _(pendiente)_ |
| HU01-03 | Estudiante con sesión (escenario 2) | Con la sesión iniciada, abrir `/`. | Va directo a «Mis cursos». | Cumplido. | _(pendiente)_ |
| HU01-04 | Cookie vencida o alterada | Abrir `/` con una cookie de sesión que no es válida. | Se muestra la página de inicio, sin bucles de redirección. | Cumplido (probado con una cookie falsa: respuesta 200 con la página de inicio). | _(pendiente)_ |
| HU01-05 | Responsive | Abrir `/` en un móvil (375 px) y en escritorio. | Todo se lee sin desplazamiento horizontal; en móvil los botones ocupan todo el ancho y los pasos se apilan. | Cumplido (ancho de la página = 375 px en móvil). | _(pendiente)_ |
