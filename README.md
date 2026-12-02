# I Want Your Pet Free

Plataforma que conecta dueños de mascotas de Mendoza con paseadores y prestadores de servicios (paseo, peluquería, veterinaria). Proyecto académico — Prácticas Profesionalizantes 3, IES 9008 Manuel Belgrano.

Documentación completa: [`CLAUDE.md`](./CLAUDE.md) (reglas de negocio, convenciones, contrato de API) y [`docs/PROYECTO.md`](./PROYECTO.md) (plan de sprints, modelo de datos).

## Stack

Java 21 + Spring Boot · PostgreSQL 16 + Flyway · Next.js + TypeScript + Tailwind · todo orquestado con Docker Compose.

## Requisitos

Solo necesitás **Docker** (Compose v2.22+) y **Git** instalados. No hace falta Java, Node, Maven ni PostgreSQL en tu máquina — todo corre en contenedores.

```bash
docker compose version   # confirmar 2.22 o superior
```

## Puesta en marcha (primera vez)

```bash
git clone <url-del-repo>
cd petfree
cp .env.example .env
```

Editar `.env` con valores reales. Para generar el `JWT_SECRET` (mínimo 32 caracteres):

```bash
openssl rand -base64 48
```

Levantar todo:

```bash
docker compose watch
```

- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend / API: [http://localhost:8080/api](http://localhost:8080/api)
- Mails de desarrollo (Mailpit): [http://localhost:8025](http://localhost:8025) — ver sección *Email* abajo
- Base de datos: expuesta en `localhost:5433` (no el 5432 estándar — ver nota abajo) para conectarse con DBeaver, psql, etc.

> **Nota sobre el puerto de la base:** en `compose.override.yaml` el puerto del host quedó en `5433:5432` en vez del 5432 default, porque es común tener un Postgres local ya escuchando en 5432. Si a alguno del equipo le pasa lo mismo con el 8080 (backend) o el 3000 (frontend), la solución es la misma: cambiar el puerto **del lado del host** en `compose.override.yaml` (`"puerto-host:puerto-contenedor"`), nunca el del contenedor — la comunicación entre servicios de Docker (`backend` ↔ `db`) sigue funcionando puertas adentro de la red interna, sin importar qué haya publicado hacia afuera.

## Email

Al registrarse, cada usuario recibe un mail para verificar su cuenta (no puede iniciar sesión hasta hacer clic en el link), y cada cambio de estado de una solicitud le avisa por mail a la otra parte.

- **En desarrollo no sale ningún mail real.** Todos quedan atrapados en **Mailpit**, que levanta solo con `docker compose watch`. La bandeja se ve en [http://localhost:8025](http://localhost:8025): ahí está el link de verificación de cada usuario que se registra.
- Las variables están en `.env.example`, sección *Email* (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH`, `MAIL_SMTP_STARTTLS`, `MAIL_REMITENTE`, `FRONTEND_URL`). Si no están en tu `.env`, se usan los valores de desarrollo (Mailpit), así que un `.env` viejo sigue funcionando.
- **En un servidor real** se pone un SMTP de verdad (por ejemplo Brevo, que tiene plan gratuito): `MAIL_HOST`, `MAIL_PORT` (587), `MAIL_USERNAME` y `MAIL_PASSWORD` del proveedor, `MAIL_SMTP_AUTH=true` y `MAIL_SMTP_STARTTLS=true`, y `FRONTEND_URL` con la URL pública del frontend. Las credenciales van **solo** en `.env`, que nunca se commitea.
- Si el servidor de mail no responde, la aplicación sigue funcionando: el envío es asíncrono, espera como máximo 5 segundos y el error queda en `docker compose logs backend`.

## Preparar la demo

**Atajo:** con la base vacía, `bash scripts/cargar-datos-demo.sh` carga 5 paseadores con horarios, 5 dueños con mascotas, solicitudes en distintos estados y reseñas. La contraseña de todos es `petfree123`. Si preferís armarlo a mano:

1. Registrar un **paseador** y un **dueño** desde `/registro` y verificar los dos mails en Mailpit ([http://localhost:8025](http://localhost:8025)).
2. Con el paseador, cargar horarios en **Mi disponibilidad** (por ejemplo, lunes a sábado de 08:00 a 20:00).
3. Con el dueño, cargar una mascota y pedir un turno desde la ficha del paseador.
4. Aceptar (paseador) y confirmar (dueño).
5. **Iniciar el paseo:** se habilita 15 minutos antes del turno. Para no esperar en la demo, mover el turno a "ahora" (cambiar `<id>` por el de la solicitud):

   ```bash
   docker compose exec db psql -U petuser -d petfree -c \
     "UPDATE solicitudes_servicio SET fecha_hora_inicio = date_trunc('minute', now() AT TIME ZONE 'America/Argentina/Mendoza') WHERE id = <id>"
   ```

6. Finalizar (paseador) y calificar (dueño). El promedio aparece en el listado de paseadores y la reseña en su perfil.

Cada paso manda un mail a la otra parte: se ven todos en Mailpit.

## Comandos que vas a usar seguido

| Comando | Qué hace |
|---|---|
| `docker compose watch` | Arranca todo en modo desarrollo con recarga automática. Frontend recarga al toque (HMR); backend recompila y reinicia solo (20-40s) cuando tocás `src/`; si tocás `pom.xml` o `package.json` reconstruye la imagen entera (1-3 min). Este es el comando del día a día. |
| `docker compose up -d` | Levanta todo en segundo plano, sin watch. Útil si solo necesitás que esté corriendo, sin estar editando código. |
| `docker compose down` | Para todo. Los datos de la base **se conservan** (quedan en el volumen `pgdata`). |
| `docker compose down -v` | Para todo y **borra la base** (reset total). Usar cuando cambiás migraciones de Flyway a mano en desarrollo o necesitás arrancar de cero. |
| `docker compose logs -f backend` | Sigue los logs del backend en vivo (cambiá `backend` por `frontend` o `db`). |
| `docker compose exec backend sh` | Abre una terminal dentro del contenedor del backend. |
| `docker compose exec db psql -U petuser -d petfree` | Entra a la base por psql (usar los valores reales de `DB_USER`/`DB_NAME` de tu `.env`). |
| `docker compose build --no-cache backend` | Reconstruye la imagen del backend desde cero, ignorando la caché. Para cuando algo quedó raro y `watch` no lo resuelve. |

### Atajos del `Makefile`

Hacen lo mismo que la tabla de arriba, por si prefieren escribir menos:

```bash
make dev      # = docker compose watch
make up       # = docker compose up -d
make down     # = docker compose down
make logs     # = docker compose logs -f
make sh       # = docker compose exec backend sh
make db       # = docker compose exec db psql ...
make reset    # = docker compose down -v && docker compose up -d --build
```

## Producción (referencia, no es el día a día)

```bash
docker compose -f compose.yaml -f compose.prod.yaml up -d --build
# o: make prod
```

Usa builds multi-etapa, no expone el puerto de la base y corre con usuario sin privilegios. Ver sección 3 de [`CLAUDE.md`](./CLAUDE.md) para el detalle de cómo se combinan `compose.yaml` + `compose.prod.yaml`.

## Algo no funciona

- **Falla la conexión a la API desde el navegador**: revisar que `NEXT_PUBLIC_API_URL` (via `API_URL_PUBLICA` en `.env`) sea `http://localhost:8080`, nunca `http://backend:8080` — ese nombre solo resuelve *dentro* de la red de Docker, no desde tu navegador.
- **Puerto ya en uso al levantar**: ver la nota de puertos más arriba.
- **Cambié el esquema y Flyway se queja de checksum**: no se edita una migración ya aplicada — crear una `V<n+1>__descripcion.sql` nueva. Si es un cambio local sin importancia, `docker compose down -v` reinicia la base desde cero.
