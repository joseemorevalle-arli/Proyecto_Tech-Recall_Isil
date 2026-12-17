# Recall ISIL

Asistente de IA para el Rendimiento Efectivo en el Aprendizaje de ISIL. Proyecto tecnológico académico colaborativo (curso Proyecto Tecnológico, ISIL, 2026-2) desarrollado con Scrum.

El estudiante sube el sílabo oficial en PDF y el sistema genera su curso con unidades y sesiones (también puede crear el curso a mano, solo con su nombre: HU28), registra cada clase con el enlace de su grabación de Zoom y, a partir de la transcripción, obtiene un resumen por temas y un cuestionario.

## Stack

- Next.js 15.5 (App Router, Server Actions), React 19 y TypeScript 5
- Tailwind CSS 4 y shadcn/ui
- Firebase Authentication y Cloud Firestore (`firebase-admin` en el servidor)
- Despliegue (desde el 17/12/2026): la app en Vercel (https://recallisil.vercel.app, rama `main`) con el proyecto real de Firebase `recall-isil-74e45`, y el servicio de transcripción en Render (https://recall-isil-transcripcion.onrender.com). En local se sigue usando `npm run demo` con los emuladores

> Se usa Next.js 15.5 y no 15.3 porque la rama 15.3 ya no recibe parches de seguridad (su último parche, 15.3.9, tiene vulnerabilidades críticas conocidas).

## Requisitos

- Node.js 22 o superior y npm
- Java 21 o superior, solo para el emulador de Firestore (en Windows: `winget install Microsoft.OpenJDK.21`)

## Demostración local (Sprint 1)

En el Sprint 1 la aplicación se presenta en local, sin servicios en la nube: los **emuladores de Firebase** hacen de Authentication y de base de datos (Firestore) dentro de tu computadora. Para no depender de registrar cuentas en vivo, hay **cuentas de demostración**: correos institucionales con una contraseña genérica.

1. Trae lo último de `main` e instala: `git pull` y `npm install`.
2. Copia `.env.example` como `.env.local` (en Windows: `copy .env.example .env.local`) y completa:

   ```
   ALLOWED_EMAIL_DOMAINS=mail.isil.pe
   DEMO_ACCOUNTS=nombre.apellido@mail.isil.pe,otro.alumno@mail.isil.pe
   DEMO_PASSWORD=una contraseña de al menos 8 caracteres
   ```

3. Ejecuta `npm run demo`. Enciende los emuladores, crea las cuentas de demostración y levanta la aplicación. La primera vez descarga los emuladores (necesita internet).
4. Abre http://localhost:3000 e inicia sesión con un correo de `DEMO_ACCOUNTS` y la contraseña `DEMO_PASSWORD`. También puedes crear una cuenta nueva en «Crear cuenta».
5. Las cuentas y sus documentos se ven en la interfaz de los emuladores: http://127.0.0.1:4000 (Authentication y Firestore).

Para detener todo, pulsa `Ctrl + C`. Los datos se borran al detenerlo y las cuentas de demostración se vuelven a crear en el siguiente `npm run demo`.

La contraseña genérica es solo para esta demostración: `scripts/seed-demo.mjs` se niega a crear cuentas si no detecta los emuladores. Cuando se conecte el proyecto real de Firebase, cada estudiante entrará con su propia cuenta.

**Alternativa en dos terminales:** `npm run emulators` en una y `npm run dev` en otra. En ese caso, `.env.local` necesita también `FIREBASE_PROJECT_ID=demo-recall-isil`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` y `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, y las cuentas de demostración se crean con `npm run seed:demo`.

## Variables de entorno

Están descritas en `.env.example`, con el origen de cada una.

| Variable | Uso |
|---|---|
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Cuenta de servicio del Admin SDK (servidor) |
| `FIREBASE_API_KEY` | Clave web para el REST de inicio de sesión. Solo servidor, sin `NEXT_PUBLIC_` |
| `GEMINI_API_KEY` | Clave de la API de Gemini, para generar el curso desde el sílabo (HU06), el resumen (HU10) y el cuestionario (HU11) de una clase. Solo servidor. Es la clave de respaldo: si un administrador carga otra desde el panel, se usa esa |
| `CONFIG_ENCRYPTION_KEY` | Clave de cifrado (32 bytes en base64) con la que se guarda la clave de Gemini cargada desde el panel administrativo. Solo servidor. Sin ella el panel avisa y no deja guardar |
| `TRANSCRIPTION_SERVICE_URL` | Dirección del servicio de transcripción (`recall-isil-transcripcion`, en Render) para la HU09, sin barra al final. Solo servidor |
| `TRANSCRIPTION_API_KEY` | Clave secreta compartida con el microservicio (la misma que allá se llama `TRANSCRIPTION_API_KEY`; al menos 16 caracteres, mejor 32 bytes aleatorios). Solo servidor |
| `APP_URL` | Opcional. Dirección pública de la app: después de verificar el correo (HU04), Firebase ofrece volver a `{APP_URL}/cursos`. El dominio tiene que estar en «Dominios autorizados» de Firebase Authentication |
| `ALLOWED_EMAIL_DOMAINS` | Dominios de correo permitidos para registrarse, separados por comas |
| `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST` | Solo en local, para usar los emuladores (`npm run demo` las pone solo) |
| `DEMO_ACCOUNTS`, `DEMO_PASSWORD` | Solo para la demostración local: correos institucionales y su contraseña genérica |

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run start` | Sirve la compilación de producción |
| `npm run lint` | ESLint |
| `npm test` | Pruebas automáticas (`node --test` sobre `src/**/*.test.ts`) |
| `npm run emulators` | Emuladores de Firebase Auth (9099) y Firestore (8080) |
| `npm run demo` | Emuladores + cuentas de demostración + servidor de desarrollo, en un solo comando |
| `npm run seed:demo` | Crea las cuentas de demostración (los emuladores deben estar encendidos). La primera de `DEMO_ACCOUNTS` queda como administradora |
| `npm run make-admin -- <correo>` | Da el rol de administrador a una cuenta que ya existe (HU21) |
| `npm run seed:cursos -- <correo>` | Crea cursos de prueba en los emuladores para esa cuenta |

## Cómo funciona la sesión

Todo ocurre en el servidor; el navegador nunca habla directamente con Firebase.

1. **Registro** (`/crear-cuenta`): una Server Action valida los datos con zod (también el dominio), crea el usuario con el Admin SDK, crea su documento `users/{uid}` en Firestore e inicia la sesión.
2. **Inicio de sesión** (`/iniciar-sesion`): una Server Action comprueba el correo y la contraseña con el REST de Firebase Auth, recibe un token y lo cambia por una **cookie de sesión** de 5 días (`httpOnly`, el JavaScript del navegador no puede leerla).
3. **Páginas privadas**: `src/middleware.ts` solo revisa que la cookie exista. La verificación real la hace `requireSession()` (`src/lib/auth/session.ts`), que comprueba la firma de la cookie y que no haya sido revocada.
4. **Cierre de sesión**: borra la cookie y revoca la sesión en Firebase, así una copia de la cookie deja de servir.

### Cómo usarlo en una HU nueva

- En cada página privada y en cada Server Action, llama primero a `requireSession()`. Devuelve `{ uid, email }` o envía a iniciar sesión.
- Guarda y lee los datos del estudiante dentro de `users/{uid}` usando `adminDb()` (`src/lib/firebase/admin.ts`) y el `uid` de la sesión. Nunca uses un uid que venga del formulario.
- Si creas una ruta privada nueva, agrégala al `matcher` de `src/middleware.ts`.

```ts
const { uid } = await requireSession();
const courses = await adminDb().collection(`users/${uid}/courses`).get();
```

## Cursos (HU07)

Cada curso es un documento en `users/{uid}/courses/{courseId}` con sus unidades y sesiones dentro (la forma está en `src/lib/courses/schema.ts`). Lo escriben la HU06 (desde el sílabo) y la HU28 (a mano, sin unidades), y lo lee la HU07:

```ts
{
  name: "Nombre del curso",
  units: [
    { number: 1, title: "Unidad 1", sessions: [{ number: 1, title: "Sesión 1" }] },
  ],
}
```

- `/cursos` lista los cursos del estudiante (`listCourses(uid)`) y `/cursos/{courseId}` muestra uno (`getCourse(uid, courseId)`). Ambas funciones están en `src/lib/courses/queries.ts` y solo buscan dentro de `users/{uid}`; por eso el curso de otro estudiante muestra «No tienes acceso a este curso».
- El botón «Subir sílabo» lleva a la ruta de la HU05, definida en `UPLOAD_SYLLABUS_PATH` (`src/app/(private)/cursos/utils.ts`). El botón «Crear curso» lleva a `CREATE_COURSE_PATH` (`/cursos/nuevo`), la HU28.
- Para probar en local sin la HU06 hay dos caminos: crear el curso a mano desde «Crear curso» (HU28, ver abajo) o ejecutar `npm run seed:cursos -- correo@mail.isil.pe` con los emuladores corriendo y la cuenta ya creada, que crea dos cursos de prueba. El script siempre apunta a los emuladores.

### Crear un curso sin sílabo (HU28)

- En «Mis cursos», el botón «Crear curso» abre `/cursos/nuevo`: pide **solo el nombre** (obligatorio, hasta 120 caracteres como en la edición) y guarda el curso sin unidades; se las agrega después con «Editar curso». Sin cursos, el estado vacío ofrece los dos caminos: «Subir sílabo» y «Crear curso».
- Arriba del formulario hay un aviso, que no bloquea, con la recomendación de subir el sílabo oficial y el enlace «Subir sílabo»: con el sílabo, Recall arma las unidades y sesiones solo.
- La Server Action (`src/app/(private)/cursos/nuevo/actions.ts`) llama a `requireSession()` y guarda en `users/{uid}/courses` un documento `{ name, units: [], createdAt }`; después abre el curso recién creado (`/cursos/{courseId}`). **No exige el correo verificado**: esa revisión es para las generaciones con IA (HU06, HU10 y HU11) y esta pantalla no usa la IA.
- La validación está en `src/lib/courses/create.ts` (`normalizeNewCourse`), con sus pruebas (`create.test.ts`). Sin nombre, el formulario muestra «Ingresa el nombre del curso.» y no se guarda nada.
- La ruta `/cursos/nuevo` ya está cubierta por el `matcher` de `src/middleware.ts` (`/cursos/:path*`), así que sin sesión redirige a «Iniciar sesión». Como es un segmento fijo, Next la resuelve antes que `/cursos/{courseId}`.

### Editar y eliminar un curso

- En el detalle del curso, «Editar curso» abre `/cursos/{courseId}/editar`: se cambia el nombre y se agregan, quitan, reordenan o renombran unidades y sesiones. El formulario solo manda títulos y su orden; el servidor valida y **recalcula la numeración** (las unidades 1, 2, 3… y las sesiones de corrido en todo el curso), así que quitar o mover algo nunca deja huecos. La regla de validación está en `src/lib/courses/edit.ts`, con sus pruebas (`npm test`).
- «Eliminar curso» pide confirmación y borra el curso **junto con todas sus clases** (`recursiveDelete`, porque Firestore no borra las subcolecciones solo). No se puede deshacer.
- Las dos acciones llaman a `requireSession()` y comprueban con `getCourse(uid, courseId)` que el curso sea del estudiante; con un curso ajeno responden «No tienes acceso a este curso».

## Clases (HU08)

Cada clase es un documento en `users/{uid}/courses/{courseId}/classes/{classId}`:

```ts
{
  name: "Sesión 3: Modelo entidad-relación",
  zoomUrl: "https://isil-pe.zoom.us/rec/play/...",
  createdAt: Timestamp, // la pone el servidor (FieldValue.serverTimestamp())
}
```

- En el detalle del curso, el botón «Registrar clase» abre `/cursos/{courseId}/clases/nueva`. El formulario valida el enlace mientras el estudiante escribe y solo habilita el envío cuando hay un nombre y un enlace válido.
- La regla del enlace está en un solo lugar, `classSchema` (`src/lib/classes/schema.ts`): acepta `https://isil-pe.zoom.us/rec/play/` seguido del código de la grabación y, si los hay, parámetros (`?...`). La usan el formulario y la Server Action, que vuelve a validar antes de guardar.
- La Server Action (`src/app/(private)/cursos/[courseId]/clases/nueva/actions.ts`) llama a `requireSession()`, comprueba con `getCourse(uid, courseId)` que el curso sea del estudiante (si no, responde «No tienes acceso a este curso»), guarda la clase y vuelve al curso con el aviso «Clase registrada».
- `listClasses(uid, courseId)` (`src/lib/classes/queries.ts`) devuelve las clases de la más reciente a la más antigua; el detalle del curso las muestra en «Clases registradas».

### Editar y eliminar una clase

- En la lista de clases, el lápiz abre `/cursos/{courseId}/clases/{classId}/editar` (el mismo formulario del registro, con los datos actuales y las mismas reglas del enlace y del nombre) y el tacho pide confirmación antes de eliminarla.
- Las acciones (`src/app/(private)/cursos/[courseId]/clases/[classId]/actions.ts`) exigen sesión, comprueban que el curso sea del estudiante y que la clase pertenezca a ese curso (`getClass`). Con un curso ajeno responden «No tienes acceso a este curso»; con una clase que no está en el curso, «No encontramos esa clase…».

### Clase duplicada (HU12)

- Una grabación se identifica por su código: lo que va después de `/rec/play/`, sin los parámetros (`zoomRecordingId` en `src/lib/classes/schema.ts`). Así, dos enlaces de la misma grabación con `?pwd=` o `?startTime=` distintos cuentan como la misma clase.
- La detección es **por curso**, como dice el criterio: la misma grabación puede estar en dos cursos distintos.
- La página de registrar (y la de editar) lee las grabaciones del curso con `listRegisteredRecordings(uid, courseId)` y se las pasa al formulario. En cuanto el estudiante pega un enlace repetido, ve «Esta clase ya fue registrada» con el enlace a la clase existente y el botón se deshabilita.
- Las Server Actions de registrar y editar vuelven a comprobarlo con `findRegisteredRecording` antes de guardar (no confían en el navegador). Al editar, la propia clase no cuenta como duplicada.
- No hace falta un campo nuevo ni un índice: un curso tiene pocas clases y se comparan en el servidor, lo que también cubre las clases registradas antes de la HU12.

## Transcripción de la clase (HU09)

En la lista de clases, cada clase tiene el botón «Obtener transcripción». Al pulsarlo, la acción `processClassAction` (`src/app/(private)/cursos/[courseId]/clases/[classId]/actions.ts`) lee el enlace de Zoom **de la clase guardada** (nunca del formulario), pide la transcripción y la guarda en el mismo documento de la clase:

```ts
{
  // ...campos de la HU08
  transcript: "WEBVTT\n\n1\n00:04:55.780 --> ...", // el VTT completo
  transcribedAt: Timestamp, // la pone el servidor
}
```

- El cliente (`src/lib/transcription/client.ts`) llama a `POST {TRANSCRIPTION_SERVICE_URL}/api/transcription/v3` con la cabecera `x-service-key`. El servicio responde la dirección del VTT y la app lo descarga, solo desde `https://isil-pe.zoom.us/rec/play/vtt` (cualquier otra dirección se rechaza).
- Tres resultados: **lista** (se guarda y la clase muestra «Transcripción lista»), **sin subtítulos** («Esta grabación no tiene transcripción disponible», no se guarda nada) y **error** (servicio caído, arranque en frío o más de 2 minutos: se muestra el error y el botón pasa a «Reintentar»; el nombre y el enlace de la clase no se tocan).
- Límite: el VTT que supera ~800 KB no se guarda (Firestore admite 1 MiB por documento). La grabación de prueba pesó ~96 KB.
- La lista de clases no lee el texto de la transcripción (`select` en `listClasses`); solo si existe. Las HU de resumen y cuestionario la leerán de `transcript`.
- El servicio vive en otro repositorio, `recall-isil-transcripcion` (privado, en `joseemorevalle-arli`), y está en Render: https://recall-isil-transcripcion.onrender.com. Abre la grabación en un Chromium sin ventana (Playwright), escucha la respuesta `/rec/play/vtt` del reproductor de Zoom (prefiere `type=transcript`, la transcripción completa; si no hay, `type=cc`) y devuelve su dirección. Se despliega con Docker sobre la imagen oficial de Playwright, que trae el navegador. Allá la clave también se llama `TRANSCRIPTION_API_KEY` y se acepta en la cabecera `x-service-key`; sin ella el servicio responde 503 a todo pedido. Su README tiene el contrato completo.
- Render duerme el servicio tras 15 minutos sin uso: el primer pedido después tarda unos 50 s más (la app espera hasta 2 minutos). Antes de una demo, abrir la dirección del servicio un par de minutos antes. `GET /` responde `{ ok: true }`.
- Reemplaza al microservicio anterior (`recall_isil_api`, en `recall-isil-api-qfj8.onrender.com`), que el 17/12/2026 respondía con un error de Playwright (no tenía el navegador instalado) y no exigía la clave compartida.
- Casos de prueba y resultados: `docs/pruebas/sprint-2-HU09.md`.

## Cuestionario de la clase (HU11)

En la lista de clases, una clase con transcripción muestra «Generar cuestionario»; con el cuestionario ya generado, «Resolver cuestionario». La pantalla es `/cursos/{courseId}/clases/{classId}/cuestionario`. El cuestionario se guarda en el mismo documento de la clase:

```ts
{
  // ...campos de la HU08 y la HU09
  quiz: { questions: [{ question: "...", choices: ["A", "B", "C"], correctIndex: 1 }] }, // exactamente 10
  quizGeneratedAt: Timestamp, // la pone el servidor
}
```

- La acción `generateQuizAction` (`src/app/(private)/cursos/[courseId]/clases/[classId]/cuestionario/actions.ts`) exige sesión, comprueba que el curso y la clase sean del estudiante y lee la transcripción solo en el servidor.
- `generateQuiz` (`src/lib/quiz/generate-quiz.ts`) manda a Gemini el texto de la clase sin tiempos ni nombres de quienes hablan (`vttToPlainText`). Pide 13 preguntas candidatas, cada una con la frase de la clase que la respalda (`evidence`), y hace como máximo 2 intentos de ~55 s cada uno.
- `selectSupportedQuestions` (`src/lib/quiz/select-supported-questions.ts`) es la única puerta: descarta las candidatas cuya frase de respaldo no aparece en la transcripción o que no cumplen el formato, y solo deja pasar 10 preguntas con 3 alternativas distintas y una correcta (`correctIndex` de 0 a 2). Si quedan menos de 10, no se guarda ni se muestra nada: se reintenta una vez y luego se informa el error. `parseQuiz` (`src/lib/quiz/schema.ts`) valida lo ya guardado.
- Resolver y el puntaje corren en el navegador (`scoreQuiz`); los intentos no se guardan (historial = HU14).
- Limitación: el filtro comprueba que la frase citada exista en la clase, no que sostenga la respuesta; no es una garantía de que las preguntas salgan **solo** de la transcripción. Ver `docs/pruebas/sprint-2-HU11.md`.
- Casos de prueba y resultados: `docs/pruebas/sprint-2-HU11.md`.

## Detalle de la clase y grabación original (HU13)

En la lista de clases, el nombre de cada clase lleva a `/cursos/{courseId}/clases/{classId}`. Esa pantalla reúne todo lo de la clase: «Ver grabación», la transcripción (HU09 y HU17), el resumen (HU10) y el cuestionario (HU11).

- «Ver grabación» es un enlace al `zoomUrl` guardado, con `target="_blank"` y `rel="noopener noreferrer"`: se abre en una pestaña nueva y la pestaña de Zoom no puede manipular la de Recall ISIL.

## Carga manual de la transcripción (HU17)

Si «Obtener transcripción» falla o la grabación no tiene subtítulos, la clase muestra «Subir la transcripción manualmente», que lleva a la sección de transcripción del detalle. Ahí se sube un archivo `.vtt` (los subtítulos que se descargan de Zoom) o `.txt`.

- `validateManualTranscript` (`src/lib/transcription/manual.ts`) es la única puerta y corre en el servidor (`uploadTranscriptAction`): solo `.vtt` o `.txt`, no vacío, hasta 800 KB (el mismo límite de la HU09), texto UTF-8 (un PDF o un .docx renombrado se rechaza), un `.vtt` con encabezado `WEBVTT` y líneas de tiempo, y al menos 200 caracteres de texto. El formulario repite las comprobaciones rápidas en el navegador para avisar antes de subir.
- Si el archivo no pasa, se muestra el error y no se toca la clase. Si pasa, se guarda en el mismo campo `transcript` que la HU09, con `transcriptSource: "manual"` (la HU09 ahora guarda `"zoom"`), y se habilitan el resumen y el cuestionario.
- Una clase que ya tiene transcripción no la reemplaza: su resumen y su cuestionario salieron de esa transcripción.
- `transcriptToPlainText` (`src/lib/transcription/text.ts`) entrega a la IA el texto de un VTT (sin tiempos ni nombres) o el de un TXT tal cual.

## Resumen por temas (HU10)

En el detalle de la clase, con transcripción, aparece «Generar resumen». El resumen se guarda en el documento de la clase y, al volver a abrirla, se muestra el guardado sin llamar otra vez a la IA (escenario 3):

```ts
{
  // ...campos de la HU08, HU09 y HU11
  // 1 a 10 temas; cada tema guarda sus secciones con el nombre que tenían al generarlo
  summary: { topics: [{ title: "...", evidence: "frase de la clase", sections: [{ name: "Ideas clave", items: ["...", "..."] }] }] },
  summaryGeneratedAt: Timestamp, // la pone el servidor
}
```

- Las secciones de cada tema las define un administrador (ver «Estructura del resumen»). Los resúmenes guardados antes de ese cambio tienen `keyIdeas: ["..."]` en lugar de `sections`: se siguen leyendo y se muestran como «Ideas clave» (`src/lib/summary/schema.ts`). No se reescriben.

- `generateSummary` (`src/lib/summary/generate-summary.ts`) sigue el mismo diseño que el cuestionario: salida JSON con esquema, como máximo 2 intentos de ~55 s y la transcripción delimitada para que no pueda colar instrucciones.
- Escenario 2 («no agrega temas que no se dictaron»): cada tema trae la frase de la clase donde se dictó (`evidence`). `selectSupportedTopics` descarta los temas cuya frase no aparece en la transcripción; si se descarta más de la mitad, el intento cuenta como fallido. La frase se muestra debajo de cada tema para que el estudiante pueda comprobarlo.
- Limitación: igual que en la HU11, el filtro comprueba que el **tema** se mencionó en la clase, no que cada idea clave sea fiel a lo dicho.

## Historial de cuestionarios (HU14)

Al terminar un cuestionario («Ver mi puntaje»), el intento se guarda en `users/{uid}/quizAttempts/{attemptId}`:

```ts
{ courseId, classId, className, score, total: 10, answers: [0, 2, ...], createdAt: Timestamp }
```

- `saveQuizAttemptAction` recibe solo las respuestas; el **puntaje lo calcula el servidor** con el cuestionario guardado (`scoreQuiz`), así no se puede enviar un puntaje inventado.
- El navegador genera el id del intento: si se reintenta el guardado, no se duplica. «Resolver de nuevo» genera un id nuevo, así que cada resolución es un intento aparte y los anteriores no se borran (escenario 2).
- «Mi historial» (`/historial`, en el encabezado) agrupa los intentos por curso, con la clase, la fecha y el puntaje (`groupAttemptsByCourse`, `src/lib/quiz/attempts.ts`). Sin intentos, explica cómo empezar.
- Al eliminar un curso o una clase se borran también sus intentos.

## Verificación del correo (HU04)

- Al crear la cuenta, el servidor pide a Firebase Auth que envíe el enlace de verificación (`accounts:sendOobCode`, con el `idToken` del inicio de sesión). Firebase manda el correo con su propia plantilla; abrir el enlace marca la cuenta como verificada.
- «Reenviar enlace» (aviso en las páginas privadas mientras el correo no esté verificado): la sesión es una cookie, no un `idToken`, así que el servidor crea un token personalizado para el uid de la sesión (`createCustomToken`), lo cambia por un `idToken` y pide el envío (`src/lib/auth/verification.ts`).
- Generar un curso (HU06), un resumen (HU10) o un cuestionario (HU11) comprueba `isEmailVerified(uid)` en el servidor **antes** de llamar a la IA. Se consulta Firebase Auth y no la cookie, porque la cookie no se entera de que el estudiante abrió el enlace después de iniciar sesión.
- En los emuladores no se envía ningún correo: el enlace se ve en el registro del emulador de Auth y en `http://127.0.0.1:9099/emulator/v1/projects/demo-recall-isil/oobCodes`. Las cuentas de demostración (`npm run seed:demo`) se crean ya verificadas.
- Las cuentas creadas antes de la HU04 no están verificadas: verán el aviso y tendrán que pulsar «Reenviar enlace».

## Página de inicio (HU01)

- `src/app/page.tsx` es la página de inicio. Primero llama a `getSession()`: con una sesión **válida** (verificada en el servidor, no solo la cookie presente) redirige a «Mis cursos»; si no, muestra qué hace Recall ISIL, los 3 pasos (Sílabo, Clase, Repaso) y los botones «Crear cuenta» e «Iniciar sesión».
- Como se verifica la sesión y no solo la cookie, una cookie vencida muestra la página de inicio y no provoca bucles de redirección.
- El logo de «Crear cuenta» e «Iniciar sesión» vuelve a la página de inicio.

## Restablecer contraseña (HU15)

- En «Iniciar sesión», el enlace «¿Olvidaste tu contraseña?» lleva a `/restablecer-contrasena`. La Server Action valida el formato del correo y pide a Firebase el correo de cambio (`sendPasswordResetEmail` en `src/lib/firebase/identity-toolkit.ts`, el mismo `accounts:sendOobCode` de la HU04).
- **Siempre se ve el mismo mensaje**, exista o no la cuenta: «Si el correo tiene una cuenta, te enviamos un enlace para crear una nueva contraseña.» La regla está en `passwordResetOutcome` (`src/lib/auth/password-reset.ts`, con pruebas automáticas): `EMAIL_NOT_FOUND` y `USER_DISABLED` se tratan como un envío correcto; solo «demasiados intentos» y los errores reales de envío muestran otro mensaje.
- La contraseña nueva se crea en la página de Firebase que abre el enlace. Si `APP_URL` está configurada, al terminar se vuelve a `{APP_URL}/iniciar-sesion` (el dominio debe estar autorizado en Firebase, como en la HU04). Firebase invalida las sesiones abiertas al cambiar la contraseña.
- **En los emuladores** no se envía el correo: el enlace aparece en la terminal de `npm run demo`, y su página no tiene formulario: se agrega `&newPassword=LaNueva123` al final del enlace.

## Panel administrativo (HU21)

- El panel está en `/administracion`. Solo entran las cuentas con el rol de administrador. Sin sesión va a iniciar sesión; con sesión pero sin el rol responde la misma página «no encontrada» que una dirección inexistente (`src/app/not-found.tsx`), para no revelar que el panel existe.
- **Dónde vive el rol:** en la colección `admins/{uid}`, no en `users/{uid}`. Las reglas de Firestore dejan a cada estudiante escribir en su propio `users/{uid}`; un rol guardado ahí se lo podría dar él mismo. `admins/` queda cerrada a todo cliente (`firestore.rules`) y solo la toca el servidor.
- **Cómo se comprueba:** `requireAdmin()` (`src/lib/auth/admin.ts`) lee `admins/{uid}` en cada petición; el rol no va en la cookie. Si un administrador le quita el rol a alguien, esa persona pierde el acceso en su siguiente petición, sin esperar a que venza la sesión. Si no se puede leer el rol, se niega el acceso.
- **Primer administrador:** `npm run make-admin -- correo@mail.isil.pe` (la cuenta debe estar registrada). Con los emuladores usa las variables `FIREBASE_AUTH_EMULATOR_HOST` y `FIRESTORE_EMULATOR_HOST`; con el proyecto real, las variables `FIREBASE_*` de `.env.local`. En la demo local, `npm run demo` deja administradora a la primera cuenta de `DEMO_ACCOUNTS`.
- **Para agregar una opción al panel:** crea la página dentro de `src/app/administracion/`, llama a `requireAdmin()` como primera línea de la página y de cada Server Action (el layout no se vuelve a ejecutar al navegar) y suma el enlace al menú de `src/app/administracion/layout.tsx`. Una prueba (`admin-guard.test.ts`) falla si el layout o alguna página del panel no llama a `requireAdmin()`.
- El enlace «Administración» del encabezado solo se muestra a administradores. Es una comodidad: la protección real es `requireAdmin()`.

## Estructura del resumen (panel administrativo)

- Un administrador define en `/administracion/estructura-resumen` cómo es el resumen de una clase: las **secciones** de cada tema (nombre, qué debe contener, máximo de ideas y orden) y unas **instrucciones adicionales** para la IA. Vale para todos los estudiantes desde la siguiente generación, sin reiniciar el servidor.
- **Qué no se configura:** cada tema lleva siempre su título y la frase de la clase que lo respalda, y el resumen incluye solo temas dictados en la transcripción (HU10, escenario 2). Las instrucciones adicionales van dentro del prompt después de las reglas fijas, con el aviso de que ante una contradicción gana la regla; además, la comprobación de la frase de respaldo la hace el código, no la IA.
- **Límites:** de 1 a 5 secciones, nombre de hasta 60 caracteres, descripción de hasta 300, de 1 a 10 ideas por sección e instrucciones de hasta 1000 caracteres. Dos secciones no pueden llamarse igual. Las reglas están en `src/lib/summary/structure.ts` (`parseStructure`) y el servidor las aplica al guardar.
- **Solo resúmenes nuevos:** cambiar la estructura no toca los resúmenes ya generados. Cada resumen guarda el nombre de sus secciones, así que se sigue viendo como se generó.
- **Dónde se guarda:** en el documento `config/summary` de Firestore (colección cerrada a todo cliente), con `updatedBy`. Sin documento rige la estructura por defecto: una sección «Ideas clave» de hasta 6 ideas, igual que antes. «Restablecer» borra el documento.
- **Si lo guardado no se puede leer** (documento alterado), los resúmenes se generan con la estructura por defecto y el panel lo avisa.
- Si la IA devuelve más ideas que el máximo de una sección, se guardan las primeras. Una sección sin contenido en un tema no se muestra; un tema sin ninguna idea se descarta.

## Clave de Gemini (panel administrativo)

- Un administrador carga, cambia o quita la clave de Gemini en `/administracion/clave-gemini`. Vale para toda la aplicación: la usan las generaciones de curso (HU06), resumen (HU10) y cuestionario (HU11) desde la siguiente petición, sin reiniciar el servidor.
- **Qué clave se usa:** la guardada desde el panel; si no hay ninguna, o no se puede leer, la de la variable `GEMINI_API_KEY` (como antes). `getGeminiApiKey()` (`src/lib/config/gemini-key-store.ts`) es el único lugar que lo decide: una prueba falla si otro archivo lee `GEMINI_API_KEY` directamente.
- **Cómo se guarda:** cifrada (AES-256-GCM) en el documento `config/gemini` de Firestore. La colección `config/` está cerrada a todo cliente (`firestore.rules`). La clave de cifrado no está en la base de datos: es la variable de entorno `CONFIG_ENCRYPTION_KEY`. Quien solo tenga acceso a la base de datos no puede leer la clave de Gemini.
- **Qué se muestra:** solo los últimos 4 caracteres (de una clave de menos de 12 caracteres, ninguno). La clave completa nunca vuelve al navegador ni se escribe en los registros.
- **Para activarlo:** genera la clave de cifrado con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` y ponla en `CONFIG_ENCRYPTION_KEY` (en `.env.local` y, cuando se despliegue, en las variables del servidor). Sin esa variable el panel avisa y no deja guardar; las generaciones siguen con `GEMINI_API_KEY`.
- **Si cambia `CONFIG_ENCRYPTION_KEY`:** la clave guardada deja de poder leerse. El panel lo avisa, queda un error en los registros del servidor en cada generación y se usa `GEMINI_API_KEY` hasta que un administrador vuelva a guardar la clave.
- Es una excepción a la regla «los secretos van solo en variables de entorno» y aplica solo a esta clave.

## Riesgos conocidos

- **Cualquier administrador cambia la estructura del resumen de toda la aplicación**, incluidas las instrucciones que recibe la IA. Una mala descripción o unas instrucciones confusas empeoran los resúmenes nuevos de todos los estudiantes hasta que se corrija o se restablezca. Se guarda quién la cambió por última vez, no un historial.
- **Un resumen ya generado no se puede volver a generar** (HU10, escenario 3): tras cambiar la estructura, las clases que ya tenían resumen conservan el anterior.
- **La clave de Gemini no se comprueba al guardarla.** Una clave mal copiada hace fallar todas las generaciones hasta que un administrador la corrija o la quite.
- **Cualquier administrador puede cambiar la clave de Gemini de toda la aplicación**, y con ella la cuenta de Google a la que se carga el uso. Se guarda quién la cambió por última vez (`updatedBy` en `config/gemini`), no un historial.

- **Se puede descubrir que existe `/administracion`.** Quien no es administrador ve en pantalla la misma página «no encontrada» que en una ruta inexistente, pero la respuesta cruda de Next no es idéntica (en producción: 404 con otro esqueleto de error y otro tamaño; con la navegación del cliente, 200 en lugar de 404; y el contenido interno nombra el fragmento de código de la página). Sin sesión tampoco se oculta: `/administracion` redirige al inicio de sesión y una ruta inexistente da 404 (lo pide el escenario E3). Solo revela que la ruta existe: no expone datos ni da acceso, porque el rol se comprueba en el servidor antes de armar cualquier contenido. Quitar el `layout.tsx` del panel se probó y no lo evita. Cerrarlo del todo exigiría que todas las rutas desconocidas se comportaran como el panel, y no vale el costo hoy.
- El mensaje «Este correo ya está registrado» (criterio de HU02) revela que un correo tiene cuenta.
- El registro con el Admin SDK no tiene la protección contra abuso del registro de Firebase.
- Desde la HU04 (Sprint 3) se puede registrar un correo de ISIL ajeno, pero no se puede generar contenido sin abrir el enlace que llega a ese correo.

## Guía de estilos

Los colores, el radio de borde y las tipografías están definidos como tokens en `src/app/globals.css` según la guía de estilos del informe (tema oscuro por defecto, Archivo Black para títulos y Geist para el resto). Para cambiar un color se cambia el token, no el componente.

## Flujo de ramas

`feature/HUxx-descripcion` → PR a `experimental` → PR a `main`. Nada entra a `main` sin un PR aprobado por otro integrante. Los commits llevan la clave de Jira, por ejemplo `feat(HU02): formulario de registro [SCRUM-33]`.
