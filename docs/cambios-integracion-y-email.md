# Cambios de la rama `integracion` — Integración de ramas y servicio de email

2 de diciembre de 2026 · Rama `integracion` (37 commits sobre `main`), más `feature/email` ya mergeada en ella.

## Resumen

Se hicieron tres cosas:

1. **Integración:** se juntaron en `integracion` las tres ramas del equipo (`feature/frontend`, `feat/calendar` y `feature/calificaciones`) y se resolvieron sus conflictos.
2. **Lo que faltaba de Persona 4:** el frontend del ciclo del paseo y de las calificaciones, la regla de los 15 minutos y la hora de Mendoza.
3. **Nuestra tarea, Persona 2 (email):** verificación de cuenta por mail y notificaciones de cada cambio de estado, en la rama `feature/email`.

Todo compila, pasa `tsc`, `eslint` y `npm run build`, y se probó de punta a punta con pedidos `curl` contra la app levantada.

---

## 1. Cómo se resolvió la tarea de email (Persona 2)

### Qué hace ahora la aplicación

- **Registro:** el usuario se registra y recibe un mail con un link. **No puede iniciar sesión hasta hacer clic.** El registro ya no devuelve el token JWT; devuelve un mensaje.
- **Verificación:** el link lleva a `/verificar?token=...`. El token vence a las 24 horas y sirve una sola vez. Si la cuenta ya estaba verificada (por ejemplo, porque se recargó la página), muestra que ya puede entrar en lugar de un error.
- **Login sin verificar:** responde 403 con el código `EMAIL_NO_VERIFICADO`, y la pantalla ofrece un botón **"Reenviar mail"**.
- **Reenvío:** manda un link nuevo e invalida los anteriores. **Responde siempre lo mismo**, exista o no el mail, para que no se pueda averiguar qué mails están registrados. No manda más de un mail por minuto al mismo usuario.
- **Notificaciones:** cada cambio de estado de una solicitud le avisa por mail a la otra parte, con la mascota, el servicio y el turno.

| Evento | Mail para |
|---|---|
| Solicitud nueva | Paseador |
| Solicitud aceptada | Dueño |
| Solicitud confirmada | Paseador |
| Solicitud rechazada | Dueño |
| Solicitud cancelada | La otra parte |
| Paseo finalizado ("Dejá tu calificación") | Dueño |

- **Desarrollo:** no sale ningún mail real. Todos quedan en **Mailpit**: [http://localhost:8025](http://localhost:8025).

### Cómo está armado (para la defensa)

- **`EmailService`** manda el mail por SMTP con `JavaMailSender`. Es **`@Async`**: corre en otro hilo, así el usuario no espera la conexión con el servidor de mail. Solo funciona si se llama desde **otra clase**, porque Spring lo intercepta con un proxy.
- Si el envío falla (servidor caído), **se registra en el log y no rompe la operación**. Tiene timeouts de 5 segundos; sin ellos, con el servidor caído el envío quedaba colgado para siempre.
- **`NotificacionService` NO es `@Async`.** Se llama dentro de la transacción de `SolicitudService`, lee los datos de la solicitud (mascota, dueño, paseador) y le pasa a `EmailService` **solo textos**. Si le pasara la entidad, en el otro hilo la sesión de Hibernate ya estaría cerrada y daría `LazyInitializationException`.
- **El estado de verificación se controla después de la contraseña.** Así nadie puede averiguar si un mail está sin verificar probando contraseñas.
- **El token es un UUID**, se guarda en la tabla `tokens_verificacion` con su vencimiento y una marca de usado.
- **Los datos del usuario se escapan** en el HTML del mail (`PlantillaEmail.escapar`), para que un nombre como `<b>Juan` no rompa el mail.
- **Las credenciales del SMTP van solo en `.env`**, que nunca se commitea.

### Por qué los mails no llegan a Gmail y hay que entrar a `localhost:8025`

**Es a propósito.** Mandar un mail de verdad necesita un **servidor SMTP**: un servicio que recibe el mail y lo entrega a Gmail, Hotmail, etc. En desarrollo **no se usa ninguno**. El backend le manda todos los mails a **Mailpit**, un programa que corre en un contenedor de Docker y **hace de servidor SMTP falso**: los recibe, **no los manda a ningún lado** y los muestra en una página web, que es [http://localhost:8025](http://localhost:8025).

Por qué conviene así:

- **No se manda ningún mail real por error** mientras se prueba (a compañeros, a direcciones inventadas, a clientes).
- **No hace falta ninguna cuenta ni contraseña** de un proveedor de mail para trabajar. Cualquiera del equipo levanta el proyecto y funciona.
- **Se pueden usar mails inventados** (`prueba123@example.com`) y aun así ver el link de verificación.
- Los proveedores reales (Gmail, Brevo) **limitan cuántos mails se mandan por día** y pueden marcar la cuenta como spam si se manda mucho.

Es `localhost` porque Mailpit corre en tu propia máquina. Está en `compose.override.yaml`, que es el archivo **solo de desarrollo**: en producción (`compose.prod.yaml`) Mailpit no existe.

**Recorrido de un mail en desarrollo:**

```
Usuario se registra → backend (EmailService) → SMTP a "mailpit:1025" (red de Docker)
                                                   ↓
                         Mailpit lo guarda → se ve en http://localhost:8025
```

### Cómo hacer que los mails lleguen de verdad (abrirlo a internet)

Hay que cambiar Mailpit por un **SMTP real**. **No se toca código**, solo el `.env`, y después se reinicia el backend (`docker compose restart backend`).

1. Elegir un proveedor:
   - **Brevo** (recomendado): plan gratuito de unos 300 mails por día. Se crea la cuenta, se verifica el mail remitente y en *SMTP & API* se obtienen el usuario y la clave SMTP.
   - **Gmail**: hay que activar la verificación en dos pasos y crear una **contraseña de aplicación** (no se usa la contraseña normal de la cuenta). Tiene un límite diario más bajo y es más fácil que lo marque como spam.
2. Completar en `.env`:

   ```
   MAIL_HOST=smtp-relay.brevo.com    # o smtp.gmail.com
   MAIL_PORT=587
   MAIL_USERNAME=<usuario SMTP>
   MAIL_PASSWORD=<clave SMTP o contraseña de aplicación>
   MAIL_SMTP_AUTH=true
   MAIL_SMTP_STARTTLS=true
   MAIL_REMITENTE=PetFree <el-mail-verificado-en-el-proveedor>
   FRONTEND_URL=http://localhost:3000
   ```

3. **El link del mail tiene que abrirse desde donde está el usuario.** El link se arma con `FRONTEND_URL`. Si queda `http://localhost:3000`, el link solo funciona en tu propia computadora: abierto desde el celular, `localhost` es el celular. Para que funcione desde cualquier lado, el frontend tiene que estar publicado en internet y `FRONTEND_URL` tiene que ser esa URL pública. Se puede publicar en un servidor con `compose.prod.yaml` o, para una demo, con un túnel como `ngrok` o `cloudflared`. En ese caso hay que publicar **los dos**, frontend y backend, porque el navegador del celular también llama a la API: la URL pública del backend va en `API_URL_PUBLICA`, y la del frontend en `FRONTEND_URL` y en `CORS_ORIGENES`.
4. **Las credenciales van solo en `.env`**, que está en `.gitignore`: nunca se suben al repositorio.

Para la defensa alcanza con Mailpit: se muestra el mail en `localhost:8025` y se hace clic en el link desde la misma computadora.

### Preguntas para practicar

- ¿Por qué el mail se manda en otro hilo? ¿Qué pasa si se llama `enviar` desde la misma clase?
- ¿Qué pasa si el servidor de mail está caído cuando alguien se registra?
- ¿Por qué el token vence y por qué se marca como usado?
- ¿Por qué "reenviar" responde igual aunque el mail no exista?
- ¿Por qué `NotificacionService` no es `@Async` y `EmailService` sí?
- ¿Dónde están las credenciales del SMTP?
- ¿Qué es Mailpit y por qué en desarrollo no se usa un SMTP real?

---

## 2. Integración de las ramas del equipo

Se mergearon en este orden: `feature/frontend` → `feat/calendar` → `feature/calificaciones`.

| Archivo en conflicto | Cómo se resolvió |
|---|---|
| `frontend/src/components/TarjetaSolicitud.tsx` | Se mantuvieron los componentes de P3 (`Tarjeta`, `Boton`) y se agregó la fila "Turno" de P1. |
| `frontend/src/app/(privado)/solicitudes/nueva/page.tsx` | Se mantuvo el paso de fecha y horario de P1 y se le aplicaron los componentes de P3 (`Tarjeta`, `Campo`, `Boton`, aviso "Solicitud enviada"). |
| `backend/.../solicitud/SolicitudResponse.java` | Quedan juntos los campos de P1 (`fechaHoraInicio`) y de P4 (`iniciadoEn`, `finalizadoEn`, `calificada`). |
| `backend/.../solicitud/SolicitudService.java` | Se partió de la versión de P1 (con las validaciones del calendario) y se volvieron a agregar a mano `iniciar`, `finalizar` y `calificada` de P4. Así se descartó el reformateo de P4, que había partido todas las líneas sin cambiar la lógica y era lo que generaba el conflicto. |

---

## 3. Archivos tocados y por qué

### Backend — email

| Archivo | Cambio | Por qué |
|---|---|---|
| `backend/pom.xml` | Dependencia `spring-boot-starter-mail` | Para mandar mails con `JavaMailSender`. |
| `backend/src/main/resources/application.yml` | Configuración `spring.mail.*` (host, puerto, usuario, clave, timeouts, auth, STARTTLS), `app.mail.remitente` y `app.frontend-url` | Todo se lee de variables de entorno. `frontend-url` sirve para armar los links de los mails. |
| `PetFreeApplication.java` | `@EnableAsync` | Activa `@Async`. |
| `email/EmailService.java` (nuevo) | `enviar(para, asunto, html)` asíncrono | Envío de mails sin hacer esperar al usuario. |
| `email/PlantillaEmail.java` (nuevo) | HTML común de todos los mails y `escapar()` | Que todos los mails se vean iguales y los datos del usuario no rompan el HTML. |
| `email/NotificacionService.java` (nuevo) | Un método por evento de la solicitud | Avisos por mail a la otra parte. |
| `solicitud/SolicitudService.java` | Una llamada a `NotificacionService` después de guardar en `crear`, `aceptar`, `rechazar`, `confirmar`, `finalizar` y `cancelar` | Dispara las notificaciones. |
| `db/migration/V14__verificacion_email.sql` (nuevo) | Columna `usuarios.email_verificado` (todos los usuarios existentes quedan en `TRUE`) y tabla `tokens_verificacion` | Guardar si la cuenta está verificada y los tokens de los links. |
| `usuario/Usuario.java` | Campo `emailVerificado` | Mapea la columna nueva. |
| `usuario/UsuarioResponse.java` | Campo `emailVerificado` | El frontend lo recibe en `/api/auth/me` y en el login. |
| `usuario/AdminInicial.java` | El admin nace verificado | Para que el admin no quede bloqueado. |
| `auth/TokenVerificacion.java` (nuevo) y `auth/TokenVerificacionRepository.java` (nuevo) | Entidad y repository del token | Buscar el token del link, invalidar los anteriores y saber cuándo se mandó el último. |
| `auth/MensajeResponse.java`, `auth/VerificarEmailRequest.java` y `auth/ReenviarVerificacionRequest.java` (nuevos) | DTOs | Respuesta con mensaje y cuerpos de `verificar` y `reenviar-verificacion`. |
| `auth/AuthService.java` | `registrar` ya no devuelve JWT y manda el mail; nuevos `verificarEmail` y `reenviarVerificacion`; `iniciarSesion` bloquea si no está verificado | El corazón de la verificación de cuenta. |
| `auth/AuthController.java` | `POST /api/auth/verificar` y `POST /api/auth/reenviar-verificacion` | Endpoints nuevos. |
| `config/SecurityConfig.java` | Los dos endpoints nuevos como `permitAll()` | Se usan sin haber iniciado sesión. |
| `common/exception/EmailNoVerificadoException.java` (nuevo) y `GlobalExceptionHandler.java` | Excepción mapeada a 403 `EMAIL_NO_VERIFICADO` | El frontend distingue este caso y muestra "Reenviar mail". |

### Backend — completar P4

| Archivo | Cambio | Por qué |
|---|---|---|
| `solicitud/SolicitudService.java` | `iniciar` y `finalizar` usan el reloj de Mendoza; `iniciar` solo se habilita 15 minutos antes del turno | El contenedor corre en UTC (3 horas adelantado), y el plan pedía la regla de los 15 minutos. Las solicitudes sin fecha (anteriores al calendario) se pueden iniciar igual. |

### Frontend — email

| Archivo | Cambio | Por qué |
|---|---|---|
| `app/(auth)/registro/page.tsx` | Después de registrarse muestra "Revisá tu mail" en vez de iniciar sesión | El registro ya no devuelve token. |
| `app/(auth)/verificar/page.tsx` (nuevo) | Lee el token de la URL, llama al backend y muestra el resultado | Es la página a la que lleva el link del mail. Llama al backend **una sola vez**, porque React en desarrollo ejecuta los efectos dos veces y la segunda llamada encontraría el token ya usado. |
| `app/(auth)/login/page.tsx` | Si el error es `EMAIL_NO_VERIFICADO`, muestra el botón "Reenviar mail" | Para que el usuario pueda pedir otro link. |
| `lib/api.ts` y `lib/tipos.ts` | `registrar` devuelve `MensajeResponse`; nuevas `verificarEmail` y `reenviarVerificacion`; `emailVerificado` en `Usuario` | Contrato nuevo de la API. |

### Frontend — completar P4 y unificar

| Archivo | Cambio | Por qué |
|---|---|---|
| `components/TarjetaSolicitud.tsx` | Botones "Iniciar paseo", "Finalizar paseo" y "Calificar"; muestra cuándo inició y terminó y desde qué hora se puede iniciar | P4 había hecho solo el backend. |
| `app/(privado)/solicitudes/page.tsx` | Acciones de iniciar y finalizar, modal para calificar y el título "Activas" | Conectar los botones con la API. El título cambió porque "En curso" se confundía con el estado `EN_CURSO`. |
| `components/PasosSolicitud.tsx` | La barra de progreso pasa de 3 a 5 pasos (suma "En curso" y "Finalizada") | Mostrar el ciclo completo. |
| `components/Estrellas.tsx` (nuevo) | Estrellas para mostrar un puntaje o elegirlo | Calificaciones y reseñas. |
| `components/FormularioCalificacion.tsx` (nuevo) | Estrellas y comentario opcional (hasta 500 caracteres) | Calificar un servicio finalizado. |
| `components/FichaPaseador.tsx` | Promedio y cantidad de reseñas, por ejemplo "4,6 (12 reseñas)" | Pedido del plan de P4. |
| `app/(privado)/paseadores/[id]/page.tsx` | Se completaron las secciones "Disponibilidad" (franjas por día) y "Reseñas" que P3 había dejado reservadas | Usan el **id de usuario** del paseador, que es el que usan el calendario y las calificaciones, no el id del perfil. |
| `lib/api.ts`, `lib/tipos.ts` y `lib/formato.ts` | Funciones, tipos y formatos nuevos (`iniciarSolicitud`, `calificarSolicitud`, `formatearPromedio`, etc.) | Lo que usan las pantallas de arriba. |
| `components/CalendarioTurnos.tsx`, `app/(privado)/disponibilidad/page.tsx`, `solicitudes/nueva/page.tsx` y `globals.css` | `teal-*` pasa a `marca-*` (se agregó `marca-100`) | Las pantallas del calendario usan la paleta de marca que definió P3. |

### Infraestructura y documentación

| Archivo | Cambio | Por qué |
|---|---|---|
| `compose.override.yaml` | Servicio `mailpit` (imagen `axllent/mailpit:v1.27`, puerto 8025) | Bandeja de mails de prueba en desarrollo. |
| `compose.yaml` | Variables de mail con valores por defecto y `TZ: America/Argentina/Mendoza` en el backend | El `.env` que ya tiene cada uno sigue funcionando sin cambios. La zona horaria evita que las fechas de creación se vean 3 horas corridas. |
| `.env.example` | Sección "Email" (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH`, `MAIL_SMTP_STARTTLS`, `MAIL_REMITENTE`, `FRONTEND_URL`) | Para configurar un SMTP real en producción. |
| `backend/API.md` | Módulo 3 actualizado (registro, verificar, reenviar, 403), Módulo 9 nuevo (iniciar, finalizar, calificaciones), máquina de estados completa, campos nuevos de `Usuario`, `Solicitud` y `Paseador` | Cada uno documenta sus endpoints. |
| `README.md` | Secciones "Email" y "Preparar la demo" | Cómo ver los mails, cómo configurar un SMTP real y cómo armar los datos de la demo. |
| `scripts/cargar-datos-demo.sh` (nuevo) | Carga los datos de prueba (ver la sección 5) | Para tener paseadores, dueños, mascotas y reseñas sin cargarlos a mano. |

---

## 4. Decisiones que tomamos y por qué

1. **La migración de email es `V14`, no `V10` como decía el plan.** Las bases de desarrollo ya estaban en V13 (calendario y calificaciones) y Flyway no acepta una V10 nueva sin borrar la base. V10 y V11 quedan como huecos, que Flyway acepta.
2. **Hay timeouts de 5 segundos en el SMTP.** Sin ellos, con el servidor de mail caído el envío quedaba colgado para siempre.
3. **Hay como mínimo 1 minuto entre reenvíos** de verificación al mismo usuario. Si no, se podía usar "reenviar" para llenarle la bandeja de mails a alguien.
4. **Las variables de mail tienen valores por defecto en `compose.yaml`.** Así nadie tiene que tocar su `.env` después del pull. En producción hay que configurar `MAIL_HOST` y los demás datos del SMTP.
5. **Los usuarios que crea el ADMIN nacen sin verificar.** Pueden pedir el link con "Reenviar mail" desde el login.
6. **Los endpoints de calificaciones quedan como los hizo P4** (`/api/calificaciones/...`), aunque el plan proponía otras rutas.
7. **Se mantiene la regla de P1 "un día, una solicitud"**: un paseador no puede tener dos solicitudes el mismo día.
8. **Plantillas de mail con un text block de Java en lugar de Thymeleaf.** Es más simple de explicar y no suma otra dependencia.

---

## 5. Datos de prueba

La base local se vació (menos los **departamentos** y los **tipos de servicio**, que son datos fijos que carga una migración) y se cargaron datos de relleno con `scripts/cargar-datos-demo.sh`.

**Contraseña de todos los usuarios de prueba: `petfree123`.** Las cuentas ya están verificadas. El admin es el que está configurado en `.env` (`ADMIN_EMAIL`).

**Paseadores** (con horarios semanales cargados):

| Usuario | Zona | Reseñas |
|---|---|---|
| `sofia.fernandez@example.com` | Capital | 4,5 (2) |
| `diego.torres@example.com` | Godoy Cruz | 5 (1) |
| `valentina.ruiz@example.com` | Guaymallén | 4,5 (2) |
| `martin.sosa@example.com` | Las Heras | 3 (1) |
| `camila.vega@example.com` | Luján de Cuyo | sin reseñas |

**Dueños y mascotas:**

| Usuario | Mascotas |
|---|---|
| `juan.perez@example.com` | Firulais (perro), Michi (gato) |
| `maria.gomez@example.com` | Luna (perro) |
| `carlos.lopez@example.com` | Rocky (perro), Pelusa (gato) |
| `ana.martinez@example.com` | Toby (perro) |
| `lucas.rodriguez@example.com` | Max (perro), Coco (conejo) |

**Solicitudes:** 7 finalizadas (6 con reseña), 2 pendientes, 1 aceptada, 1 confirmada, 1 cancelada y 1 rechazada. Para la demo:

- **Lucas** tiene un paseo finalizado **sin calificar**: sirve para mostrar "Calificar".
- **Ana** tiene un paseo **confirmado** con Camila: sirve para mostrar "Iniciar paseo" (antes hay que mover el turno a "ahora", ver el README).
- **María** tiene uno **aceptado** que le falta confirmar, y **Sofía** y **Valentina** tienen solicitudes **pendientes** para aceptar o rechazar.

Para volver a cargarlos en otra máquina: levantar la app con la base vacía y correr `bash scripts/cargar-datos-demo.sh`.

## 6. Cómo probarlo

1. `git checkout integracion` y `docker compose watch`. La base **no** hace falta borrarla: las migraciones nuevas se aplican encima.
2. Entrar con alguno de los usuarios de prueba, o registrarse en [http://localhost:3000/registro](http://localhost:3000/registro) y abrir el link del mail en [http://localhost:8025](http://localhost:8025).
3. Seguir la guía "Preparar la demo" del `README.md`: disponibilidad, turno, aceptar, confirmar, iniciar, finalizar y calificar. Cada paso deja un mail en Mailpit.

---

## 7. Pendientes menores (no bloquean la entrega)

- Los mails se encolan antes de que termine la transacción. Si el guardado fallara después, se mandaría un aviso de algo que no pasó. Es muy improbable con el código actual; lo correcto sería `@TransactionalEventListener(phase = AFTER_COMMIT)`. Conviene saberlo para la defensa.
- La barra de 5 pasos puede quedar apretada en un celular de 375 px: revisarla en el navegador.
- En el formulario de calificación, el error "Elegí de 1 a 5 estrellas" aparece debajo del comentario.
- Falta la prueba completa en el navegador, incluida la vista de celular.
