# PetFree — Plan de la próxima entrega

Nov 25, 2026 · @Matías

## Cómo usar este plan

Cada uno tiene una tarea con pasos numerados. Cada paso dice qué archivo tocar, qué cambiar y qué tenés que entender antes de seguir. Lo que se evalúa es que puedas explicar tu código, así que no avances al paso siguiente si no entendés el actual.

| Persona | Tarea | Rama |
| --- | --- | --- |
| Persona 1 | Calendario de disponibilidad de paseadores | `feature/calendario` |
| Persona 2 | Servicio de email: verificación de cuenta y notificaciones | `feature/email` |
| Persona 3 | Mejoras de frontend | `feature/frontend` |
| Persona 4 | Ciclo del paseo (iniciar y finalizar) y calificaciones | `feature/calificaciones` |

### Reglas del equipo

- **Una rama por persona**, creada desde `main`. Nadie commitea directo a `main`.
- **Todo entra por pull request** y lo revisa otro integrante antes del merge. Así cada uno lee el código de los demás, y eso también ayuda en la evaluación.
- **Commits chicos y frecuentes**, con mensajes en español como los que ya hay ("agregada tabla disponibilidad"). Un commit por paso del plan es una buena medida.
- **Todos los días, antes de arrancar:** `git pull origin main` y mergear `main` en tu rama.
- **Cada uno documenta sus endpoints nuevos** en `backend/API.md`, con el mismo formato que los módulos existentes.

### Números de migración Flyway (asignados de antemano)

Si dos personas crean un `V8__...`, el backend no arranca. Por eso cada uno ya tiene sus números:

| Persona | Migraciones |
| --- | --- |
| Persona 1 — Calendario | `V8`, `V9` |
| Persona 2 — Email | `V10`, `V11` |
| Persona 4 — Calificaciones | `V12`, `V13` |
| Persona 3 — Frontend | ninguna |

- **Nunca edites una migración que ya está en `main`** (V1 a V7). Flyway guarda una firma de cada archivo y, si cambia, el backend no levanta. Para corregir algo, se crea una migración nueva.
- Si al hacer pull aparece una migración con número **menor** a una que ya aplicaste localmente, Flyway falla. En desarrollo se resuelve reseteando la base: `docker compose down -v` y volver a levantar.

### Archivos que tocan varias personas

Estos son los lugares donde va a haber conflictos de merge si no se coordinan:

| Archivo | Quién lo toca | Regla |
| --- | --- | --- |
| `solicitud/SolicitudServicio.java`, `SolicitudService.java`, `SolicitudResponse.java` | P1 (fecha y hora), P4 (iniciar/finalizar), P2 (notificaciones) | P1 y P4 trabajan en métodos distintos. P2 agrega las notificaciones recién cuando P1 y P4 mergearon. |
| `frontend/src/lib/tipos.ts` y `api.ts` | Todos | Agregar al final de la sección que corresponda y hacer pull seguido. |
| `solicitudes/nueva/page.tsx` | P1 | P3 no lo toca hasta que P1 mergee. |
| `components/TarjetaSolicitud.tsx` | P4 | P3 no lo toca hasta que P4 mergee. |
| `auth/AuthService.java`, `(auth)/registro/page.tsx`, `application.yml`, `compose*.yaml` | P2 | Los demás no los tocan. |
| `paseadores/[id]/page.tsx` (perfil del paseador, nuevo) | P3 lo crea; P1 y P4 le agregan secciones | P3 lo mergea temprano, en la primera semana. |

## Herramientas e IAs

La IA se usa para entender y para destrabarse, no para generar la tarea entera. Regla del equipo: **no se commitea ninguna línea que no puedas explicar en voz alta.**

### Herramientas (todas gratuitas)

| Para qué | Herramienta | Quién la usa |
| --- | --- | --- |
| Editar backend (Java/Spring) | IntelliJ IDEA Community, o VS Code con el *Extension Pack for Java* | P1, P2, P4 |
| Editar frontend (Next.js/TypeScript) | VS Code con las extensiones de ESLint y Tailwind CSS IntelliSense | Todos |
| Levantar todo | Docker: `docker compose watch` (ver `README.md`) | Todos |
| Ver y consultar la base | DBeaver, conectado a `localhost:5433` | P1, P2, P4 |
| Probar endpoints sin frontend | Bruno o Postman (o el cliente HTTP de IntelliJ) | P1, P2, P4 |
| Ver los mails enviados en desarrollo | Mailpit, en `http://localhost:8025` (lo agrega P2) | P2, y todos para probar |
| Revisar responsive y accesibilidad | DevTools de Chrome: modo dispositivo y Lighthouse | P3 |
| Ramas, pull requests y revisión | Git + GitHub | Todos |

### IAs para cada uno

| IA | Para qué sirve más | Cómo conseguirla |
| --- | --- | --- |
| GitHub Copilot (en VS Code o IntelliJ) | Chat que ve el archivo abierto; autocompletado mientras escribís | Gratis para estudiantes verificados con GitHub Education; si no, el plan Free con límite mensual |
| Gemini Code Assist (extensión de VS Code o IntelliJ) | Lo mismo que Copilot, como alternativa | Plan gratuito para uso individual con cuenta de Google |
| ChatGPT o Gemini (web) | Explicaciones de conceptos, preguntas de "por qué", repaso para la defensa | Cuenta gratuita |
| Claude Code | Revisar los pull requests de todos antes del merge, destrabar errores difíciles, generar preguntas de examen sobre cada PR | Requiere el plan Pro (pago); con la cuenta gratuita de claude.ai se puede usar el chat web para lo mismo, pegando el código |

Los planes gratuitos cambian seguido: confirmen las condiciones al registrarse.

### Cómo usar la IA para aprender, no para copiar

1. **Primero que te explique el código que ya existe.** Pegá el archivo (por ejemplo `SolicitudService.java`) y preguntá qué hace cada método y por qué está así.
2. **Pedí de a un paso del plan, nunca la tarea entera.** Un paso = un pedido = un commit.
3. **Si aparece algo que no conocés** (`@Async`, `@Scheduled`, una consulta JPQL, un hook de React), preguntá qué es antes de aceptarlo.
4. **Escribí vos y pedí revisión.** Es más lento, pero es lo que después podés defender.
5. **Pedí que te tome examen:** "hacéme 5 preguntas sobre este código como si fueras el profesor".

Plantilla para pedir un paso (copiala y completá los corchetes):

```markdown
Estoy en un proyecto académico: Spring Boot 4 + Java 21 + PostgreSQL con Flyway,
frontend Next.js + TypeScript + Tailwind. Convenciones del proyecto:
- Nombres de clases, métodos y variables en español.
- DTOs como records de Java (XxxRequest, XxxResponse).
- Errores con excepciones propias: ReglaNegocioException, RecursoNoEncontradoException,
  AccesoDenegadoException, TransicionInvalidaException.
- Estructura por paquete de dominio: entidad, repository, service, controller, DTOs.

Así está hoy el archivo que voy a tocar:
[pegar el archivo]

Quiero hacer este paso: [pegar el paso del plan]

No me des la solución completa todavía. Primero explicame qué tengo que cambiar y
por qué. Después yo lo escribo y te lo paso para que lo revises.
```

## Orden de trabajo

La entrega es el jueves 3/12. Se trabaja del jueves 26/11 al miércoles 2/12, y el 3/12, antes de entregar, queda solo para arreglos y ensayo. Si algo se atrasa, se recortan primero los pasos marcados como *(Opcional)*. Cada persona tiene su tarea completa, día por día, en su sección de abajo.

&#91;embedded content: orden de trabajo · 4 personas, 3 etapas\]

Dependencias que hay que respetar:

- **Fin del día 2:** P3 mergea los componentes base y el perfil del paseador; P4 mergea iniciar y finalizar.
- **Fin del día 3:** P1 mergea el backend del calendario; P2 mergea la verificación de cuenta.
- **Día 4:** P2 y P4 traen `main` y usan lo de P1 (la fecha del turno).
- **Fin del día 5:** todos mergean su pull request final.
- **Día 6:** no entra ninguna funcionalidad nueva, solo arreglos y el ensayo.

## Persona 1 — Calendario de disponibilidad

El paseador carga sus horarios semanales (por ejemplo, "lunes de 9 a 13") y el dueño elige un día y un horario libre al pedir el servicio. Es la tarea más difícil: cambia el modelo de datos, agrega reglas de negocio con casos borde y modifica una pantalla que ya funciona. Hoy `solicitudes_servicio` no tiene fecha ni hora.

**Decisión de diseño:** la disponibilidad es **semanal y se repite** (día de la semana + franja horaria), no fechas sueltas. Es más simple de programar y de explicar. Los turnos se ofrecen cada 30 minutos.

**Fecha clave:** tu backend tiene que estar mergeado en `main` al final del **día 3**. P2 y P4 lo necesitan.

### Día 1 (jueves 26/11) — Preparación y base de datos

1. **Preparar el entorno.** `git checkout main`, `git pull`, `git checkout -b feature/calendario`. Levantá todo con `docker compose watch` y verificá que entrás a la app con un dueño y con un paseador.
2. **Entender lo que existe.** Leé `SolicitudService.crear()` y `cargarDuracionYDireccion()`, y las migraciones `V5__crear_paseador_perfiles.sql` y `V7__crear_solicitudes_servicio.sql`. Dibujá en papel las tablas y cómo se relacionan.
   - *Para entender:* por qué `application.yml` tiene `ddl-auto: validate`. Hibernate no crea tablas: solo verifica que la entidad Java coincida con la tabla que creó Flyway. Si no coinciden, el backend no arranca.
3. **Migración `V8__crear_disponibilidad_paseador.sql`.** Tabla `disponibilidad_paseador` con `id`, `paseador_id` (FK a `usuarios`), `dia_semana` (SMALLINT con `CHECK` entre 1 y 7), `hora_desde` y `hora_hasta` (TIME, con `CHECK (hora_desde < hora_hasta)`). Un índice sobre `paseador_id`.
   - *Para entender:* por qué la FK va a `usuarios` y no a `paseador_perfiles` (las solicitudes ya identifican al paseador por `usuarios.id`), y qué protege un `CHECK` que no protege el código Java.
4. **Migración `V9__agregar_fecha_hora_a_solicitudes.sql`.** `ALTER TABLE solicitudes_servicio ADD COLUMN fecha_hora_inicio TIMESTAMP;` y un índice sobre `(paseador_id, fecha_hora_inicio)`.
   - *Para entender:* por qué la columna queda opcional (nullable): las solicitudes viejas no tienen fecha.
5. **Paquete nuevo `disponibilidad`**, copiando la estructura del paquete `mascota`: entidad `DisponibilidadPaseador` (con `LocalTime` para las horas) y `DisponibilidadRepository`. Levantá el backend: si arranca, la entidad coincide con la tabla.

**Cierre del día:** commit y push de la rama.

### Día 2 (viernes 27/11) — Reglas de negocio

6. **Endpoints de disponibilidad:** records `FranjaRequest` y `FranjaResponse`, `DisponibilidadService` y `DisponibilidadController`.
   - `GET /api/paseadores/{id}/disponibilidad` devuelve las franjas del paseador.
   - `PUT /api/paseadores/me/disponibilidad` (solo `PASEADOR`) reemplaza todas sus franjas por la lista que manda.
   - Reglas en el service: desde menor que hasta, y sin franjas superpuestas el mismo día. Si no se cumplen, `ReglaNegocioException`.
7. **Agregar la fecha a la solicitud.** Campo `fechaHoraInicio` (`LocalDateTime`) en `SolicitudServicio`, `CrearSolicitudRequest` (con `@NotNull` y `@Future`) y `SolicitudResponse`.
8. **Validar el turno en `SolicitudService.crear()`** con un método privado `validarTurno(paseador, inicio, duracion)`:
   - El turno tiene que caer completo dentro de una franja del paseador para ese día de la semana.
   - No se puede superponer con otra solicitud del mismo paseador en estado `ACEPTADO_PASEADOR`, `CONFIRMADO_DUENO` o `EN_CURSO`.
   - Para traer esas solicitudes, agregá en el repository `findByPaseadorIdAndEstadoInAndFechaHoraInicioBetween(...)` (el inicio y el fin de ese día).
   - Los servicios sin duración (peluquería, veterinaria) ocupan 1 hora por defecto.
   - *Para entender (te lo van a preguntar):* dos turnos A y B se superponen si `A.inicio < B.fin` **y** `B.inicio < A.fin`. Probá la fórmula en papel con turnos que se tocan en el borde (10:00–11:00 y 11:00–12:00 no se superponen).

**Cierre del día:** commit y push.

### Día 3 (lunes 30/11) — Terminar y mergear el backend

9. **Revalidar en `aceptar()`.** Dos dueños pueden pedir el mismo horario mientras ambas solicitudes están pendientes. Cuando el paseador acepta la segunda, tiene que fallar con "Ya tenés un paseo aceptado en ese horario".
10. **Endpoint de horarios libres:** `GET /api/paseadores/{id}/horarios-libres?fecha=2026-12-03&duracion=1` devuelve la lista de horas de inicio posibles. Recorré cada franja de ese día en pasos de 30 minutos y descartá los horarios ocupados y los que ya pasaron (si la fecha es hoy).
    - *Para entender:* por qué conviene calcular esto en el backend y no en el frontend (la regla vive en un solo lugar).
11. **Probar con Bruno o Postman:** franja inválida, turno fuera de franja, turno superpuesto, turno que toca el borde, aceptar dos solicitudes al mismo horario.
12. **Documentar** los endpoints en `backend/API.md` y abrir el **pull request del backend**. Que lo revise alguien del equipo (con Copilot o Claude Code como apoyo) y mergearlo antes de terminar el día.

### Día 4 (martes 1/12) — Pantalla del paseador

13. **Pantalla `(privado)/disponibilidad/page.tsx`:** los 7 días con sus franjas, botones para agregar y quitar, y uno para guardar. Tipos en `lib/tipos.ts` y funciones en `lib/api.ts`.
14. **Enlace en `Navbar.tsx`**, solo para el rol `PASEADOR`.
    - *Para entender:* cómo la pantalla pasa de la lista de franjas en el estado de React al JSON del `PUT`.

### Día 5 (miércoles 2/12) — Elegir turno y cierre

15. **Elegir el turno en `solicitudes/nueva/page.tsx`:** un paso nuevo "Fecha y horario", con un calendario para elegir el día y, debajo, los horarios libres como botones.
    - Para el calendario, la librería `react-day-picker`: permite deshabilitar los días en que el paseador no trabaja.
    - **Trampa de zona horaria:** mandá la fecha como `"2026-12-03T10:00"`, sin `Z`. No uses `toISOString()`: convierte a UTC y el turno se corre 3 horas.
16. **Mostrar la fecha** en `TarjetaSolicitud.tsx` (avisale a P4, que también toca ese archivo), con una función nueva en `lib/formato.ts` que use `Intl.DateTimeFormat("es-AR")`.
17. *(Opcional, si sobra tiempo)* Mostrar la disponibilidad en el perfil del paseador que creó P3.
18. **Pull request final**, revisión y merge antes de terminar el día.

### Día 6 (jueves 3/12) — Arreglos y ensayo

19. Solo arreglos que salgan de la prueba del flujo completo con el equipo. Nada nuevo.
20. Practicá en voz alta estas preguntas con tu código abierto:
    - ¿Cómo detectás que dos turnos se superponen?
    - ¿Qué pasa si dos dueños piden el mismo horario?
    - ¿Por qué disponibilidad semanal y no por fecha?
    - ¿Cómo evitaste el problema de zona horaria?

### Terminado cuando

- [ ] Un paseador carga sus franjas y las ve guardadas al recargar.
- [ ] El dueño solo puede elegir días y horarios libres del paseador.
- [ ] El backend rechaza turnos fuera de franja o superpuestos, aunque se llame a la API directo.
- [ ] No se pueden aceptar dos solicitudes en el mismo horario.
- [ ] La fecha y hora se ven bien en la tarjeta de la solicitud.

## Persona 2 — Servicio de email

Al registrarse, el usuario recibe un mail con un link y no puede iniciar sesión hasta verificar su cuenta. Después, cada cambio de estado de una solicitud le avisa por mail a la otra parte. Hoy `AuthService.registrar()` devuelve el token apenas te registrás y `registro/page.tsx` te manda directo a `/paseadores`: eso es lo que cambia.

**Fecha clave:** la verificación de cuenta tiene que estar mergeada al final del **día 3**. Las notificaciones (días 4 y 5) necesitan el backend de P1 y P4 ya en `main`.

### Día 1 (jueves 26/11) — Preparación y envío de mails

1. **Preparar el entorno.** `git checkout main`, `git pull`, `git checkout -b feature/email`. Levantá todo con `docker compose watch`.
2. **Entender el flujo actual de registro y login:** `AuthController`, `AuthService`, `JwtService` y `(auth)/registro/page.tsx`.
   - *Para entender:* qué es el JWT, quién lo genera y dónde lo guarda el frontend (`lib/auth.ts`).
3. **Mailpit para desarrollo.** Agregá un servicio `mailpit` (imagen `axllent/mailpit`) en `compose.override.yaml`, con el puerto 8025 publicado para ver la bandeja. El backend le manda los mails por SMTP al puerto 1025, dentro de la red de Docker.
   - *Para entender:* por qué va en `compose.override.yaml` (solo desarrollo) y no en `compose.yaml`. En desarrollo no se manda ningún mail real: todos quedan atrapados en Mailpit.
4. **Configuración.** En `pom.xml`, la dependencia `spring-boot-starter-mail`. En `application.yml`, `spring.mail.host`, `port`, `username` y `password` leídos de variables de entorno, más `app.mail.remitente` y `app.frontend-url` (para armar los links). Agregá las variables a `compose.yaml` y a `.env.example`.
5. **`EmailService`** en un paquete nuevo `email`, con un método `enviar(para, asunto, html)` que use `JavaMailSender`. Marcalo con `@Async` y agregá `@EnableAsync` en `PetFreeApplication`. Si el envío falla, se registra en el log y no rompe la operación.
   - *Para entender:* `@Async` hace que el mail se mande en otro hilo, así el usuario no espera la conexión SMTP. Solo funciona si el método se llama desde **otra** clase (Spring lo intercepta con un proxy).
6. **Primera prueba:** mandá un mail de prueba y miralo en `http://localhost:8025`.

**Cierre del día:** commit y push de la rama.

### Día 2 (viernes 27/11) — Verificación en el backend

7. **Migración `V10__verificacion_email.sql`:**
   - `ALTER TABLE usuarios ADD COLUMN email_verificado BOOLEAN NOT NULL DEFAULT FALSE;`
   - `UPDATE usuarios SET email_verificado = TRUE;` para que los usuarios existentes y el admin no queden bloqueados.
   - Tabla `tokens_verificacion`: `id`, `usuario_id` (FK), `token` (VARCHAR(64) único), `expira_en` (TIMESTAMP) y `usado` (BOOLEAN).
8. **Entidades.** Campo `emailVerificado` en `Usuario.java` y en `UsuarioResponse`. En `AdminInicial.java`, el admin nace verificado. Entidad `TokenVerificacion` y su repository.
9. **Cambiar el registro.** `AuthService.registrar()` crea el usuario, genera un token (`UUID.randomUUID()`, vence en 24 horas) y manda el mail con el link `{app.frontend-url}/verificar?token=...`. **Ya no devuelve el JWT:** devuelve un mensaje. Esto cambia el contrato de la API: avisá al equipo.
10. **`POST /api/auth/verificar`** con `{ "token": "..." }`. Controla que el token exista, no esté vencido ni usado; marca al usuario como verificado y el token como usado. Agregalo como `permitAll()` en `SecurityConfig`.

**Cierre del día:** commit y push.

### Día 3 (lunes 30/11) — Login, reenvío y pantallas

11. **Bloquear el login sin verificar.** En `iniciarSesion()`, si el mail no está verificado, lanzá una excepción nueva `EmailNoVerificadoException`. Mapeala en `GlobalExceptionHandler` a 403 con código `EMAIL_NO_VERIFICADO`.
12. **`POST /api/auth/reenviar-verificacion`** con `{ "email": "..." }`. Invalida los tokens anteriores y manda uno nuevo. **Responde siempre lo mismo**, exista o no el mail.
    - *Para entender:* si respondiera distinto, cualquiera podría averiguar qué mails están registrados.
13. **Frontend:**
    - `registro/page.tsx`: después de registrarse muestra "Te mandamos un mail a ..." en vez de redirigir.
    - Página nueva `(auth)/verificar/page.tsx`: lee el `token` de la URL, llama al endpoint y muestra el resultado con un link al login.
    - `login/page.tsx`: si el error es `EMAIL_NO_VERIFICADO`, muestra el aviso y un botón "Reenviar mail".
14. **Documentar** en `backend/API.md` y abrir el **pull request de la verificación**. Revisión y merge antes de terminar el día.

### Día 4 (martes 1/12) — Notificaciones

15. `git pull origin main` para traer el backend de P1 (calendario) y P4 (iniciar y finalizar).
16. **`NotificacionService`** con un método por evento, llamado desde `SolicitudService` después de guardar:

| Evento | Mail para | Método de `SolicitudService` |
| --- | --- | --- |
| Solicitud nueva | Paseador | `crear()` |
| Solicitud aceptada | Dueño | `aceptar()` |
| Solicitud confirmada | Paseador | `confirmar()` |
| Solicitud rechazada o cancelada | La otra parte | `rechazar()`, `cancelar()` |
| Paseo finalizado: "Dejá tu calificación" | Dueño | `finalizar()` (de P4) |

- Incluí en cada mail la mascota, el servicio y la fecha y hora del turno (de P1).
- *Trampa importante:* al método `@Async` pasale datos simples (mail, nombre, fecha como texto), **no la entidad**. En el otro hilo la sesión de Hibernate ya está cerrada y acceder a `solicitud.getMascota()` tira `LazyInitializationException`.

### Día 5 (miércoles 2/12) — Plantillas y cierre

17. **Plantillas HTML** con Thymeleaf (`spring-boot-starter-thymeleaf`), en `resources/templates/email/`. Una plantilla por tipo de mail, con el nombre de PetFree y un botón.
18. *(Opcional, si sobra tiempo)* **Recordatorio del día anterior.** Un método con `@Scheduled(cron = "0 0 20 * * *")` y `@EnableScheduling` busca los paseos confirmados para mañana y avisa a ambos. Migración `V11` con una columna `recordatorio_enviado` para no mandarlo dos veces.
19. **Pull request final**, revisión y merge antes de terminar el día.

### Día 6 (jueves 3/12) — Arreglos y ensayo

20. Solo arreglos que salgan de la prueba del flujo completo con el equipo. Si van a mostrarlo en un servidor real, ahí se configura un SMTP de verdad (por ejemplo Brevo, con plan gratuito); las credenciales van solo en `.env` y **nunca se commitean**.
21. Practicá en voz alta estas preguntas con tu código abierto:
    - ¿Por qué el mail se manda en otro hilo?
    - ¿Qué pasa si el servidor de mail está caído cuando alguien se registra?
    - ¿Por qué el token vence y por qué se marca como usado?
    - ¿Por qué "reenviar" responde igual aunque el mail no exista?
    - ¿Dónde están las credenciales del SMTP?

### Si el email lo hacen dos personas

- **Persona 2A:** verificación de cuenta completa (pasos 1 a 14, días 1 a 3), y después ayuda a probar.
- **Persona 2B:** el día 1 hace Mailpit y `EmailService` (pasos 3 a 6) y los mergea ese mismo día para que 2A los use. Después, plantillas, notificaciones y recordatorio (pasos 15 a 19), incluido el opcional.

### Terminado cuando

- [ ] Un usuario nuevo no puede entrar hasta hacer clic en el link del mail.
- [ ] Un link vencido o ya usado muestra un error claro y se puede pedir otro.
- [ ] Cada cambio de estado de una solicitud genera un mail visible en Mailpit.
- [ ] Ninguna credencial de SMTP quedó en el repositorio.

## Persona 3 — Mejoras de frontend

"Mejorar el frontend" no tiene un final claro, así que esta tarea lo baja a una lista cerrada de entregables, cada uno con algo concreto para mostrar en la defensa. Hoy la portada (`app/page.tsx`) solo redirige al login, las confirmaciones usan el `confirm()` del navegador y no hay perfil del paseador.

**Fecha clave:** los componentes base y el perfil del paseador tienen que estar mergeados al final del **día 2**. P1 y P4 los usan.

**Archivos que no tocás hasta que se mergeen:** `solicitudes/nueva/page.tsx` (P1), `TarjetaSolicitud.tsx` y `solicitudes/page.tsx` (P4), `registro/page.tsx` y `login/page.tsx` (P2).

### Día 1 (jueves 26/11) — Preparación y diagnóstico

1. **Preparar el entorno.** `git checkout main`, `git pull`, `git checkout -b feature/frontend`. Levantá todo con `docker compose watch`.
2. **Entender cómo está armado.** Cómo está organizado `app/`: los grupos `(auth)` y `(privado)` y qué hace cada `layout.tsx`. Cómo `lib/api.ts` habla con el backend y cómo `useUsuarioActual` sabe quién está logueado.
3. **Recorrido y diagnóstico.** Probá todas las pantallas con los tres roles (dueño, paseador, admin), en escritorio y en modo celular de DevTools (375 px de ancho). Anotá cada problema en un issue de GitHub con captura. **Guardá un reporte de Lighthouse de cada pantalla:** es el "antes" para la defensa.
4. **Componentes base (inicio).** Hoy los estilos repetidos viven como texto en `lib/estilos.ts`. Empezá a pasarlos a componentes en `components/`: `Boton` y `Campo` (etiqueta + input + mensaje de error).
   - *Para entender:* qué son las props, por qué un componente evita repetir código y en qué se diferencia de una constante con clases.

**Cierre del día:** commit y push de la rama.

### Día 2 (viernes 27/11) — Componentes y perfil del paseador

5. **Terminar los componentes base:** `Tarjeta` y `Modal`. Definí la paleta como variables en el bloque `@theme` de `globals.css` (Tailwind v4).
6. **Perfil público del paseador:** ruta dinámica `(privado)/paseadores/[id]/page.tsx` que usa `GET /api/paseadores/{id}`. Enlazalo desde `FichaPaseador.tsx`. Dejá lugares marcados para "Disponibilidad" (P1) y "Reseñas" (P4).
   - *Para entender:* cómo Next.js arma la URL a partir de la carpeta `[id]` y cómo se lee ese parámetro.
7. **Pull request** de componentes y perfil. Revisión y merge antes de terminar el día.

### Día 3 (lunes 30/11) — Portada y avisos

8. **Portada pública** en `app/page.tsx`: qué es PetFree, cómo funciona en 3 pasos y botones a registro y login. Si hay sesión, sigue redirigiendo a `/paseadores`.
9. **Avisos (toasts)** para "Solicitud enviada", "Mascota guardada" o un error: un `ToastProvider` con React Context en el layout y un hook `useToast()`.
   - *Para entender:* por qué se usa Context en vez de pasar props por cinco componentes.

### Día 4 (martes 1/12) — Pantallas existentes

10. **Modal de confirmación** que reemplaza los `confirm()` en `mascotas/page.tsx`.
11. **Validación de formularios** en mascotas: mensaje debajo de cada campo, botón deshabilitado mientras se envía y los errores del backend mostrados en el campo que corresponde.
12. **Responsive:** arreglar lo anotado en el issue del día 1, empezando por la navegación en celular.

### Día 5 (miércoles 2/12) — Accesibilidad y pasada final

13. **Accesibilidad:** etiquetas en todos los campos, foco visible y contraste. Medilo de nuevo con Lighthouse y apuntá a 90 o más en Accesibilidad. Guardá el reporte "después".
14. **Modal de confirmación en `solicitudes/page.tsx`**, ahora que P4 ya mergeó.
15. **Pasada final** sobre las pantallas nuevas de los demás (disponibilidad, verificar mail, calificar) para que usen los mismos componentes y avisos.
16. *(Opcional, si sobra tiempo)* Filtro por estado en la lista de solicitudes.
17. **Pull request final**, revisión y merge antes de terminar el día.

### Día 6 (jueves 3/12) — Arreglos y ensayo

18. Solo arreglos visuales que salgan de la prueba del flujo completo. Armá una comparación de capturas y reportes de Lighthouse de antes y después para mostrar en la defensa.
19. Practicá en voz alta estas preguntas con tu código abierto:
    - ¿Qué es un componente y qué son las props?
    - ¿Para qué usaste Context?
    - ¿Cómo funciona la ruta `[id]`?
    - ¿Qué mediste con Lighthouse y qué cambiaste para mejorarlo?

### Terminado cuando

- [ ] Toda la aplicación se usa cómoda en un celular de 375 px.
- [ ] Lighthouse da 90 o más en Accesibilidad en las pantallas principales.
- [ ] No queda ningún `confirm()` ni `alert()` del navegador.
- [ ] Cada acción importante muestra un aviso de éxito o de error.
- [ ] Existen la portada pública y el perfil del paseador.

## Persona 4 — Ciclo del paseo y calificaciones

Hoy una solicitud llega como máximo a `CONFIRMADO_DUENO`: los estados `EN_CURSO` y `FINALIZADO` existen en el enum y en la base, pero ningún endpoint lleva a ellos. Esta tarea cierra el ciclo (el paseador inicia y finaliza el paseo) y después permite que el dueño califique al paseador de 1 a 5. Es la tarea que más se luce en la demo, porque completa el flujo de punta a punta.

**Fecha clave:** iniciar y finalizar tienen que estar mergeados al final del **día 2**. P2 los usa para el mail de "Dejá tu calificación".

### Día 1 (jueves 26/11) — Preparación e iniciar/finalizar en el backend

1. **Preparar el entorno.** `git checkout main`, `git pull`, `git checkout -b feature/calificaciones`. Levantá todo con `docker compose watch` y hacé una solicitud completa hasta "confirmada" con un dueño y un paseador.
2. **Entender la máquina de estados.** Leé el diagrama de estados en `PROYECTO.md` y los métodos `aceptar()` y `confirmar()` de `SolicitudService`. Los dos siguen el mismo patrón: buscar la solicitud, verificar quién la pide, verificar el estado actual, cambiarlo y guardar.
   - *Para entender:* por qué `V7__crear_solicitudes_servicio.sql` ya incluía `EN_CURSO` y `FINALIZADO` en el `CHECK`: para no tener que tocar esa restricción ahora.
3. **Migración `V12__agregar_inicio_fin_real.sql`:** columnas `iniciado_en` y `finalizado_en` (TIMESTAMP, opcionales) en `solicitudes_servicio`. Agregá los campos en `SolicitudServicio` y en `SolicitudResponse`.
4. **`iniciar(id, paseadorId)` y `finalizar(id, paseadorId)`** en `SolicitudService`, con el mismo patrón del paso 2:
   - Iniciar: solo el paseador asignado; `CONFIRMADO_DUENO` pasa a `EN_CURSO` y se guarda `iniciadoEn`.
   - Finalizar: solo el paseador asignado; `EN_CURSO` pasa a `FINALIZADO` y se guarda `finalizadoEn`.
   - Cualquier otro estado lanza `TransicionInvalidaException` (el backend ya la convierte en un 409).
5. **Endpoints** en `SolicitudController`: `POST /api/solicitudes/{id}/iniciar` y `POST /api/solicitudes/{id}/finalizar`, con `@PreAuthorize("hasRole('PASEADOR')")`.
6. **Probar con Bruno o Postman** los casos inválidos: finalizar sin haber iniciado, iniciar dos veces, iniciar con el usuario de otro paseador.

**Cierre del día:** commit y push de la rama.

### Día 2 (viernes 27/11) — Botones y primer merge

7. **Frontend:** botones "Iniciar paseo" y "Finalizar paseo" en `TarjetaSolicitud.tsx` (solo para el paseador) y sus acciones en `solicitudes/page.tsx`. Funciones nuevas en `lib/api.ts`.
8. **Extender `PasosSolicitud.tsx`** para que el progreso muestre "En curso" y "Finalizado".
9. **Documentar** en `backend/API.md` y abrir el **pull request de iniciar/finalizar**. Revisión y merge antes de terminar el día.

### Día 3 (lunes 30/11) — Calificaciones en el backend

10. **Migración `V13__crear_calificaciones.sql`.** Tabla `calificaciones` con `id`, `solicitud_id` (FK y **UNIQUE**), `dueno_id`, `paseador_id`, `puntaje` (SMALLINT con `CHECK` entre 1 y 5), `comentario` (VARCHAR(500), opcional) y `created_at`.
    - *Para entender:* el `UNIQUE` sobre `solicitud_id` garantiza desde la base que haya una sola calificación por servicio, aunque el código Java tenga un error.
11. **Paquete nuevo `calificacion`:** entidad `Calificacion`, `CalificacionRepository`, records `CrearCalificacionRequest` (`@Min(1)`, `@Max(5)`, `@Size(max = 500)`) y `CalificacionResponse`, `CalificacionService` y `CalificacionController`.
12. **Reglas en `CalificacionService.crear()`:** la solicitud existe, quien califica es su dueño, está `FINALIZADO` y todavía no tiene calificación.
13. **Endpoints:**
    - `POST /api/solicitudes/{id}/calificacion` (solo `DUENO`).
    - `GET /api/paseadores/{id}/calificaciones`: la lista de reseñas, el promedio y la cantidad.

### Día 4 (martes 1/12) — Promedio y regla de horario

14. **Promedio del paseador.** Calculalo con una consulta en el repository (`@Query("select avg(c.puntaje) from Calificacion c where c.paseador.id = :id")`) en vez de guardarlo en una columna. Agregá `promedioCalificacion` y `cantidadCalificaciones` a `PaseadorResponse`, y `calificada` a `SolicitudResponse`.
    - *Para entender (te lo van a preguntar):* calcularlo siempre está actualizado; guardarlo en una columna es más rápido de leer pero hay que mantenerlo sincronizado. `PROYECTO.md` proponía la columna en `paseador_perfiles`: justificá por qué elegiste lo que elegiste.
15. **Regla de horario** (P1 ya mergeó el calendario el día 3): `git pull origin main` y agregá en `iniciar()` que solo se puede iniciar desde 15 minutos antes de `fechaHoraInicio`.
16. **Probar con Bruno o Postman:** calificar una solicitud no finalizada, calificar dos veces, calificar con otro dueño, puntaje 0 o 6.

### Día 5 (miércoles 2/12) — Pantallas y cierre

17. **Frontend:**
    - Componente `Estrellas` (para mostrar un puntaje y para elegirlo), usando los componentes base de P3.
    - Botón "Calificar" en las solicitudes finalizadas y sin calificar, que abre un formulario con estrellas y comentario.
    - El promedio en `FichaPaseador.tsx` (por ejemplo "4,6 (12 reseñas)").
    - Las reseñas en el perfil del paseador que creó P3.
18. **Documentar** en `backend/API.md`, **pull request final**, revisión y merge antes de terminar el día.

### Día 6 (jueves 3/12) — Arreglos y ensayo

19. Solo arreglos que salgan de la prueba del flujo completo con el equipo. Nada nuevo.
20. Practicá en voz alta estas preguntas con tu código abierto:
    - ¿Qué transiciones de estado son válidas y dónde se controla?
    - ¿Qué pasa si alguien llama a `finalizar` sin haber iniciado?
    - ¿Cómo garantizás una sola calificación por servicio?
    - ¿Por qué calculás el promedio en vez de guardarlo?

### Terminado cuando

- [ ] Una solicitud recorre todo el flujo: pendiente, aceptada, confirmada, en curso, finalizada.
- [ ] El dueño califica una sola vez y solo después de finalizado (también si se llama a la API directo).
- [ ] El promedio aparece en el listado y en el perfil del paseador.

## Ensayo final y entrega (todos, día 6)

El día 6 no entra código nuevo: se prueba todo junto y se ensaya la defensa. Cada uno tiene que poder recorrer su funcionalidad en voz alta, desde el clic en la pantalla hasta la fila en la base.

### Lo que todos tienen que poder explicar

1. **El recorrido de un pedido:** qué función de `lib/api.ts` se llama, a qué endpoint va, qué hace el controller, qué reglas valida el service y qué consulta hace el repository.
2. **Su migración:** qué tabla o columna crea, por qué cada restricción (`NOT NULL`, `CHECK`, `UNIQUE`, FK) y por qué no se edita una migración vieja.
3. **Dónde vive cada regla:** en la base, en el service o en el frontend, y por qué la del frontend sola no alcanza (cualquiera puede llamar a la API directo).
4. **Una decisión de diseño que tomaron y la alternativa que descartaron.**

### Checklist del día 6

- [ ] `main` actualizado, `docker compose down -v` y levantar de cero: tiene que arrancar sin errores.
- [ ] Prueba del flujo completo con dos usuarios: registro y verificación de mail, carga de disponibilidad, solicitud con turno, aceptación, confirmación, inicio, fin y calificación. Revisar los mails en Mailpit.
- [ ] Cada uno presenta su parte al equipo en 5 minutos, con el código abierto, y los otros tres le hacen preguntas como si fueran el profesor.
- [ ] Matías le pide a Claude Code preguntas de examen sobre cada pull request y se las pasa a su autor.
- [ ] `backend/API.md` y `README.md` actualizados (las variables nuevas de `.env.example` y Mailpit).
- [ ] Datos de prueba cargados para la demo: un paseador con disponibilidad y reseñas, y un dueño con mascotas.
