# Integración de ramas + Servicio de email — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar en `main`, funcionando de punta a punta, el trabajo de las tres ramas del equipo más la tarea de email (P2), para la entrega del jueves 3/12.

**Architecture:** Tres fases. (1) Rama `integracion` desde `main`: se mergean `feature/frontend` → `feat/calendar` → `feature/calificaciones`, se resuelven conflictos y se completa lo que le falta a P4 (frontend del ciclo del paseo y calificaciones, reloj y regla de 15 min). (2) Rama `feature/email` desde `integracion`: Mailpit, `EmailService` asíncrono, verificación de cuenta y notificaciones. (3) `feature/email` → `integracion`, prueba completa desde base vacía y PR `integracion` → `main`.

**Tech Stack:** Spring Boot 4.1 + Java 21 + PostgreSQL 17 con Flyway; Next.js (App Router) + TypeScript + Tailwind v4; Docker Compose; Mailpit.

**Spec:** `PetFree — Plan de la próxima entrega.md` (raíz del repo), secciones Persona 2 (email) y Persona 4 (lo pendiente), más el diagnóstico de ramas hecho el 2/12.

## Global Constraints

- Nombres de clases, métodos, variables y mensajes en español. DTOs como `record` (`XxxRequest`, `XxxResponse`). Errores con `ReglaNegocioException`, `RecursoNoEncontradoException`, `AccesoDenegadoException`, `TransicionInvalidaException`.
- Commits chicos, mensaje en español y en participio como los existentes ("agregada tabla disponibilidad"). Un commit por tarea como mínimo.
- Nadie commitea directo a `main`: todo entra por PR.
- Nunca editar una migración existente. Email usa `V10` (y `V11` queda sin usar). Al final se levanta con `docker compose down -v`.
- Los endpoints de calificaciones quedan como los hizo P4: `POST /api/calificaciones/solicitud/{solicitudId}` y `GET /api/calificaciones/paseador/{paseadorId}`. No se renombran.
- La regla del calendario "un día, una solicitud" de P1 queda como está (decisión de su autor).
- Toda hora "de negocio" se toma con el `Clock reloj` (America/Argentina/Mendoza) de `config/RelojConfig`, nunca con `LocalDateTime.now()` sin argumento.
- En las rutas de disponibilidad y calificaciones, `{paseadorId}` es el **id de usuario** (`Paseador.usuarioId`), no el id del perfil.
- Credenciales SMTP solo por variables de entorno; nunca en el repo.
- El proyecto no tiene tests automáticos (no hay `spring-boot-starter-test` ni `src/test`). La verificación de cada tarea es: compila + `tsc`/`eslint` + pedidos `curl` con el resultado esperado + prueba en el navegador. No se agrega framework de tests (fuera de alcance para mañana).

### Comandos de verificación (se usan en todas las tareas)

```bash
# Backend (el JDK por defecto es 25; el proyecto exige 21)
cd backend && JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ./mvnw -q -o -DskipTests compile; cd ..
# Frontend (la primera vez: cd frontend && npm ci)
cd frontend && npx tsc --noEmit && npx eslint src; cd ..
# Build de producción del frontend (detecta useSearchParams sin Suspense)
cd frontend && npm run build; cd ..
# Levantar todo
docker compose up --build -d   # o docker compose watch
# Login y token para curl
TOKEN=$(curl -s localhost:8080/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"<email>","password":"<pass>"}' | jq -r .token)
# SQL rápido
docker compose exec db psql -U petuser -d petfree -c "<sql>"
```

## Review Focus

1. **`/verificar` en desarrollo con React StrictMode:** el efecto corre dos veces; la segunda llamada encontraría el token "ya usado" y mostraría error aunque la verificación funcionó. Se espera ver "Cuenta verificada". → Test en Tarea 10.
2. **Usuarios existentes y admin después de `V10`:** tienen que poder seguir entrando. → Test en Tarea 8.
3. **Servidor de mail caído al registrarse:** el registro igual responde 201 y queda un warning en el log; no un 500. → Test en Tarea 7.
4. **Solicitudes sin `fechaHoraInicio` (anteriores al calendario):** iniciar no tira `NullPointerException`, se permite. → Test en Tarea 3.
5. **Zona horaria:** el contenedor corre en UTC; la regla de 15 minutos e `iniciadoEn` tienen que usar la hora de Mendoza. → Test en Tarea 3.

---

## Fase 1 — Integración (`integracion`)

### Task 1: Rama de integración con `feature/frontend`

**Files:** ninguno a mano (merge limpio).

- [ ] **Step 1:** `git checkout main && git pull && git checkout -b integracion`
- [ ] **Step 2:** `git merge --no-ff origin/feature/frontend -m "mergeada rama feature/frontend"`. Esperado: sin conflictos.
- [ ] **Step 3:** Verificar frontend (`tsc`, `eslint`). Esperado: sin errores.

### Task 2: Merge de `feat/calendar`

**Files:**
- Conflicto: `frontend/src/app/(privado)/solicitudes/nueva/page.tsx`
- Conflicto: `frontend/src/components/TarjetaSolicitud.tsx`

- [ ] **Step 1:** `git merge --no-ff origin/feat/calendar`. Esperado: 2 conflictos (los de arriba).
- [ ] **Step 2: `TarjetaSolicitud.tsx`:** quedarse con la versión de P3 (`Tarjeta`, `Boton`, sin `estilos`) y agregar la fila "Turno" de P1 (`solicitud.fechaHoraInicio && ... formatearTurno(...)`) y su import.
- [ ] **Step 3: `solicitudes/nueva/page.tsx`:** partir de la versión de `feat/calendar` (`git checkout --theirs`) y reaplicar a mano lo de P3 que muestra `git diff main...origin/feature/frontend -- "frontend/src/app/(privado)/solicitudes/nueva/page.tsx"`: imports de `Boton`/`Campo`/`Tarjeta`/`useToast`, `teal-*` → `marca-*` en `claseOpcion`, `Tarjeta` y `Campo` en vez de `div`+`label`, `mostrarToast("Solicitud enviada")` antes del `router.push`.
- [ ] **Step 4:** `grep -rn "confirm(\|alert(" frontend/src` → esperado: sin resultados.
- [ ] **Step 5:** Verificar backend (compila) y frontend (`tsc`, `eslint`).
- [ ] **Step 6:** `git commit` (mensaje por defecto del merge, en español: "mergeada rama feat/calendar").

### Task 3: Merge de `feature/calificaciones` + reloj y regla de 15 minutos

**Files:**
- Conflicto: `backend/.../solicitud/SolicitudResponse.java`
- Conflicto: `backend/.../solicitud/SolicitudService.java`

**Interfaces:**
- Produces: `SolicitudResponse` con campos `fechaHoraInicio`, `iniciadoEn`, `finalizadoEn` (`LocalDateTime`, nulos) y `calificada` (`boolean`); factory `SolicitudResponse.desde(SolicitudServicio, boolean calificada)`. `SolicitudService` con `iniciar(Long id, Long paseadorId)` y `finalizar(Long id, Long paseadorId)` y constructor que recibe además `DisponibilidadService`, `CalificacionRepository` y `Clock reloj`.

- [ ] **Step 1:** `git merge --no-ff origin/feature/calificaciones`. Esperado: 2 conflictos.
- [ ] **Step 2: `SolicitudResponse.java`:** orden de componentes `..., estado, duracionHoras, direccion, fechaHoraInicio, iniciadoEn, finalizadoEn, createdAt, calificada`. Mantener el chequeo de `paseador != null` de P4.
- [ ] **Step 3: `SolicitudService.java`:** partir de la versión que ya está en `integracion`, que es la del calendario (`git checkout --ours <ruta>`), para descartar el reformateo de P4, y volver a agregar de la versión de P4: campo y parámetro `CalificacionRepository`, métodos `iniciar`, `finalizar`, `convertirResponse(SolicitudServicio)` y `convertir(List)` que usan `existsBySolicitudId`. Reemplazar todo `SolicitudResponse.desde(x)` por `convertirResponse(x)`. Usar el `esPaseador` null-safe de P4.
- [ ] **Step 4: Reloj.** Inyectar `Clock reloj` en `SolicitudService`; `iniciar` y `finalizar` guardan `LocalDateTime.now(reloj)`.
- [ ] **Step 5: Regla de 15 minutos en `iniciar()`.** Después de validar el estado: si `fechaHoraInicio != null` y `LocalDateTime.now(reloj).isBefore(fechaHoraInicio.minusMinutes(15))` → `ReglaNegocioException("Todavía no podés iniciar el paseo: se habilita 15 minutos antes del turno")`. Si es `null` (solicitud vieja), se permite.
- [ ] **Step 6:** Verificar que compila. `git commit` ("mergeada rama feature/calificaciones; reloj de Mendoza y regla de 15 minutos al iniciar").
- [ ] **Step 7: Prueba con la app levantada** (`docker compose down -v && docker compose up --build -d`). Registrar un dueño, un paseador y una mascota; el paseador carga franjas de lunes a sábado `00:00`–`23:30` (`PUT /api/paseadores/me/disponibilidad`). Crear una solicitud para mañana, aceptar y confirmar. Esperado:
  - `POST /api/solicitudes/{id}/iniciar` → **400** con el mensaje de los 15 minutos.
  - `UPDATE solicitudes_servicio SET fecha_hora_inicio = (now() AT TIME ZONE 'America/Argentina/Mendoza') WHERE id=<id>` y reintentar → **200**, `estado=EN_CURSO`, `iniciadoEn` con la hora de Mendoza (no +3 h).
  - `finalizar` → **200**, `FINALIZADO`. `finalizar` de nuevo → **409**.
  - `UPDATE ... SET fecha_hora_inicio = NULL` en otra solicitud confirmada → `iniciar` → **200** (Review Focus 4).
  - `POST /api/calificaciones/solicitud/{id}` con `{"puntaje":5}` como dueño → **201**; repetir → **400**; `puntaje: 6` → **400**.
  - `GET /api/paseadores` → el paseador trae `promedioCalificaciones: 5.0` y `cantidadCalificaciones: 1`; `GET /api/solicitudes/mias` (como dueño) → `calificada: true`.

### Task 4: Frontend del ciclo del paseo (iniciar / finalizar)

**Files:**
- Modify: `frontend/src/lib/tipos.ts` (`Solicitud`: `iniciadoEn: string | null`, `finalizadoEn: string | null`, `calificada: boolean`)
- Modify: `frontend/src/lib/api.ts` (`iniciarSolicitud(id: number): Promise<Solicitud>`, `finalizarSolicitud(id: number): Promise<Solicitud>`)
- Modify: `frontend/src/components/TarjetaSolicitud.tsx`
- Modify: `frontend/src/app/(privado)/solicitudes/page.tsx`
- Modify: `frontend/src/components/PasosSolicitud.tsx`

**Interfaces:**
- Produces: `export type Accion = "aceptar" | "rechazar" | "confirmar" | "cancelar" | "iniciar" | "finalizar" | "calificar"` exportado desde `TarjetaSolicitud.tsx` y usado por `solicitudes/page.tsx` (se borra la copia local).

- [ ] **Step 1: `TarjetaSolicitud`:** `puedeIniciar = PASEADOR && CONFIRMADO_DUENO`, `puedeFinalizar = PASEADOR && EN_CURSO`, `puedeCalificar = DUENO && FINALIZADO && !calificada`. Botones "Iniciar paseo", "Finalizar paseo", "Calificar". `siguientePaso`: `EN_CURSO` → "Paseo en curso."; `FINALIZADO` → dueño sin calificar "Paseo finalizado. ¡Dejá tu calificación!", calificada "Ya calificaste este servicio.", paseador "Paseo finalizado.". Mostrar "Inició" / "Terminó" con `formatearTurno` si existen.
- [ ] **Step 2: `solicitudes/page.tsx`:** casos `iniciar` y `finalizar` en `ejecutarAccion`; `MENSAJE_EXITO` con "Paseo iniciado" y "Paseo finalizado". `calificar` se conecta en la Tarea 5 (por ahora no hace nada).
- [ ] **Step 3: `PasosSolicitud`:** `PASOS = ["Solicitada", "Aceptada", "Confirmada", "En curso", "Finalizada"]`, `grid-cols-5`; `CONFIRMADO_DUENO` → 3, `EN_CURSO` → 4, `FINALIZADO` → 5. Actualizar el comentario.
- [ ] **Step 4:** `tsc` + `eslint`. En el navegador: el paseador ve "Iniciar paseo" en una confirmada; al apretarlo antes de tiempo ve el error del backend; con la fecha ajustada por SQL inicia y finaliza, y la barra de pasos avanza.
- [ ] **Step 5:** `git commit -m "agregados botones iniciar y finalizar paseo"`

### Task 5: Frontend de calificaciones, promedio, reseñas y disponibilidad en el perfil

**Files:**
- Modify: `frontend/src/lib/tipos.ts` (`Paseador`: `promedioCalificaciones: number`, `cantidadCalificaciones: number`; nuevos `Calificacion`, `CalificacionesPaseador`, `CrearCalificacionRequest` con los campos de los records de P4)
- Modify: `frontend/src/lib/api.ts` (`calificarSolicitud(solicitudId: number, datos: CrearCalificacionRequest): Promise<Calificacion>`, `listarCalificaciones(paseadorUsuarioId: number): Promise<CalificacionesPaseador>`)
- Modify: `frontend/src/lib/formato.ts` (`formatearPromedio(n: number): string` → `"4,6"` con `Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 })`)
- Create: `frontend/src/components/Estrellas.tsx` — `{ valor: number; onCambiar?: (valor: number) => void }`. Sin `onCambiar` es solo lectura (`aria-label="N de 5 estrellas"`); con `onCambiar` son 5 botones con `aria-label="N estrellas"` y `aria-pressed`.
- Create: `frontend/src/components/FormularioCalificacion.tsx` — `{ solicitud: Solicitud; onCalificada: () => void; onCancelar: () => void }`, estrellas + textarea (máx. 500) + `Boton`; muestra el error del backend.
- Modify: `frontend/src/app/(privado)/solicitudes/page.tsx` (acción `calificar` abre `Modal` con el formulario; al terminar marca `calificada: true` en la lista local y `mostrarToast("¡Gracias por tu calificación!")`)
- Modify: `frontend/src/components/FichaPaseador.tsx` ("★ 4,6 (12 reseñas)" o "Sin reseñas todavía")
- Modify: `frontend/src/app/(privado)/paseadores/[id]/page.tsx` (sección Disponibilidad con `obtenerDisponibilidad(paseador.usuarioId)` agrupada por día, "Lunes 09:00–13:00"; sección Reseñas con `listarCalificaciones(paseador.usuarioId)`: promedio, cantidad y lista con `Estrellas`, comentario, nombre del dueño y fecha)

- [ ] **Step 1:** Tipos, api y `formatearPromedio`.
- [ ] **Step 2:** `Estrellas` y `FormularioCalificacion`.
- [ ] **Step 3:** Conectar `calificar` en `solicitudes/page.tsx`.
- [ ] **Step 4:** Promedio en `FichaPaseador` y secciones del perfil.
- [ ] **Step 5:** `tsc` + `eslint`. En el navegador: el dueño califica una finalizada, el botón desaparece sin recargar, el listado de paseadores muestra el promedio y el perfil muestra la franja y la reseña. Un paseador sin franjas muestra "Todavía no cargó horarios".
- [ ] **Step 6:** `git commit -m "agregadas calificaciones en el frontend y reseñas en el perfil"`

### Task 6: Documentación de P4, paleta y cierre de la fase

**Files:**
- Modify: `backend/API.md` (sección "Solicitudes — iniciar y finalizar" y sección "Calificaciones", mismo formato que las existentes: método, ruta, rol, cuerpo, respuesta, errores)
- Modify: `frontend/src/components/CalendarioTurnos.tsx`, `frontend/src/app/(privado)/disponibilidad/page.tsx`, `frontend/src/app/(privado)/solicitudes/nueva/page.tsx` (`teal-*` → `marca-*`; si falta un tono en `globals.css` (p. ej. `marca-100`), agregarlo ahí)

- [ ] **Step 1:** `grep -rn "teal-" frontend/src --include=*.tsx` → esperado: sin resultados.
- [ ] **Step 2:** Documentar en `API.md` los 4 endpoints de P4 y los cambios en `SolicitudResponse`/`PaseadorResponse`.
- [ ] **Step 3:** `npm run build` en frontend y compilación del backend. Esperado: ambos sin errores.
- [ ] **Step 4:** `git commit -m "documentados endpoints de calificaciones y unificada la paleta"`
- [ ] **Step 5:** `git push -u origin integracion` (con OK del usuario).

---

## Fase 2 — Email (`feature/email`, desde `integracion`)

- [ ] `git checkout integracion && git checkout -b feature/email`

### Task 7: Mailpit, configuración y `EmailService`

**Files:**
- Modify: `compose.override.yaml` (servicio `mailpit`, imagen `axllent/mailpit` con versión fija, puertos `"8025:8025"`, `networks: [petfree-net]`; `backend.depends_on: [mailpit]`)
- Modify: `compose.yaml` (env del backend: `SPRING_MAIL_HOST: ${MAIL_HOST}`, `SPRING_MAIL_PORT: ${MAIL_PORT}`, `SPRING_MAIL_USERNAME: ${MAIL_USERNAME:-}`, `SPRING_MAIL_PASSWORD: ${MAIL_PASSWORD:-}`, `APP_MAIL_REMITENTE: ${MAIL_REMITENTE}`, `APP_FRONTEND_URL: ${FRONTEND_URL}`)
- Modify: `.env.example` (sección "Email": `MAIL_HOST=mailpit`, `MAIL_PORT=1025`, `MAIL_USERNAME=`, `MAIL_PASSWORD=`, `MAIL_REMITENTE=PetFree <no-responder@petfree.local>`, `FRONTEND_URL=http://localhost:3000`, con comentario de que en producción va un SMTP real)
- Modify: `backend/pom.xml` (`spring-boot-starter-mail`)
- Modify: `backend/src/main/resources/application.yml` (`spring.mail.host/port/username/password` desde env con defaults `localhost`/`1025`/vacío; `app.mail.remitente`, `app.frontend-url`)
- Modify: `backend/.../PetFreeApplication.java` (`@EnableAsync`)
- Create: `backend/.../email/EmailService.java`
- Create: `backend/.../email/PlantillaEmail.java`

**Interfaces:**
- Produces: `EmailService.enviar(String para, String asunto, String html)` — `@Async`, `void`; usa `JavaMailSender` + `MimeMessageHelper` (HTML, UTF-8, remitente de `app.mail.remitente`); ante `MailException`/`MessagingException` hace `log.warn` y no relanza.
- Produces: `PlantillaEmail.armar(String titulo, String parrafoHtml, String textoBoton, String urlBoton): String` — HTML simple con el nombre PetFree, el párrafo y un botón. Los datos del usuario se escapan con `HtmlUtils.htmlEscape` antes de armar el párrafo.

- [ ] **Step 1:** Agregar las variables nuevas a tu `.env` local (copiar de `.env.example`).
- [ ] **Step 2:** Implementar compose, pom, yml, `@EnableAsync`, `EmailService` y `PlantillaEmail`.
- [ ] **Step 3:** Compila; `docker compose up --build -d`; `http://localhost:8025` abre Mailpit.
- [ ] **Step 4:** La primera prueba real de envío se hace en la Tarea 8 (registro). Para el Review Focus 3, en la Tarea 8 se corre también `docker compose stop mailpit` + registro → esperado **201** y un `WARN` en `docker compose logs backend`.
- [ ] **Step 5:** `git commit -m "agregado Mailpit y servicio de envío de mails"`

### Task 8: Verificación de cuenta en el backend

**Files:**
- Create: `backend/src/main/resources/db/migration/V10__verificacion_email.sql` — `ALTER TABLE usuarios ADD COLUMN email_verificado BOOLEAN NOT NULL DEFAULT FALSE; UPDATE usuarios SET email_verificado = TRUE;` y tabla `tokens_verificacion (id BIGSERIAL PK, usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, token VARCHAR(64) NOT NULL UNIQUE, expira_en TIMESTAMP NOT NULL, usado BOOLEAN NOT NULL DEFAULT FALSE)` + índice sobre `usuario_id`.
- Modify: `backend/.../usuario/Usuario.java` (`emailVerificado`, columna `email_verificado`)
- Modify: `backend/.../usuario/UsuarioResponse.java` (`boolean emailVerificado`)
- Modify: `backend/.../usuario/AdminInicial.java` (`admin.setEmailVerificado(true)`)
- Create: `backend/.../auth/TokenVerificacion.java`, `backend/.../auth/TokenVerificacionRepository.java`
- Create: `backend/.../auth/MensajeResponse.java` — `record MensajeResponse(String mensaje)`
- Create: `backend/.../auth/VerificarEmailRequest.java` — `record VerificarEmailRequest(@NotBlank String token)`
- Modify: `backend/.../auth/AuthService.java`, `backend/.../auth/AuthController.java`, `backend/.../config/SecurityConfig.java`

**Interfaces:**
- Produces: `TokenVerificacionRepository.findByToken(String): Optional<TokenVerificacion>`, `findByUsuarioIdAndUsadoFalse(Long): List<TokenVerificacion>`.
- Produces: `AuthService.registrar(CrearUsuarioRequest): MensajeResponse` (**ya no devuelve JWT**), `AuthService.verificarEmail(String token): MensajeResponse`, método privado `enviarMailDeVerificacion(Usuario)` (genera `UUID.randomUUID().toString()`, vence en 24 h con `LocalDateTime.now(reloj)`, link `{app.frontend-url}/verificar?token=...`). Lo reusa la Tarea 9.
- `POST /api/auth/register` → 201 `{"mensaje":"Te enviamos un mail a <email> para activar tu cuenta."}`
- `POST /api/auth/verificar` (`permitAll`) → 200 `{"mensaje":"Tu cuenta quedó verificada. Ya podés iniciar sesión."}`; token inexistente → 400 "El link de verificación no es válido"; usado → 400 "Este link ya fue usado"; vencido → 400 "El link venció. Pedí uno nuevo desde el inicio de sesión".

- [ ] **Step 1:** Migración, entidades, repository y DTOs. Compila y el backend arranca (Hibernate valida contra la tabla).
- [ ] **Step 2:** `registrar` y `verificarEmail` + `permitAll` del endpoint.
- [ ] **Step 3: Prueba.** `docker compose down -v && docker compose up --build -d`.
  - Login del admin del `.env` → **200** (Review Focus 2).
  - Registrar un dueño → **201** con `mensaje` y sin `token`; aparece el mail en Mailpit (`curl -s localhost:8025/api/v1/messages | jq '.messages[0].Subject'`).
  - Sacar el token del mail (`curl -s localhost:8025/api/v1/message/<ID> | jq -r .Text`) y `POST /api/auth/verificar` → **200**; repetir → **400** "ya fue usado"; token inventado → **400**.
  - `UPDATE tokens_verificacion SET expira_en = now() - interval '1 hour'` en un token nuevo → **400** "venció".
  - Review Focus 3: `docker compose stop mailpit`, registrar → **201**; `docker compose logs backend | grep WARN` muestra el fallo; `docker compose start mailpit`.
- [ ] **Step 4:** `git commit -m "agregada verificacion de cuenta por mail"`

### Task 9: Login bloqueado y reenvío

**Files:**
- Create: `backend/.../common/exception/EmailNoVerificadoException.java`
- Modify: `backend/.../common/exception/GlobalExceptionHandler.java` (→ 403, código `EMAIL_NO_VERIFICADO`)
- Create: `backend/.../auth/ReenviarVerificacionRequest.java` — `record (@NotBlank @Email String email)`
- Modify: `AuthService` (`iniciarSesion` chequea verificación **después** de validar la contraseña; `reenviarVerificacion(String email): MensajeResponse` marca `usado = true` los tokens pendientes y llama a `enviarMailDeVerificacion`), `AuthController`, `SecurityConfig` (`permitAll` de `/api/auth/reenviar-verificacion`)

- `POST /api/auth/reenviar-verificacion` → **siempre** 200 `{"mensaje":"Si el email está registrado y sin verificar, te enviamos un link nuevo."}`

- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Prueba.** Login de un usuario sin verificar con contraseña correcta → **403** `EMAIL_NO_VERIFICADO`; con contraseña incorrecta → **401** (no revela si está verificado). Reenviar con su mail → 200 y mail nuevo en Mailpit; el token anterior ahora da "ya fue usado". Reenviar con `nadie@x.com` → **mismo** 200 y mismo cuerpo, sin mail.
- [ ] **Step 3:** `git commit -m "bloqueado login sin verificar y agregado reenvio de verificacion"`

### Task 10: Pantallas de verificación

**Files:**
- Modify: `frontend/src/lib/tipos.ts` (`Usuario.emailVerificado: boolean`; `MensajeResponse { mensaje: string }`)
- Modify: `frontend/src/lib/api.ts` (`registrar(...): Promise<MensajeResponse>`, `verificarEmail(token: string): Promise<MensajeResponse>`, `reenviarVerificacion(email: string): Promise<MensajeResponse>`)
- Modify: `frontend/src/app/(auth)/registro/page.tsx` (al registrarse ya no guarda sesión ni redirige: muestra una `Tarjeta` "Revisá tu mail" con el mensaje del backend y un enlace a `/login`)
- Create: `frontend/src/app/(auth)/verificar/page.tsx` (lee `token` con `useSearchParams`; el componente que lo usa va envuelto en `<Suspense>`; estados verificando / éxito con enlace a login / error con el mensaje y enlace a login; **la llamada se hace una sola vez** con un `useRef` de guarda, por StrictMode)
- Modify: `frontend/src/app/(auth)/login/page.tsx` (si `e.codigo === "EMAIL_NO_VERIFICADO"`: aviso + `Boton` "Reenviar mail" que llama a `reenviarVerificacion(email)` y muestra el mensaje de respuesta)

- [ ] **Step 1:** Implementar.
- [ ] **Step 2:** `tsc` + `eslint` + `npm run build` (detecta el `Suspense` faltante).
- [ ] **Step 3: Prueba en el navegador (con `docker compose watch`, modo dev):** registrarse → aviso; abrir el link desde Mailpit → "Cuenta verificada" (no "ya fue usado": Review Focus 1); login entra. Otro usuario sin verificar → login muestra aviso y "Reenviar mail" → llega un mail nuevo.
- [ ] **Step 4:** `git commit -m "agregadas pantallas de verificacion de mail"`

### Task 11: Notificaciones de cambios de estado

**Files:**
- Create: `backend/.../email/NotificacionService.java`
- Modify: `backend/.../solicitud/SolicitudService.java` (una llamada al final de cada método, después de guardar)

**Interfaces:**
- Consumes: `EmailService.enviar`, `PlantillaEmail.armar`, `app.frontend-url`.
- Produces (todos `void`, **no** `@Async`: leen la entidad dentro de la transacción de `SolicitudService` y pasan solo `String` a `EmailService.enviar`, que sí es asíncrono — así no hay `LazyInitializationException`):
  - `solicitudCreada(SolicitudServicio)` → paseador
  - `solicitudAceptada(SolicitudServicio)` → dueño
  - `solicitudConfirmada(SolicitudServicio)` → paseador
  - `solicitudRechazada(SolicitudServicio)` → dueño
  - `solicitudCancelada(SolicitudServicio, Long canceladaPorId)` → la otra parte
  - `paseoFinalizado(SolicitudServicio)` → dueño, botón "Dejá tu calificación"
- Cada mail incluye mascota, servicio y turno (`dd/MM/yyyy HH:mm`, o "sin fecha" si es `null`) y un botón a `{app.frontend-url}/solicitudes`.

- [ ] **Step 1:** Implementar y conectar.
- [ ] **Step 2: Prueba:** recorrer crear → aceptar → confirmar → iniciar → finalizar, y por separado rechazar y cancelar (por dueño y por paseador). Esperado: un mail por evento en Mailpit, al destinatario correcto, con la fecha del turno. Ningún error en `docker compose logs backend`.
- [ ] **Step 3:** `git commit -m "agregadas notificaciones por mail de las solicitudes"`

### Task 12: Documentación de email

**Files:**
- Modify: `backend/API.md` (cambio de contrato de `/api/auth/register`, nuevos `/verificar` y `/reenviar-verificacion`, error `EMAIL_NO_VERIFICADO`, campo `emailVerificado`)
- Modify: `README.md` (Mailpit en `http://localhost:8025`, variables nuevas de `.env`, cómo configurar un SMTP real)

- [ ] **Step 1:** Escribir.
- [ ] **Step 2:** `git commit -m "documentado servicio de email"` y `git push -u origin feature/email` (con OK del usuario).

---

## Fase 3 — Unir y subir a `main`

### Task 13: Prueba integral y PR

- [ ] **Step 1:** `git checkout integracion && git merge --no-ff feature/email -m "mergeada rama feature/email"`. Esperado: sin conflictos (`feature/email` sale de `integracion`).
- [ ] **Step 2:** Compilación de backend, `tsc`, `eslint`, `npm run build`.
- [ ] **Step 3:** `docker compose down -v && docker compose up --build -d`. Esperado: backend arranca y Flyway aplica V1–V10, V12, V13 sin error.
- [ ] **Step 4: Flujo completo en el navegador (checklist del día 6):** registro y verificación de dos usuarios (dueño y paseador) → paseador carga disponibilidad → dueño crea mascota y pide turno en el calendario → aceptar → confirmar → iniciar (ajustando la fecha por SQL para la demo) → finalizar → calificar → promedio y reseña visibles en el listado y el perfil. Revisar los mails en Mailpit. Revisar en un ancho de 375 px.
- [ ] **Step 5: Datos para la demo:** dejar anotado (en `README.md` o en un `.sql` aparte fuera de `db/migration`) cómo cargar un paseador con disponibilidad y reseñas y un dueño con mascotas.
- [ ] **Step 6:** `git push origin integracion` y abrir el PR `integracion` → `main` (con OK del usuario; `gh` no está instalado: usar la web de GitHub o el conector de GitHub). Descripción: qué ramas incluye, cambios de contrato (registro sin JWT), migraciones nuevas y que hay que hacer `docker compose down -v`.
- [ ] **Step 7:** Después del merge, avisar al equipo: `git pull`, actualizar `.env` con las variables de mail y `docker compose down -v`.

## Si falta tiempo, se recorta en este orden

1. Task 11 (notificaciones): queda solo el mail de verificación.
2. Sección de disponibilidad en el perfil (parte de Task 5).
3. Unificación de paleta (parte de Task 6).

No se recortan: Fase 1 completa, Tasks 7–10 y Task 13.
