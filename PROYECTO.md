# I Want Your Pet Free — Plan de Proyecto y Documentación Técnica

Documento de referencia para el equipo de desarrollo.
Cubre: plan de los dos primeros sprints, entorno Docker, modelo de datos, guía práctica de tecnologías y contrato de la API.

---

## Índice

1. [Cómo usar este documento](#1-cómo-usar-este-documento)
2. [Contexto y alcance](#2-contexto-y-alcance)
3. [Entorno Docker](#3-entorno-docker)
4. [Plan de sprints — 2 semanas](#4-plan-de-sprints--2-semanas)
5. [Modelo de datos](#5-modelo-de-datos)
6. [Guía de tecnologías](#6-guía-de-tecnologías)
7. [Documentación de API](#7-documentación-de-api)
8. [Convenciones de trabajo](#8-convenciones-de-trabajo)
9. [Checklist de arranque](#9-checklist-de-arranque)

---

## 1. Cómo usar este documento

- **Antes de escribir código**: leer las secciones 2, 3, 4 y 5 completas. Son las que definen qué se construye, con qué reglas y cómo se levanta el entorno.
- **Durante el desarrollo**: la sección 6 es material de consulta (no hace falta leerla de corrido), y la sección 7 es el contrato que backend y frontend deben respetar sin negociar por chat.
- **Regla importante**: si la API cambia, se actualiza primero la sección 7 de este documento y recién después el código. Evita que el frontend quede esperando un endpoint que cambió de nombre.

---

## 2. Contexto y alcance

### 2.1 Qué se construye

Plataforma que conecta dueños de mascotas de la provincia de Mendoza con paseadores y prestadores de servicios. Tres tipos de servicio: **Paseo**, **Peluquería** y **Veterinaria** (los dos últimos son traslado y acompañamiento, no el servicio veterinario en sí).

El diferencial del sistema es el **control sin GPS en tiempo real**: la supervisión del paseo se hace mediante actualizaciones de estado obligatorias cada 30 minutos.

### 2.2 Reglas de negocio innegociables

Estas reglas salen directamente del relevamiento y no se pueden cambiar sin consultar al Product Owner:

| # | Regla | Dónde se valida |
|---|---|---|
| RN1 | Un paseo no puede superar las **2 horas** de duración | Backend (obligatorio) + BD (`CHECK`) + Frontend (UX) |
| RN2 | El servicio requiere **doble confirmación**: primero acepta el paseador, después confirma el dueño | Backend |
| RN3 | Los paseadores se filtran por **departamento de Mendoza** | Backend |
| RN4 | Para Peluquería y Veterinaria, el dueño **debe indicar la dirección** del establecimiento | Backend + Frontend |
| RN5 | Un paseo genera actualizaciones cada 30 min (1 hora = 3 hitos: 0, 30, 60) | Sprint 3 — no entra ahora |
| RN6 | Una solicitud solo puede involucrar mascotas del dueño autenticado | Backend |

> **Importante**: las validaciones de reglas de negocio se hacen **siempre en el backend**. El frontend valida también, pero solo para dar mejor experiencia al usuario. Nunca confiar en la validación del cliente.

### 2.3 Stack definido

| Capa | Tecnología | Versión sugerida |
|---|---|---|
| Orquestación | Docker + Docker Compose | Compose v2.22 o superior |
| Backend | Java + Spring Boot | Java 21 LTS, Spring Boot 3.x |
| ORM | Spring Data JPA + Hibernate | incluido en Spring Boot |
| Base de datos | PostgreSQL | 16 |
| Migraciones | Flyway | incluido vía dependencia |
| Frontend | Next.js (App Router) + TypeScript | Next 14/15 |
| Estilos | Tailwind CSS | 3.x |
| Autenticación | JWT (JSON Web Token) | — |
| Control de versiones | Git + GitHub | — |
| Gestión de backlog | Huly | — |

**Nota sobre PostgreSQL vs MySQL**: se elige PostgreSQL por mejor manejo de tipos, restricciones (`CHECK`) y soporte de `JSONB` si más adelante hace falta guardar datos semiestructurados. El código con JPA es prácticamente idéntico en ambos, así que la decisión no ata al equipo.

**Requisito mínimo de Compose**: la funcionalidad `develop.watch` (recarga automática) requiere Docker Compose **v2.22 o superior**. Verificar con `docker compose version` antes de arrancar.

### 2.4 Equipo y roles

Tres integrantes. Los roles no son exclusivos (todos pueden tocar todo), pero cada uno es **responsable** de que su área esté terminada.

| Integrante | Rol principal | Responsable de |
|---|---|---|
| Matías Biott | Backend core | Entidades, seguridad/JWT, lógica de solicitudes y estados |
| Mauro Romero | Frontend | Next.js, pantallas, consumo de API, estilos |
| Maximiliano Aveiro | Infraestructura + BD | Docker, modelado, migraciones Flyway, integración |

---

## 3. Entorno Docker

### 3.1 Decisión de arquitectura: ¿uno o dos archivos?

La pregunta natural es si conviene un único `compose.yaml` que haga las dos cosas o dos archivos separados. **Ninguna de las dos.** La respuesta correcta es el patrón estándar de Docker Compose: **un archivo base + un override de desarrollo + un override de producción**.

| Enfoque | Problema |
|---|---|
| Un solo archivo con todo | Termina lleno de condicionales imposibles (`profiles`, variables que activan volúmenes). Compose no tiene `if`, así que la complejidad se va a scripts externos. |
| Dos archivos completos y separados | Duplicación. La definición de `db`, las redes y los volúmenes quedan repetidas. Se corrige un bug en uno y se olvida el otro. Es el error más común. |
| **Base + overrides** | Sin duplicación, dev es el comportamiento por defecto, prod es explícito. Es el patrón que Docker documenta oficialmente. |

**Cómo funciona:**

```
compose.yaml            → lo común: servicios, red, volúmenes, dependencias
compose.override.yaml   → desarrollo. Compose lo carga SOLO por existir, sin flags
compose.prod.yaml       → producción. Requiere indicarlo explícitamente
```

```bash
# Desarrollo — Compose fusiona compose.yaml + compose.override.yaml automáticamente
docker compose up

# Desarrollo con recarga automática
docker compose watch

# Producción — hay que pedirlo de forma explícita
docker compose -f compose.yaml -f compose.prod.yaml up -d --build
```

La ventaja práctica: el comando corto y fácil de tipear es el de desarrollo, que es el que van a usar el 95% del tiempo. Levantar producción por accidente es imposible, porque requiere escribir los dos archivos a mano.

### 3.2 Servicios definidos

| Servicio | Imagen / Build | Puerto host (dev) | Puerto host (prod) |
|---|---|---|---|
| `db` | `postgres:16-alpine` | 5432 | no expuesto |
| `backend` | build desde `./backend` | 8080 | 8080 |
| `frontend` | build desde `./frontend` | 3000 | 3000 |

Los tres servicios comparten una red interna creada por Compose. Dentro de esa red **se llaman por el nombre del servicio**: el backend conecta a la base en `jdbc:postgresql://db:5432/petfree`, no en `localhost`.

### 3.3 La trampa más común: `localhost` dentro y fuera del contenedor

Esto confunde a todos la primera vez y conviene tenerlo claro desde el principio.

```
┌─────────────────────── Tu computadora ───────────────────────┐
│                                                               │
│   Navegador ──── http://localhost:8080 ────┐                 │
│                                             │                 │
│  ┌──────────────── Red de Docker ──────────┼──────────────┐  │
│  │                                          ▼              │  │
│  │   frontend ──── http://backend:8080 ──▶ backend        │  │
│  │                                            │            │  │
│  │                                            ▼            │  │
│  │                                jdbc://db:5432 ──▶ db    │  │
│  └─────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────┘
```

| Quién llama | A quién | URL correcta |
|---|---|---|
| Backend | Base de datos | `db:5432` (nombre del servicio) |
| Navegador del usuario | Backend | `localhost:8080` (puerto publicado) |
| Contenedor frontend (server-side) | Backend | `backend:8080` |

Como en este proyecto **todas las llamadas a la API se hacen desde el navegador** (son Client Components con token en `localStorage`), la variable `NEXT_PUBLIC_API_URL` debe valer `http://localhost:8080`, **no** `http://backend:8080`. Poner el nombre del servicio ahí produce el error clásico de "no se puede conectar" sin ninguna pista útil en los logs.

### 3.4 Archivo `compose.yaml` (base)

```yaml
name: petfree

services:
  db:
    image: postgres:16-alpine
    container_name: petfree-db
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER} -d ${DB_NAME}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s
    restart: unless-stopped
    networks: [petfree-net]

  backend:
    container_name: petfree-backend
    depends_on:
      db:
        condition: service_healthy
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/${DB_NAME}
      SPRING_DATASOURCE_USERNAME: ${DB_USER}
      SPRING_DATASOURCE_PASSWORD: ${DB_PASSWORD}
      APP_JWT_SECRET: ${JWT_SECRET}
      APP_CORS_ORIGENES: ${CORS_ORIGENES}
    restart: unless-stopped
    networks: [petfree-net]

  frontend:
    container_name: petfree-frontend
    depends_on:
      - backend
    restart: unless-stopped
    networks: [petfree-net]

volumes:
  pgdata:
  maven-cache:

networks:
  petfree-net:
    driver: bridge
```

El `healthcheck` de la base junto con `condition: service_healthy` resuelve un problema real: sin eso, el backend arranca antes de que PostgreSQL termine de inicializar, Flyway falla y el contenedor muere. Con esta configuración, Compose espera a que la base responda antes de levantar el backend.

### 3.5 Archivo `compose.override.yaml` (desarrollo)

```yaml
services:
  db:
    ports:
      - "5432:5432"        # expuesto para conectarse con DBeaver o psql desde la computadora

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    ports:
      - "8080:8080"
    environment:
      SPRING_PROFILES_ACTIVE: dev
    volumes:
      - maven-cache:/root/.m2
    develop:
      watch:
        - action: sync+restart
          path: ./backend/src
          target: /app/src
        - action: rebuild
          path: ./backend/pom.xml

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: ${API_URL_PUBLICA}
      WATCHPACK_POLLING: "true"
    develop:
      watch:
        - action: sync
          path: ./frontend/src
          target: /app/src
        - action: sync
          path: ./frontend/public
          target: /app/public
        - action: rebuild
          path: ./frontend/package.json
```

### 3.6 Archivo `compose.prod.yaml` (producción)

```yaml
services:
  db:
    # Sin sección ports: la base NO se expone al exterior.
    # Solo el backend la alcanza por la red interna.
    restart: always

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8080:8080"
    environment:
      SPRING_PROFILES_ACTIVE: prod
      JAVA_OPTS: "-Xms256m -Xmx512m"
    restart: always

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        NEXT_PUBLIC_API_URL: ${API_URL_PUBLICA}
    ports:
      - "3000:3000"
    restart: always
```

> **Detalle crítico de Next.js**: las variables `NEXT_PUBLIC_*` se incrustan en el código JavaScript **durante la compilación**, no se leen en tiempo de ejecución. Por eso en producción `NEXT_PUBLIC_API_URL` va como `args` del build, no como `environment`. Si se pone en `environment`, el frontend compilado va a seguir apuntando a lo que hubiera en el momento del build. Es un error difícil de diagnosticar porque no produce ningún mensaje.

### 3.7 Recarga automática (watch)

`docker compose watch` observa el sistema de archivos y reacciona según la acción configurada:

| Acción | Qué hace | Cuándo usarla |
|---|---|---|
| `sync` | Copia los archivos modificados al contenedor sin reiniciarlo | Frontend: Next.js detecta el cambio y aplica HMR |
| `sync+restart` | Copia los archivos y reinicia el contenedor | Backend: Spring Boot necesita recompilar |
| `rebuild` | Reconstruye la imagen completa | Cambios en `pom.xml` o `package.json` (dependencias nuevas) |

**Tiempos reales esperables:**

| Cambio | Tiempo de recarga |
|---|---|
| Archivo `.tsx` del frontend | menos de 1 segundo (HMR, sin perder el estado de la pantalla) |
| Archivo `.java` del backend | 20 a 40 segundos (recompilación de Maven + arranque de Spring) |
| Nueva dependencia en `pom.xml` | 1 a 3 minutos (reconstrucción de imagen) |
| Nueva dependencia en `package.json` | 30 a 60 segundos |

Los 20 a 40 segundos del backend son el costo real de trabajar dentro de Docker. Vale la pena ser honesto con esto en lugar de prometer recarga instantánea.

**Alternativa más rápida para el backend (opcional):** quien tenga JDK 21 instalado en su computadora puede levantar solo `db` con Docker y correr el backend directamente en su IDE con `spring-boot-devtools`. El reinicio baja a 2–5 segundos. Los otros dos servicios siguen en Docker:

```bash
docker compose up db frontend    # base y frontend en contenedores
# y el backend desde IntelliJ, apuntando a localhost:5432
```

Esto es válido y práctico, pero **el entorno oficial del proyecto es el dockerizado**. Lo que debe funcionar sí o sí en cualquier computadora es `docker compose watch`.

### 3.8 Dockerfiles

#### `backend/Dockerfile.dev`

```dockerfile
FROM eclipse-temurin:21-jdk

WORKDIR /app

# Copiar primero lo que cambia poco aprovecha la caché de capas de Docker:
# si solo cambia el código fuente, no se vuelven a descargar las dependencias.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src/ src/

EXPOSE 8080

CMD ["./mvnw", "spring-boot:run"]
```

#### `backend/Dockerfile` (producción, multi-etapa)

```dockerfile
# ---------- Etapa 1: compilación ----------
FROM eclipse-temurin:21-jdk AS build

WORKDIR /build

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src/ src/
RUN ./mvnw clean package -DskipTests -B

# ---------- Etapa 2: ejecución ----------
FROM eclipse-temurin:21-jre-alpine AS runtime

WORKDIR /app

# Usuario sin privilegios: buena práctica de seguridad
RUN addgroup -S petfree && adduser -S petfree -G petfree

COPY --from=build /build/target/*.jar app.jar
RUN chown petfree:petfree app.jar

USER petfree

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
```

La construcción multi-etapa importa: la imagen final lleva solo el JRE y el `.jar` (unos 200 MB), no el JDK completo ni el repositorio de Maven (que sumarían más de 800 MB).

#### `frontend/Dockerfile.dev`

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
```

#### `frontend/Dockerfile` (producción, multi-etapa)

```dockerfile
# ---------- Etapa 1: dependencias ----------
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# ---------- Etapa 2: compilación ----------
FROM node:20-alpine AS build
WORKDIR /app

# Las variables NEXT_PUBLIC_ se incrustan en el bundle durante el build
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- Etapa 3: ejecución ----------
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

COPY --from=build /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
```

Este Dockerfile requiere activar la salida standalone en `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
};

module.exports = nextConfig;
```

#### Archivos `.dockerignore`

Sin esto, Docker copia `node_modules`, `target` y `.git` al contexto de build, lo que vuelve todo lentísimo.

`backend/.dockerignore`:
```
target/
.git/
.idea/
*.iml
.env
README.md
```

`frontend/.dockerignore`:
```
node_modules/
.next/
.git/
.env*.local
README.md
```

### 3.9 Variables de entorno

**Un solo archivo `.env` en la raíz del proyecto.** Compose lo lee automáticamente y sustituye las variables `${...}` en los archivos de compose.

`.env.example` (este **sí** se sube al repositorio):

```bash
# ---------- Base de datos ----------
DB_NAME=petfree
DB_USER=petuser
DB_PASSWORD=cambiar-esta-clave

# ---------- Backend ----------
# Mínimo 32 caracteres. Generar una propia, no usar esta.
JWT_SECRET=clave-secreta-de-al-menos-32-caracteres-cambiar
CORS_ORIGENES=http://localhost:3000

# ---------- Frontend ----------
# URL a la que el NAVEGADOR llega al backend. No usar el nombre del servicio Docker.
API_URL_PUBLICA=http://localhost:8080
```

`.gitignore` de la raíz:

```
.env
.env.local
.env.production
```

**Regla del equipo**: el archivo `.env` real **nunca** se sube al repositorio. Cuando alguien agrega una variable nueva, la agrega también a `.env.example` (con un valor ficticio) y avisa por el canal del equipo para que los demás actualicen su copia local.

Para generar una clave JWT decente:

```bash
openssl rand -base64 48
```

### 3.10 Comandos de uso diario

```bash
# --- Desarrollo ---
docker compose up                      # levantar todo
docker compose watch                   # levantar con recarga automática (el habitual)
docker compose up -d                   # levantar en segundo plano
docker compose down                    # detener y eliminar contenedores
docker compose down -v                 # además, borrar el volumen de la base (reset total)

# --- Inspección ---
docker compose ps                      # estado de los servicios
docker compose logs -f backend         # seguir los logs del backend
docker compose logs -f                 # logs de todo junto
docker compose exec backend sh         # abrir una terminal dentro del backend
docker compose exec db psql -U petuser -d petfree   # consola de PostgreSQL

# --- Reconstrucción ---
docker compose build --no-cache backend    # reconstruir ignorando la caché
docker compose up --build                  # levantar reconstruyendo lo que cambió

# --- Producción ---
docker compose -f compose.yaml -f compose.prod.yaml up -d --build
docker compose -f compose.yaml -f compose.prod.yaml down
docker compose -f compose.yaml -f compose.prod.yaml logs -f
```

### 3.11 Makefile (atajos opcionales)

Evita tener que recordar la cadena larga de producción:

```makefile
.PHONY: dev up down logs sh db reset prod prod-down

dev:
	docker compose watch

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f

sh:
	docker compose exec backend sh

db:
	docker compose exec db psql -U $${DB_USER:-petuser} -d $${DB_NAME:-petfree}

reset:
	docker compose down -v && docker compose up -d --build

prod:
	docker compose -f compose.yaml -f compose.prod.yaml up -d --build

prod-down:
	docker compose -f compose.yaml -f compose.prod.yaml down
```

En Windows sin `make`, los mismos atajos se pueden poner en un `scripts.ps1` o simplemente usar los comandos completos.

### 3.12 Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| El backend arranca y muere de inmediato | La base todavía no estaba lista | Verificar que `depends_on` tenga `condition: service_healthy` |
| `Connection refused` al llamar la API desde el navegador | `NEXT_PUBLIC_API_URL` apunta a `http://backend:8080` | Cambiar a `http://localhost:8080` |
| Error de CORS | `CORS_ORIGENES` no incluye `http://localhost:3000` | Corregir el `.env` y reiniciar el backend |
| Los cambios del frontend no se reflejan | Se está usando `docker compose up` en vez de `watch` | Usar `docker compose watch` |
| El frontend no detecta cambios en Windows/WSL | Notificaciones del sistema de archivos que no cruzan el límite | Verificar que `WATCHPACK_POLLING=true` esté presente |
| `port is already allocated` | Hay un PostgreSQL o un servidor local ocupando el puerto | Detener el servicio local, o cambiar el mapeo a `5433:5432` |
| Flyway falla con "checksum mismatch" | Se editó una migración ya aplicada | `docker compose down -v` y volver a levantar. Nunca editar migraciones aplicadas. |
| El build tarda muchísimo siempre | Falta `.dockerignore` | Crear los `.dockerignore` de la sección 3.8 |
| Cambios en el `.env` que no tienen efecto | Compose lee el `.env` al levantar | `docker compose down && docker compose up` |

### 3.13 Pasar el proyecto de una computadora a otra

Este era uno de los motivos para dockerizar, así que conviene que quede explícito. El procedimiento completo para un integrante nuevo o una máquina nueva:

```bash
git clone <url-del-repositorio>
cd petfree
cp .env.example .env
# editar .env con las claves reales (pedirlas al equipo)
docker compose watch
```

Eso es todo. No hace falta instalar Java, ni Node, ni PostgreSQL, ni Maven. Solo Docker Desktop y Git.

Tiempo estimado la primera vez: 5 a 10 minutos (descarga de imágenes y dependencias). Las veces siguientes, menos de un minuto.

---

## 4. Plan de sprints — 2 semanas

### 4.1 Resumen

| Sprint | Semana | Requerimientos | Objetivo de sprint | Estado |
|---|---|---|---|---|
| Sprint 1 | Semana 1 | RF1, RF2, RF9 + entorno | Entorno dockerizado funcionando y búsqueda de paseadores por departamento | ✅ Completado (backend y frontend) |
| Sprint 2 | Semana 2 | RF3, RF4 | Solicitud de servicio y flujo de validación mutua completo | ✅ Completado (backend y frontend) |
| Sprint 3 | Semana 3 | RF5, RF7 | Actualizaciones de estado cada 30 minutos y alertas por demora | 🔜 Planificado, no iniciado — ver sección 4.8 |

Al final de las 2 semanas originales debía existir una **demo funcional completa**, levantable con un solo comando: registro → login → búsqueda → solicitud → aceptación del paseador → confirmación del dueño → orden de servicio generada. **Ese objetivo ya se cumplió** (Sprints 1 y 2 completos, backend y frontend). El detalle real de lo implementado en Sprint 2 — que difiere en algunos campos de los ejemplos de la sección 7.8 escritos antes de programarlo — está documentado en `backend/API.md`, Módulo 7.

Sprint 3 extiende la demo con el flujo de actualizaciones durante el servicio, el diferencial "sin GPS" del proyecto.

### 4.2 Sprint 0 — Día 1 (bloqueante)

Antes de que nadie escriba código de negocio, el entorno tiene que estar arriba. Esto lo hace **Maximiliano** y es bloqueante para los otros dos.

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| D0.1 | Crear repositorio con estructura `backend/`, `frontend/`, `docs/` | 1 h | Los 3 integrantes clonan sin problemas |
| D0.2 | Generar proyecto Spring Boot base y proyecto Next.js base | 2 h | Ambos compilan |
| D0.3 | Escribir `compose.yaml`, `compose.override.yaml`, `compose.prod.yaml` | 3 h | `docker compose up` levanta los 3 servicios |
| D0.4 | Escribir los 4 Dockerfiles y los `.dockerignore` | 3 h | Imágenes construidas sin errores |
| D0.5 | Crear `.env.example` y configurar `.gitignore` | 1 h | No hay secretos en el repositorio |
| D0.6 | Verificar `docker compose watch` en las 3 computadoras | 2 h | Cada integrante ve su cambio reflejado |
| D0.7 | Escribir el README con el procedimiento de arranque | 1 h | Un integrante levanta todo siguiendo solo el README |

**Total Sprint 0: ~13 h (1 día y medio de una persona)**

> Mientras Maximiliano arma esto, Matías y Mauro pueden avanzar con el modelado de entidades y el diseño de pantallas en papel o Figma, sin depender del entorno.

### 4.3 Sprint 1 — Base del sistema (Semana 1)

**Objetivo**: autenticación y pantallas de consulta.

#### Backend (Matías)

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| B1.1 | Dependencias del `pom.xml` (Web, JPA, Security, Validation, PostgreSQL, Flyway, Lombok) | 1 h | El contenedor levanta sin errores |
| B1.2 | `application.yml` con perfiles `dev` y `prod` leyendo variables de entorno | 2 h | Conecta a la base del contenedor `db` |
| B1.3 | Entidades JPA: `Departamento`, `Usuario`, `PaseadorPerfil`, `Mascota`, `TipoServicio` | 4 h | Hibernate valida el esquema sin errores |
| B1.4 | Repositorios Spring Data | 1 h | Consultas básicas funcionando |
| B1.5 | Registro de usuario con BCrypt y asignación de rol | 3 h | `POST /api/auth/register` crea usuario con contraseña hasheada |
| B1.6 | Login con emisión de JWT | 3 h | `POST /api/auth/login` devuelve token válido |
| B1.7 | Filtro JWT + Spring Security con roles | 4 h | Endpoints protegidos devuelven 401 sin token |
| B1.8 | Configuración de CORS leyendo `APP_CORS_ORIGENES` | 1 h | El frontend consume la API sin errores de CORS |
| B1.9 | `GET /api/departamentos` y `GET /api/tipos-servicio` | 2 h | Devuelven los datos de las migraciones |
| B1.10 | `GET /api/paseadores?departamentoId=` con filtro (RF1) | 4 h | Solo devuelve paseadores activos del departamento |
| B1.11 | CRUD de mascotas del usuario autenticado | 3 h | Un dueño solo ve y edita sus propias mascotas |
| B1.12 | Manejador global de excepciones con formato unificado | 2 h | Todos los errores devuelven el mismo JSON |

**Total backend Sprint 1: ~30 h**

#### Frontend (Mauro)

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| F1.1 | Configurar `next.config.js` con `output: "standalone"` | 1 h | El build de producción genera `server.js` |
| F1.2 | Estructura de carpetas y layout base | 3 h | Layout visible y responsive |
| F1.3 | Cliente HTTP centralizado (`lib/api.ts`) con token y errores | 3 h | Todas las llamadas pasan por esta función |
| F1.4 | Pantalla de registro (rol y departamento) | 4 h | Crea usuario contra la API real |
| F1.5 | Pantalla de login + guardado de sesión | 3 h | Guarda token y redirige |
| F1.6 | Protección de rutas privadas | 2 h | Usuario sin token es redirigido a `/login` |
| F1.7 | Pantalla principal: selector de departamento + tipos de servicio (RF1, RF2) | 5 h | Al cambiar departamento se recarga la lista |
| F1.8 | Listado de fichas de paseadores | 4 h | Mensaje informativo si no hay resultados |
| F1.9 | ABM de mascotas del dueño | 4 h | Crea, lista y elimina mascotas |
| F1.10 | Ajustes responsive (RF9) | 3 h | Sin scroll horizontal en 375 px |

**Total frontend Sprint 1: ~32 h**

#### Infraestructura y datos (Maximiliano)

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| D1.1 | Migración `V1__esquema_inicial.sql` | 4 h | Flyway crea el esquema al levantar el contenedor |
| D1.2 | Migración `V2__datos_iniciales.sql` (18 departamentos, 3 servicios) | 2 h | Datos cargados automáticamente |
| D1.3 | Migración `V3__datos_prueba.sql` (solo perfil `dev`) | 3 h | 5 dueños y 8 paseadores en distintos departamentos |
| D1.4 | Healthcheck de la base y orden de arranque verificado | 2 h | El backend nunca arranca antes que la base |
| D1.5 | Colección de Postman/Thunder Client | 3 h | Cualquiera prueba la API sin el frontend |
| D1.6 | Verificar el build de producción completo | 3 h | `compose.prod.yaml` levanta las 3 imágenes |
| D1.7 | Pruebas de flujo registro → login → búsqueda | 3 h | Flujo validado en navegador |

**Total infraestructura Sprint 1: ~20 h**

#### Definición de terminado — Sprint 1

- [ ] `docker compose watch` levanta los tres servicios en cualquier computadora del equipo.
- [ ] Un usuario puede registrarse como Dueño o Paseador.
- [ ] Un usuario puede iniciar sesión y recibir un token.
- [ ] Los endpoints privados rechazan peticiones sin token.
- [ ] La pantalla principal muestra el selector de departamentos de Mendoza.
- [ ] Al seleccionar un departamento, se listan únicamente los paseadores de esa zona.
- [ ] Si no hay paseadores en el departamento, aparece un mensaje informativo.
- [ ] Un dueño puede cargar sus mascotas.
- [ ] La interfaz se ve correctamente en celular y en escritorio.
- [ ] El build de producción se genera sin errores.

### 4.4 Sprint 2 — Reserva y validación mutua (Semana 2)

**Objetivo**: el corazón del sistema.

#### Backend (Matías)

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| B2.1 | Entidad `SolicitudServicio` con enum de estados | 3 h | Persiste correctamente |
| B2.2 | `POST /api/solicitudes` con validación de tope de 2 h (RN1) | 5 h | Rechaza con 400 si `duracionHoras > 2` |
| B2.3 | Validación condicional de dirección (RN4) | 3 h | Rechaza con 400 si falta en Peluquería/Veterinaria |
| B2.4 | Validación de propiedad de la mascota (RN6) | 2 h | Devuelve 403 con mascota ajena |
| B2.5 | Máquina de estados con transiciones válidas | 5 h | Transición inválida devuelve 409 |
| B2.6 | `POST /api/solicitudes/{id}/aceptar` (RN2) | 4 h | Pasa a `ACEPTADO_PASEADOR` |
| B2.7 | `POST /api/solicitudes/{id}/rechazar` | 2 h | Pasa a `CANCELADO` con motivo |
| B2.8 | `POST /api/solicitudes/{id}/confirmar` (RN2) | 4 h | Pasa a `CONFIRMADO_DUENO` |
| B2.9 | `POST /api/solicitudes/{id}/cancelar` | 3 h | Funciona para ambas partes |
| B2.10 | `GET /api/solicitudes/mias` y `/recibidas` con filtro por estado | 4 h | Cada rol ve solo lo suyo |
| B2.11 | Tests unitarios de estados y del tope de 2 horas | 5 h | Al menos 8 casos pasando |

**Total backend Sprint 2: ~40 h**

#### Frontend (Mauro)

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| F2.1 | Pantalla de solicitud con selector de mascota | 4 h | Solo muestra mascotas del usuario |
| F2.2 | Control de duración con bloqueo en 2 h (RF3) | 4 h | Imposible seleccionar más desde la interfaz |
| F2.3 | Campo condicional de dirección de destino | 3 h | Aparece según `requiereDireccion` |
| F2.4 | Resumen de la solicitud antes de enviar | 3 h | Muestra todos los datos |
| F2.5 | Panel del dueño con listado de solicitudes | 5 h | Estados visualmente diferenciados |
| F2.6 | Panel del paseador con Aceptar / Rechazar | 5 h | Actualiza la lista tras la acción |
| F2.7 | Pantalla de confirmación del dueño | 4 h | Botón visible solo en `ACEPTADO_PASEADOR` |
| F2.8 | Indicador visual del flujo de estados | 4 h | Refleja el estado real |
| F2.9 | Manejo de errores de negocio en pantalla | 3 h | Muestra el mensaje del backend |
| F2.10 | Responsive de las nuevas pantallas | 3 h | Sin scroll horizontal en 375 px |

**Total frontend Sprint 2: ~38 h**

#### Infraestructura y pruebas (Maximiliano)

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| D2.1 | Migración `V4__solicitudes.sql` con restricciones e índices | 3 h | `CHECK` de duración funcionando |
| D2.2 | Actualizar colección de Postman | 3 h | Todos los endpoints documentados |
| D2.3 | Prueba de integración con dos usuarios simultáneos | 5 h | Validado en dos navegadores |
| D2.4 | Casos borde: cancelaciones, dobles aceptaciones, mascota ajena | 4 h | Ningún caso rompe el sistema |
| D2.5 | Verificar reset completo (`down -v` + `up`) | 2 h | El entorno se reconstruye desde cero sin intervención |
| D2.6 | Guion de demo para la entrega | 3 h | Guion escrito paso a paso |
| D2.7 | Actualizar la documentación de API | 3 h | Sección 7 refleja el código real |

**Total infraestructura Sprint 2: ~23 h**

#### Definición de terminado — Sprint 2

- [ ] Un dueño puede crear una solicitud eligiendo mascota, paseador, servicio y duración.
- [ ] El sistema impide paseos de más de 2 horas (validado en backend y en base de datos).
- [ ] Peluquería y Veterinaria exigen dirección de destino.
- [ ] La solicitud nace en `PENDIENTE_PASEADOR`.
- [ ] El paseador puede aceptarla o rechazarla.
- [ ] Al aceptar, pasa a `ACEPTADO_PASEADOR`.
- [ ] El dueño puede confirmar y pasa a `CONFIRMADO_DUENO`.
- [ ] Cualquiera puede cancelar antes de la confirmación final.
- [ ] Un usuario no puede operar sobre solicitudes ajenas.
- [ ] `docker compose down -v && docker compose up` reconstruye todo desde cero.

### 4.5 Cronograma día por día

**Semana 1**

| Día | Backend | Frontend | Infraestructura |
|---|---|---|---|
| Lunes | (bloqueado) Modelado en papel | (bloqueado) Diseño de pantallas | D0.1 a D0.5 |
| Martes | B1.1, B1.2, B1.3 | F1.1, F1.2 | D0.6, D0.7, D1.1 |
| Miércoles | B1.3, B1.4, B1.5 | F1.3, F1.4 | D1.2, D1.3 |
| Jueves | B1.6, B1.7, B1.8 | F1.5, F1.6 | D1.4, D1.5 |
| Viernes | B1.9, B1.10 | F1.7, F1.8 | D1.6 |
| Sábado | B1.11, B1.12 | F1.9, F1.10 | D1.7 |

**Semana 2**

| Día | Backend | Frontend | Infraestructura |
|---|---|---|---|
| Lunes | B2.1, B2.2 | F2.1, F2.2 | D2.1 |
| Martes | B2.3, B2.4, B2.5 | F2.3, F2.4 | D2.2 |
| Miércoles | B2.6, B2.7, B2.8 | F2.5, F2.6 | D2.3 |
| Jueves | B2.9, B2.10 | F2.7, F2.8 | D2.4, D2.5 |
| Viernes | B2.11 | F2.9, F2.10 | D2.6, D2.7 |
| Fin de semana | Ensayo de demo y corrección de detalles | | |

**Dos puntos críticos:**

1. El **Sprint 0 es bloqueante**. Si el entorno no está el martes a la mañana, todo el cronograma se corre. Conviene que Maximiliano lo empiece antes del lunes si es posible.
2. La **integración frontend-backend debe empezar el miércoles de la semana 1**. Si el frontend recién consume la API real el viernes, los problemas de integración aparecen sin margen para resolverlos.

### 4.6 Qué NO entra en estas 2 semanas

| Requerimiento | Motivo |
|---|---|
| RF5 / RF7 — Alertas cada 30 minutos | Es el módulo técnicamente más complejo. Apurarlo produce una implementación frágil. |
| RF6 — Selector de dirección en mapa | Se resuelve con campo de texto. El mapa queda para el sprint 4. |
| RF8 — Calificaciones y feedback | Depende de que existan servicios finalizados. |
| RF10 — Asistente virtual | Prioridad baja según el propio backlog. |
| RF11 — Banners publicitarios | Prioridad baja. |
| App móvil nativa | El alcance es web responsive. |
| Despliegue en servidor real | El `compose.prod.yaml` queda listo, pero desplegarlo en un VPS es tarea aparte. |

### 4.7 Si sobra tiempo

Ordenado por relación entre valor aportado y esfuerzo:

1. **Swagger / OpenAPI** (2–3 h) — `springdoc-openapi` genera documentación interactiva casi sin esfuerzo. Muy buen retorno para la presentación.
2. **Panel de administrador básico** (4–6 h) — listar usuarios, activar/desactivar paseadores. Cubre el actor Administrador, hoy sin ninguna pantalla.
3. **Adelantar el esqueleto del módulo de alertas** (6–8 h) — entidad `RegistroActualizacion` y el `@Scheduled` vacío. Deja el sprint 3 encaminado.
4. **Estados `EN_CURSO` y `FINALIZADO` manuales** (3–4 h) — cierra el ciclo de vida completo sin automatización.
5. **Desplegar en un VPS** (4–6 h) — subir el `compose.prod.yaml` a un servidor real. Suma mucho en la defensa y aprovecha directamente el trabajo de dockerización.
6. **Historial de solicitudes con filtros** (4 h) — por estado, fecha y tipo de servicio.
7. **Perfil público del paseador** (4 h) — pantalla de detalle.
8. **GitHub Actions para build automático** (4–5 h) — que cada push construya las imágenes y corra los tests. Con Docker ya armado, es bastante directo.

> Recomendación: priorizar 1 y 2. Y si el tiempo alcanza, el punto 5 — tener la aplicación corriendo en una URL real durante la defensa cambia bastante la percepción del trabajo.

### 4.8 Sprint 3 — Actualizaciones y alertas cada 30 minutos (RF5, RF7)

**Estado: planificado, no iniciado.** Es el próximo sprint según la sección 8 de `CLAUDE.md`. Es también el diferencial del proyecto ("control sin GPS en tiempo real"), así que conviene no apurarlo: una implementación frágil acá pesa más en la defensa que en cualquier otro módulo.

**Objetivo**: durante un servicio `EN_CURSO`, el paseador registra actualizaciones de estado obligatorias cada 30 minutos (RN5). Si una actualización se demora, la solicitud queda marcada visualmente "en alerta" para el dueño y el paseador (RF7). No hay GPS ni ubicación real: son confirmaciones manuales del paseador.

#### Decisiones a confirmar con el equipo antes de programar

Estas son propuestas, no reglas de negocio cerradas — a diferencia de RN1-RN6, esto no salió del relevamiento original con el cliente:

| # | Pregunta | Propuesta de este documento |
|---|---|---|
| D1 | ¿Cuánto margen de tolerancia tiene un hito antes de disparar la alerta? | 10 minutos sobre cada marca de 30 min (ej.: el hito de los 30 min se acepta hasta el minuto 40 sin alertar) |
| D2 | ¿La alerta se limita a un indicador visual en la interfaz, o incluye notificación (email/push)? | Solo indicador visual en Sprint 3. Notificaciones externas implican una dependencia nueva (servicio de mail o push) que hay que consultar con el equipo antes de sumar |
| D3 | ¿Aplica a los tres tipos de servicio o solo a Paseo? | Solo a Paseo: es el único tipo con `duracionHoras` (`requiereDuracion=true`). Peluquería y Veterinaria no tienen una duración pactada de la que derivar hitos |
| D4 | ¿Quién puede ver las actualizaciones? | El dueño y el paseador de esa solicitud, igual que el resto del recurso |

#### Diseño propuesto (resumen)

- Estados `EN_CURSO` y `FINALIZADO` ya están reservados en el `CHECK` de `solicitudes_servicio` desde la migración `V7` — no hace falta tocar esa restricción.
- Nueva entidad `ActualizacionSolicitud` (hito): `id`, `solicitud_id`, `numeroHito` (0, 1, 2, ...), `momento` (`LocalDateTime`, cuándo se registró), `comentario` opcional. Único por `(solicitud_id, numeroHito)` para que no se pueda duplicar un hito.
- Columnas nuevas en `solicitudes_servicio`: `iniciado_en`, `finalizado_en` (`TIMESTAMP`, nulos hasta que corresponda), `en_alerta` (`BOOLEAN NOT NULL DEFAULT FALSE`).
- Cantidad de hitos esperados: `floor(duracionHoras * 60 / 30) + 1`. Un paseo de 1 hora → 3 hitos (0, 30, 60 min); uno de 1.5 horas → 4 hitos (0, 30, 60, 90 min).
- La propuesta completa de endpoints (`iniciar`, `finalizar`, `actualizaciones`) está en la sección 7.10, marcada como no implementada.

#### Backend

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| B3.1 | Migración `V8__crear_actualizaciones_solicitud.sql`: tabla `actualizaciones_solicitud` + columnas `iniciado_en`, `finalizado_en`, `en_alerta` en `solicitudes_servicio` | 3 h | Flyway aplica sin tocar `V7` |
| B3.2 | Entidad `ActualizacionSolicitud` + repositorio | 2 h | Persiste con el `UNIQUE(solicitud_id, numero_hito)` |
| B3.3 | `POST /api/solicitudes/{id}/iniciar` (`PASEADOR`) | 3 h | `CONFIRMADO_DUENO` → `EN_CURSO`, setea `iniciadoEn`; 409 en cualquier otro estado |
| B3.4 | `POST /api/solicitudes/{id}/actualizaciones` (`PASEADOR`) — valida RN5 | 5 h | Rechaza hito duplicado, fuera de orden o antes de tiempo con `REGLA_NEGOCIO` |
| B3.5 | `GET /api/solicitudes/{id}/actualizaciones` | 2 h | Devuelve los hitos registrados, solo a los involucrados |
| B3.6 | `POST /api/solicitudes/{id}/finalizar` (`PASEADOR`) | 3 h | Exige todos los hitos esperados; `EN_CURSO` → `FINALIZADO`, setea `finalizadoEn` |
| B3.7 | Job `@Scheduled` de alertas (RF7) | 5 h | Marca `enAlerta=true` en las solicitudes `EN_CURSO` con un hito vencido (según D1) |
| B3.8 | Exponer `enAlerta`, `iniciadoEn`, `finalizadoEn` e `hitosEsperados` en `SolicitudResponse` | 1 h | Reflejado en `GET /api/solicitudes/*` |
| B3.9 | Tests unitarios: cálculo de hitos esperados, rechazo de hito duplicado/adelantado, disparo de la alerta | 5 h | Al menos 8 casos pasando, mismo estilo que los tests de Sprint 1 |

**Total backend Sprint 3: ~29 h**

#### Frontend

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| F3.1 | Botón "Iniciar servicio" (paseador, visible en `CONFIRMADO_DUENO`) | 2 h | Pasa a `EN_CURSO` y refresca la tarjeta |
| F3.2 | Línea de tiempo de hitos dentro de la tarjeta de una solicitud `EN_CURSO` (esperados vs. registrados) | 5 h | Se ve claro cuál hito falta |
| F3.3 | Botón "Registrar actualización" (paseador, durante `EN_CURSO`) con comentario opcional | 3 h | Agrega el hito y actualiza la línea de tiempo |
| F3.4 | Botón "Finalizar servicio" (paseador), deshabilitado hasta completar todos los hitos | 2 h | Pasa a `FINALIZADO` |
| F3.5 | Indicador de alerta (⚠) en la tarjeta cuando `enAlerta=true`, visible para dueño y paseador | 3 h | Aparece sin recargar la página si ya se está viendo la lista |
| F3.6 | Extender `EstadoSolicitudBadge` y `PasosSolicitud` (ya existen del Sprint 2) para incluir `EN_CURSO`/`FINALIZADO` en el flujo visual | 2 h | El stepper llega a 5 pasos cuando corresponde |
| F3.7 | Refresco periódico de `/solicitudes` mientras haya una en `EN_CURSO` (no hay WebSockets) | 3 h | La alerta y los hitos de otro usuario se reflejan sin recargar manualmente |
| F3.8 | Responsive de la línea de tiempo de hitos | 2 h | Sin scroll horizontal en 375 px |

**Total frontend Sprint 3: ~22 h**

#### Infraestructura y pruebas

| # | Tarea | Estimación | Criterio de terminado |
|---|---|---|---|
| D3.1 | Verificar `V8` con `docker compose down -v && docker compose up` | 1 h | El esquema se reconstruye desde cero sin intervención |
| D3.2 | Actualizar `backend/API.md` (reemplazar la nota "Próximo" del Módulo 7 por la documentación real) | 2 h | Sección 7 de `PROYECTO.md` avisada al equipo de frontend |
| D3.3 | Prueba de flujo completo: confirmar → iniciar → hitos → finalizar, con y sin alerta disparada | 3 h | Validado con dos usuarios, como en Sprint 2 |

**Total infraestructura Sprint 3: ~6 h**

#### Definición de terminado — Sprint 3

- [ ] El paseador puede iniciar un servicio que ya está `CONFIRMADO_DUENO`.
- [ ] El sistema exige exactamente los hitos que corresponden a la duración pactada (1 hora = 3 hitos).
- [ ] No se puede registrar un hito fuera de orden ni duplicado.
- [ ] No se puede finalizar un servicio sin haber registrado todos los hitos esperados.
- [ ] Si un hito se demora más de la tolerancia acordada (D1), la solicitud queda "en alerta" y se ve en la interfaz de ambas partes.
- [ ] El flujo completo (confirmar → iniciar → hitos → finalizar) funciona de punta a punta en el frontend.
- [ ] `docker compose down -v && docker compose up` reconstruye todo desde cero.

---

## 5. Modelo de datos

### 5.1 Diagrama DBML

Este código se puede pegar en [dbdiagram.io](https://dbdiagram.io) para generar el diagrama visual del informe.

```dbml
Table departamentos {
  id integer [primary key]
  nombre varchar [not null, unique, note: 'Capital, Godoy Cruz, Guaymallén, Maipú, etc.']
}

Table usuarios {
  id integer [primary key]
  nombre varchar [not null]
  apellido varchar [not null]
  email varchar [not null, unique]
  password_hash varchar [not null]
  telefono varchar
  rol varchar [not null, note: 'DUENO, PASEADOR, ADMIN']
  departamento_id integer [not null]
  activo boolean [default: true]
  created_at timestamp
}

Table paseador_perfiles {
  id integer [primary key]
  usuario_id integer [not null, unique, note: 'Relación 1 a 1 con usuarios de rol PASEADOR']
  departamento_operativo_id integer [not null, note: 'Zona donde ofrece el servicio']
  experiencia_anios integer
  descripcion text
  disponible boolean [default: true]
  created_at timestamp
}

Table mascotas {
  id integer [primary key]
  dueno_id integer [not null]
  nombre varchar [not null]
  especie varchar [note: 'PERRO, GATO, OTRO']
  raza varchar
  edad_anios integer
  observaciones text
  created_at timestamp
}

Table tipos_servicio {
  id integer [primary key]
  codigo varchar [not null, unique, note: 'PASEO, PELUQUERIA, VETERINARIA']
  nombre varchar [not null]
  requiere_direccion boolean [not null, default: false]
  requiere_duracion boolean [not null, default: false]
}

Table solicitudes_servicio {
  id integer [primary key]
  dueno_id integer [not null]
  mascota_id integer [not null]
  paseador_id integer [note: 'Null si todavía no fue asignado']
  tipo_servicio_id integer [not null]
  duracion_horas decimal [note: 'Solo para Paseo. Máximo 2 (RN1)']
  direccion_destino varchar [note: 'Obligatorio en Peluquería y Veterinaria (RN4)']
  fecha_servicio timestamp [not null]
  estado varchar [not null, note: 'PENDIENTE_PASEADOR, ACEPTADO_PASEADOR, CONFIRMADO_DUENO, EN_CURSO, FINALIZADO, CANCELADO']
  motivo_cancelacion varchar
  created_at timestamp
  updated_at timestamp
}

Ref: usuarios.departamento_id > departamentos.id
Ref: paseador_perfiles.usuario_id - usuarios.id
Ref: paseador_perfiles.departamento_operativo_id > departamentos.id
Ref: mascotas.dueno_id > usuarios.id
Ref: solicitudes_servicio.dueno_id > usuarios.id
Ref: solicitudes_servicio.mascota_id > mascotas.id
Ref: solicitudes_servicio.paseador_id > usuarios.id
Ref: solicitudes_servicio.tipo_servicio_id > tipos_servicio.id
```

### 5.2 Decisiones de diseño y su justificación

| Decisión | Motivo |
|---|---|
| `paseador_perfiles` separada de `usuarios` | Evita columnas vacías en usuarios que no son paseadores. Cuando llegue RF8, el promedio de calificaciones va acá. |
| `tipos_servicio` como tabla y no como enum | Permite agregar servicios sin cambiar código. Las columnas `requiere_direccion` y `requiere_duracion` dejan la regla de negocio en datos, no en `if` repartidos. |
| `estado` como `varchar` y no como tipo enum de PostgreSQL | Agregar estados nuevos no requiere migración destructiva. El control lo hace el enum de Java. |
| `paseador_id` nullable | Refleja el negocio real: existe una solicitud antes de que un paseador se comprometa. |
| `departamento_operativo_id` separado del domicilio | Un paseador puede vivir en Capital y trabajar en Godoy Cruz. |
| `fecha_servicio` presente desde ahora | Sin fecha no hay agenda posible. Agregarla después obliga a migrar datos existentes. |

### 5.3 Migraciones Flyway

Las migraciones se ejecutan **automáticamente** al levantar el contenedor del backend. No hay que correr nada a mano.

`V1__esquema_inicial.sql`:

```sql
CREATE TABLE departamentos (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE usuarios (
    id               SERIAL PRIMARY KEY,
    nombre           VARCHAR(80)  NOT NULL,
    apellido         VARCHAR(80)  NOT NULL,
    email            VARCHAR(160) NOT NULL UNIQUE,
    password_hash    VARCHAR(255) NOT NULL,
    telefono         VARCHAR(40),
    rol              VARCHAR(20)  NOT NULL,
    departamento_id  INTEGER      NOT NULL REFERENCES departamentos(id),
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_usuarios_rol CHECK (rol IN ('DUENO', 'PASEADOR', 'ADMIN'))
);

CREATE TABLE paseador_perfiles (
    id                        SERIAL PRIMARY KEY,
    usuario_id                INTEGER NOT NULL UNIQUE REFERENCES usuarios(id),
    departamento_operativo_id INTEGER NOT NULL REFERENCES departamentos(id),
    experiencia_anios         INTEGER DEFAULT 0,
    descripcion               TEXT,
    disponible                BOOLEAN NOT NULL DEFAULT TRUE,
    created_at                TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_experiencia CHECK (experiencia_anios >= 0)
);

CREATE TABLE mascotas (
    id            SERIAL PRIMARY KEY,
    dueno_id      INTEGER     NOT NULL REFERENCES usuarios(id),
    nombre        VARCHAR(80) NOT NULL,
    especie       VARCHAR(20) NOT NULL,
    raza          VARCHAR(80),
    edad_anios    INTEGER,
    observaciones TEXT,
    created_at    TIMESTAMP   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_especie CHECK (especie IN ('PERRO', 'GATO', 'OTRO'))
);

CREATE TABLE tipos_servicio (
    id                 SERIAL PRIMARY KEY,
    codigo             VARCHAR(20) NOT NULL UNIQUE,
    nombre             VARCHAR(60) NOT NULL,
    requiere_direccion BOOLEAN     NOT NULL DEFAULT FALSE,
    requiere_duracion  BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_paseador_departamento ON paseador_perfiles(departamento_operativo_id, disponible);
CREATE INDEX idx_mascotas_dueno        ON mascotas(dueno_id);
```

`V2__datos_iniciales.sql`:

```sql
INSERT INTO departamentos (nombre) VALUES
('Capital'), ('General Alvear'), ('Godoy Cruz'), ('Guaymallén'),
('Junín'), ('La Paz'), ('Las Heras'), ('Lavalle'), ('Luján de Cuyo'),
('Maipú'), ('Malargüe'), ('Rivadavia'), ('San Carlos'), ('San Martín'),
('San Rafael'), ('Santa Rosa'), ('Tunuyán'), ('Tupungato');

INSERT INTO tipos_servicio (codigo, nombre, requiere_direccion, requiere_duracion) VALUES
('PASEO',       'Paseo',       FALSE, TRUE),
('PELUQUERIA',  'Peluquería',  TRUE,  FALSE),
('VETERINARIA', 'Veterinaria', TRUE,  FALSE);
```

`V4__solicitudes.sql` (Sprint 2):

```sql
CREATE TABLE solicitudes_servicio (
    id                  SERIAL PRIMARY KEY,
    dueno_id            INTEGER      NOT NULL REFERENCES usuarios(id),
    mascota_id          INTEGER      NOT NULL REFERENCES mascotas(id),
    paseador_id         INTEGER      REFERENCES usuarios(id),
    tipo_servicio_id    INTEGER      NOT NULL REFERENCES tipos_servicio(id),
    duracion_horas      NUMERIC(3,1),
    direccion_destino   VARCHAR(255),
    fecha_servicio      TIMESTAMP    NOT NULL,
    estado              VARCHAR(30)  NOT NULL DEFAULT 'PENDIENTE_PASEADOR',
    motivo_cancelacion  VARCHAR(255),
    created_at          TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_duracion_maxima CHECK (duracion_horas IS NULL OR (duracion_horas > 0 AND duracion_horas <= 2)),
    CONSTRAINT chk_estado CHECK (estado IN (
        'PENDIENTE_PASEADOR', 'ACEPTADO_PASEADOR', 'CONFIRMADO_DUENO',
        'EN_CURSO', 'FINALIZADO', 'CANCELADO'
    ))
);

CREATE INDEX idx_solicitudes_dueno    ON solicitudes_servicio(dueno_id, estado);
CREATE INDEX idx_solicitudes_paseador ON solicitudes_servicio(paseador_id, estado);
```

> **Regla absoluta**: nunca editar una migración ya aplicada. Flyway guarda un checksum de cada archivo; si cambia, el arranque falla con "checksum mismatch". Para corregir algo, se crea una migración nueva. En desarrollo, si hace falta empezar de cero: `docker compose down -v`.

### 5.4 Máquina de estados de la solicitud

Núcleo del Sprint 2 (RF4 y RN2). Toda transición no contemplada acá debe rechazarse.

```
                    ┌──────────────────────┐
   Dueño crea ─────▶│ PENDIENTE_PASEADOR   │
   la solicitud     └──────────┬───────────┘
                               │
                 paseador      │      paseador rechaza / dueño cancela
                 acepta        │      ──────────────────────────┐
                               ▼                                │
                    ┌──────────────────────┐                    │
                    │ ACEPTADO_PASEADOR    │                    │
                    └──────────┬───────────┘                    │
                               │                                │
                 dueño         │      dueño o paseador cancela  │
                 confirma      │      ──────────────────────────┤
                               ▼                                │
                    ┌──────────────────────┐                    │
                    │ CONFIRMADO_DUENO     │                    │
                    └──────────┬───────────┘                    │
                               │                                ▼
                 inicio del    │                     ┌──────────────────────┐
                 servicio      │                     │     CANCELADO        │
                               ▼                     └──────────────────────┘
                    ┌──────────────────────┐
                    │      EN_CURSO        │  ◀── Sprint 3: acá entran las
                    └──────────┬───────────┘      alertas de 30 minutos
                               │
                               ▼
                    ┌──────────────────────┐
                    │     FINALIZADO       │  ◀── Sprint 5: acá entra
                    └──────────────────────┘      la calificación
```

| Estado origen | Acción | Quién puede | Estado destino |
|---|---|---|---|
| `PENDIENTE_PASEADOR` | aceptar | Paseador destinatario | `ACEPTADO_PASEADOR` |
| `PENDIENTE_PASEADOR` | rechazar | Paseador destinatario | `CANCELADO` |
| `PENDIENTE_PASEADOR` | cancelar | Dueño | `CANCELADO` |
| `ACEPTADO_PASEADOR` | confirmar | Dueño | `CONFIRMADO_DUENO` |
| `ACEPTADO_PASEADOR` | cancelar | Dueño o Paseador | `CANCELADO` |
| `CONFIRMADO_DUENO` | iniciar | Paseador | `EN_CURSO` *(si sobra tiempo)* |
| `EN_CURSO` | finalizar | Paseador | `FINALIZADO` *(si sobra tiempo)* |

Cualquier otra combinación devuelve **HTTP 409 Conflict**.

---

## 6. Guía de tecnologías

Material de consulta. No hace falta leerlo de corrido: se usa cuando aparece la duda concreta.

### 6.1 PostgreSQL

Con Docker no hace falta instalar nada: el contenedor `db` ya está corriendo.

#### Acceder a la consola

```bash
docker compose exec db psql -U petuser -d petfree
```

Comandos dentro de `psql`:

```sql
\l                    -- listar bases de datos
\dt                   -- listar tablas
\d usuarios           -- ver estructura de una tabla
\di                   -- listar índices
\q                    -- salir
```

Para usar una herramienta gráfica (DBeaver, pgAdmin, TablePlus), el puerto 5432 está publicado en desarrollo:

```
Host:       localhost
Puerto:     5432
Base:       petfree
Usuario:    petuser
Contraseña: la del .env
```

#### Consultas que van a necesitar

**Listar paseadores de un departamento (RF1):**

```sql
SELECT u.id, u.nombre, u.apellido, p.experiencia_anios, d.nombre AS departamento
FROM paseador_perfiles p
JOIN usuarios u      ON u.id = p.usuario_id
JOIN departamentos d ON d.id = p.departamento_operativo_id
WHERE p.departamento_operativo_id = 3
  AND p.disponible = TRUE
  AND u.activo = TRUE
ORDER BY p.experiencia_anios DESC;
```

**Solicitudes pendientes de un paseador:**

```sql
SELECT s.id, m.nombre AS mascota, ts.nombre AS servicio,
       s.duracion_horas, s.fecha_servicio, s.estado
FROM solicitudes_servicio s
JOIN mascotas m        ON m.id  = s.mascota_id
JOIN tipos_servicio ts ON ts.id = s.tipo_servicio_id
WHERE s.paseador_id = 7
  AND s.estado = 'PENDIENTE_PASEADOR'
ORDER BY s.fecha_servicio;
```

**Contar solicitudes por estado:**

```sql
SELECT estado, COUNT(*) AS cantidad
FROM solicitudes_servicio
WHERE dueno_id = 4
GROUP BY estado;
```

#### Conceptos clave

| Concepto | Para qué sirve acá |
|---|---|
| `PRIMARY KEY` | Identificador único. Usamos `SERIAL` para autoincremento. |
| `FOREIGN KEY` | Garantiza que no exista una solicitud apuntando a una mascota inexistente. |
| `CHECK` | Valida a nivel de base. Es la última línea de defensa del tope de 2 horas. |
| `INDEX` | Acelera las consultas con `WHERE`. Sin él, filtrar por departamento recorre toda la tabla. |
| `JOIN` | Combina filas de varias tablas. |
| Volumen `pgdata` | Donde Docker guarda los datos. Sin él, se perderían al eliminar el contenedor. |

### 6.2 Spring Boot

#### Estructura de paquetes

Organizada **por funcionalidad**, no por tipo de clase. Facilita el trabajo en paralelo sin conflictos de Git.

```
backend/src/main/java/ar/edu/ies9008/petfree/
├── PetFreeApplication.java
├── config/          SecurityConfig, CorsConfig, JwtConfig
├── common/
│   ├── exception/   GlobalExceptionHandler + excepciones propias
│   └── dto/         ErrorResponse
├── auth/            AuthController, AuthService, JwtService, dto/
├── departamento/
├── usuario/
├── paseador/
├── mascota/
├── tiposervicio/
└── solicitud/       SolicitudServicio, EstadoSolicitud, Service, Controller, dto/
```

#### Las capas

```
Cliente HTTP
    │
    ▼
Controller   → recibe la petición, valida formato, devuelve respuesta HTTP
    │
    ▼
Service      → lógica de negocio (acá van RN1 a RN6)
    │
    ▼
Repository   → habla con la base de datos
    │
    ▼
Entity       → representa una tabla como objeto Java
```

**Regla de oro**: el Controller no contiene lógica de negocio, y el Service no sabe nada de HTTP.

#### Ejemplo 1 — Entidad JPA

```java
package ar.edu.ies9008.petfree.mascota;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "mascotas")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class Mascota {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dueno_id", nullable = false)
    private Usuario dueno;

    @Column(nullable = false, length = 80)
    private String nombre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Especie especie;

    private String raza;

    @Column(name = "edad_anios")
    private Integer edadAnios;

    private String observaciones;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void alCrear() {
        this.createdAt = LocalDateTime.now();
    }
}
```

| Anotación | Función |
|---|---|
| `@Entity` | Marca la clase como tabla |
| `@Table(name = "...")` | Nombre real de la tabla |
| `@Id` + `@GeneratedValue` | Clave primaria autoincremental |
| `@ManyToOne` | Muchas mascotas pertenecen a un dueño |
| `FetchType.LAZY` | No carga el dueño hasta que se lo pide |
| `@Enumerated(EnumType.STRING)` | Guarda el enum como texto legible |
| `@PrePersist` | Se ejecuta antes de insertar |

#### Ejemplo 2 — Repositorio

```java
package ar.edu.ies9008.petfree.paseador;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PaseadorPerfilRepository extends JpaRepository<PaseadorPerfil, Long> {

    // Spring genera la consulta a partir del nombre del método
    List<PaseadorPerfil> findByDepartamentoOperativoIdAndDisponibleTrue(Long departamentoId);

    @Query("""
        SELECT p FROM PaseadorPerfil p
        JOIN FETCH p.usuario u
        WHERE p.departamentoOperativo.id = :departamentoId
          AND p.disponible = true
          AND u.activo = true
        ORDER BY p.experienciaAnios DESC
    """)
    List<PaseadorPerfil> buscarDisponiblesPorDepartamento(@Param("departamentoId") Long departamentoId);
}
```

#### Ejemplo 3 — Servicio con reglas de negocio

Este es el código que implementa RN1, RN4 y RN6.

```java
package ar.edu.ies9008.petfree.solicitud;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class SolicitudService {

    private static final BigDecimal DURACION_MAXIMA_HORAS = new BigDecimal("2.0");

    private final SolicitudRepository solicitudRepository;
    private final MascotaRepository mascotaRepository;
    private final TipoServicioRepository tipoServicioRepository;
    private final UsuarioRepository usuarioRepository;

    @Transactional
    public SolicitudResponse crear(CrearSolicitudRequest request, Long duenoId) {

        var mascota = mascotaRepository.findById(request.mascotaId())
            .orElseThrow(() -> new RecursoNoEncontradoException("Mascota no encontrada"));

        // RN6 — la mascota debe pertenecer al usuario autenticado
        if (!mascota.getDueno().getId().equals(duenoId)) {
            throw new AccesoDenegadoException("La mascota no pertenece al usuario");
        }

        var tipoServicio = tipoServicioRepository.findById(request.tipoServicioId())
            .orElseThrow(() -> new RecursoNoEncontradoException("Tipo de servicio no encontrado"));

        // RN1 — tope de 2 horas para paseos
        if (tipoServicio.isRequiereDuracion()) {
            if (request.duracionHoras() == null) {
                throw new ReglaNegocioException("El paseo requiere indicar la duración");
            }
            if (request.duracionHoras().compareTo(DURACION_MAXIMA_HORAS) > 0) {
                throw new ReglaNegocioException("La duración del paseo no puede superar las 2 horas");
            }
        }

        // RN4 — dirección obligatoria para peluquería y veterinaria
        if (tipoServicio.isRequiereDireccion()
                && (request.direccionDestino() == null || request.direccionDestino().isBlank())) {
            throw new ReglaNegocioException(
                "El servicio de " + tipoServicio.getNombre() + " requiere la dirección del establecimiento");
        }

        var solicitud = SolicitudServicio.builder()
            .dueno(usuarioRepository.getReferenceById(duenoId))
            .mascota(mascota)
            .paseador(usuarioRepository.getReferenceById(request.paseadorId()))
            .tipoServicio(tipoServicio)
            .duracionHoras(request.duracionHoras())
            .direccionDestino(request.direccionDestino())
            .fechaServicio(request.fechaServicio())
            .estado(EstadoSolicitud.PENDIENTE_PASEADOR)   // RN2 — siempre nace acá
            .build();

        return SolicitudResponse.desde(solicitudRepository.save(solicitud));
    }
}
```

#### Ejemplo 4 — Máquina de estados

```java
package ar.edu.ies9008.petfree.solicitud;

import java.util.Set;
import java.util.Map;

public enum EstadoSolicitud {
    PENDIENTE_PASEADOR,
    ACEPTADO_PASEADOR,
    CONFIRMADO_DUENO,
    EN_CURSO,
    FINALIZADO,
    CANCELADO;

    private static final Map<EstadoSolicitud, Set<EstadoSolicitud>> TRANSICIONES = Map.of(
        PENDIENTE_PASEADOR, Set.of(ACEPTADO_PASEADOR, CANCELADO),
        ACEPTADO_PASEADOR,  Set.of(CONFIRMADO_DUENO, CANCELADO),
        CONFIRMADO_DUENO,   Set.of(EN_CURSO, CANCELADO),
        EN_CURSO,           Set.of(FINALIZADO),
        FINALIZADO,         Set.of(),
        CANCELADO,          Set.of()
    );

    public boolean puedePasarA(EstadoSolicitud destino) {
        return TRANSICIONES.get(this).contains(destino);
    }
}
```

Uso en el servicio:

```java
@Transactional
public SolicitudResponse aceptar(Long solicitudId, Long paseadorId) {
    var solicitud = obtenerOFallar(solicitudId);

    if (!solicitud.getPaseador().getId().equals(paseadorId)) {
        throw new AccesoDenegadoException("La solicitud no corresponde a este paseador");
    }

    if (!solicitud.getEstado().puedePasarA(EstadoSolicitud.ACEPTADO_PASEADOR)) {
        throw new TransicionInvalidaException(
            "No se puede aceptar una solicitud en estado " + solicitud.getEstado());
    }

    solicitud.setEstado(EstadoSolicitud.ACEPTADO_PASEADOR);
    return SolicitudResponse.desde(solicitud);   // @Transactional guarda automáticamente
}
```

#### Ejemplo 5 — Controller

```java
package ar.edu.ies9008.petfree.solicitud;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/solicitudes")
@RequiredArgsConstructor
public class SolicitudController {

    private final SolicitudService solicitudService;

    @PostMapping
    @PreAuthorize("hasRole('DUENO')")
    public ResponseEntity<SolicitudResponse> crear(
            @Valid @RequestBody CrearSolicitudRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {

        var creada = solicitudService.crear(request, usuario.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @GetMapping("/mias")
    @PreAuthorize("hasRole('DUENO')")
    public List<SolicitudResponse> misSolicitudes(
            @RequestParam(required = false) EstadoSolicitud estado,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return solicitudService.listarPorDueno(usuario.getId(), estado);
    }

    @PostMapping("/{id}/aceptar")
    @PreAuthorize("hasRole('PASEADOR')")
    public SolicitudResponse aceptar(
            @PathVariable Long id,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return solicitudService.aceptar(id, usuario.getId());
    }
}
```

#### Ejemplo 6 — DTOs con validación

```java
package ar.edu.ies9008.petfree.solicitud.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CrearSolicitudRequest(

    @NotNull(message = "Debe indicar la mascota")
    Long mascotaId,

    @NotNull(message = "Debe indicar el paseador")
    Long paseadorId,

    @NotNull(message = "Debe indicar el tipo de servicio")
    Long tipoServicioId,

    @DecimalMin(value = "0.5", message = "La duración mínima es de 30 minutos")
    @DecimalMax(value = "2.0", message = "La duración máxima es de 2 horas")
    BigDecimal duracionHoras,

    @Size(max = 255)
    String direccionDestino,

    @NotNull(message = "Debe indicar la fecha del servicio")
    @Future(message = "La fecha del servicio debe ser futura")
    LocalDateTime fechaServicio
) {}
```

#### Ejemplo 7 — Manejo global de errores

```java
package ar.edu.ies9008.petfree.common.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RecursoNoEncontradoException.class)
    public ResponseEntity<ErrorResponse> noEncontrado(RecursoNoEncontradoException ex) {
        return construir(HttpStatus.NOT_FOUND, "RECURSO_NO_ENCONTRADO", ex.getMessage());
    }

    @ExceptionHandler(ReglaNegocioException.class)
    public ResponseEntity<ErrorResponse> reglaNegocio(ReglaNegocioException ex) {
        return construir(HttpStatus.BAD_REQUEST, "REGLA_NEGOCIO", ex.getMessage());
    }

    @ExceptionHandler(TransicionInvalidaException.class)
    public ResponseEntity<ErrorResponse> transicion(TransicionInvalidaException ex) {
        return construir(HttpStatus.CONFLICT, "TRANSICION_INVALIDA", ex.getMessage());
    }

    @ExceptionHandler(AccesoDenegadoException.class)
    public ResponseEntity<ErrorResponse> acceso(AccesoDenegadoException ex) {
        return construir(HttpStatus.FORBIDDEN, "ACCESO_DENEGADO", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> validacion(MethodArgumentNotValidException ex) {
        String detalle = ex.getBindingResult().getFieldErrors().stream()
            .map(e -> e.getField() + ": " + e.getDefaultMessage())
            .collect(Collectors.joining("; "));
        return construir(HttpStatus.BAD_REQUEST, "VALIDACION", detalle);
    }

    private ResponseEntity<ErrorResponse> construir(HttpStatus status, String codigo, String mensaje) {
        return ResponseEntity.status(status)
            .body(new ErrorResponse(codigo, mensaje, LocalDateTime.now()));
    }
}
```

#### Configuración — `application.yml`

Todos los valores sensibles llegan por variable de entorno desde Compose.

```yaml
spring:
  application:
    name: petfree-api
  datasource:
    url: ${SPRING_DATASOURCE_URL}
    username: ${SPRING_DATASOURCE_USERNAME}
    password: ${SPRING_DATASOURCE_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate     # Flyway maneja el esquema, Hibernate solo valida
    open-in-view: false
    properties:
      hibernate:
        format_sql: true
  flyway:
    enabled: true
    locations: classpath:db/migration

server:
  port: 8080

app:
  jwt:
    secret: ${APP_JWT_SECRET}
    expiracion-ms: 86400000   # 24 horas
  cors:
    origenes-permitidos: ${APP_CORS_ORIGENES}

---
spring:
  config:
    activate:
      on-profile: dev
  jpa:
    show-sql: true
logging:
  level:
    ar.edu.ies9008.petfree: DEBUG

---
spring:
  config:
    activate:
      on-profile: prod
  jpa:
    show-sql: false
logging:
  level:
    root: WARN
    ar.edu.ies9008.petfree: INFO
```

> **Nunca subir claves reales al repositorio.** Todo llega por variables de entorno definidas en el `.env`, que está en el `.gitignore`.

### 6.3 Next.js

#### Estructura recomendada

```
frontend/src/
├── app/
│   ├── layout.tsx                  # layout raíz
│   ├── page.tsx
│   ├── globals.css
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── registro/page.tsx
│   └── (privado)/
│       ├── layout.tsx              # verifica sesión para todo el grupo
│       ├── buscar/page.tsx         # RF1, RF2
│       ├── mascotas/page.tsx
│       ├── solicitudes/
│       │   ├── page.tsx
│       │   ├── nueva/page.tsx      # RF3
│       │   └── [id]/page.tsx       # RF4
│       └── recibidas/page.tsx
├── components/
│   ├── ui/
│   ├── PaseadorCard.tsx
│   ├── SelectorDepartamento.tsx
│   ├── SelectorDuracion.tsx
│   └── EstadoSolicitudBadge.tsx
├── lib/
│   ├── api.ts
│   ├── auth.ts
│   └── tipos.ts
└── hooks/
```

#### Server Components vs Client Components

Es la confusión más frecuente del App Router.

| | Server Component (por defecto) | Client Component (`"use client"`) |
|---|---|---|
| Dónde se ejecuta | En el servidor | En el navegador |
| `useState`, `useEffect` | No | Sí |
| `onClick`, `onChange` | No | Sí |
| `localStorage` | No | Sí |
| Cuándo usarlo | Mostrar datos sin interacción | Formularios, botones, estado |

**Regla práctica**: como casi todas las pantallas necesitan token y tienen formularios, la mayoría serán Client Components. Poner `"use client"` en la primera línea.

#### Ejemplo 1 — Cliente HTTP centralizado

El archivo más importante del frontend. Todas las llamadas pasan por acá.

```typescript
// src/lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    public status: number,
    public codigo: string,
    message: string
  ) {
    super(message);
  }
}

function obtenerToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export async function api<T>(
  endpoint: string,
  opciones: RequestInit = {}
): Promise<T> {
  const token = obtenerToken();

  const respuesta = await fetch(`${API_URL}${endpoint}`, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones.headers,
    },
  });

  if (respuesta.status === 401) {
    localStorage.removeItem("token");
    window.location.href = "/login";
    throw new ApiError(401, "NO_AUTORIZADO", "Sesión expirada");
  }

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => null);
    throw new ApiError(
      respuesta.status,
      error?.codigo ?? "ERROR_DESCONOCIDO",
      error?.mensaje ?? "Ocurrió un error inesperado"
    );
  }

  if (respuesta.status === 204) return undefined as T;
  return respuesta.json();
}

export const get  = <T>(url: string) => api<T>(url);
export const post = <T>(url: string, body: unknown) =>
  api<T>(url, { method: "POST", body: JSON.stringify(body) });
export const put  = <T>(url: string, body: unknown) =>
  api<T>(url, { method: "PUT", body: JSON.stringify(body) });
export const del  = (url: string) => api<void>(url, { method: "DELETE" });
```

#### Ejemplo 2 — Tipos compartidos

```typescript
// src/lib/tipos.ts

export type Rol = "DUENO" | "PASEADOR" | "ADMIN";

export type EstadoSolicitud =
  | "PENDIENTE_PASEADOR"
  | "ACEPTADO_PASEADOR"
  | "CONFIRMADO_DUENO"
  | "EN_CURSO"
  | "FINALIZADO"
  | "CANCELADO";

export interface Departamento {
  id: number;
  nombre: string;
}

export interface Paseador {
  id: number;
  nombre: string;
  apellido: string;
  experienciaAnios: number;
  descripcion: string | null;
  departamento: Departamento;
}

export interface Mascota {
  id: number;
  nombre: string;
  especie: "PERRO" | "GATO" | "OTRO";
  raza: string | null;
  edadAnios: number | null;
}

export interface Solicitud {
  id: number;
  estado: EstadoSolicitud;
  mascota: Mascota;
  paseador: Paseador | null;
  tipoServicio: { id: number; codigo: string; nombre: string };
  duracionHoras: number | null;
  direccionDestino: string | null;
  fechaServicio: string;
  createdAt: string;
}
```

#### Ejemplo 3 — Pantalla de búsqueda (RF1 y RF2)

```tsx
// src/app/(privado)/buscar/page.tsx
"use client";

import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import type { Departamento, Paseador } from "@/lib/tipos";

const SERVICIOS = [
  { codigo: "PASEO",       nombre: "Paseo" },
  { codigo: "PELUQUERIA",  nombre: "Peluquería" },
  { codigo: "VETERINARIA", nombre: "Veterinaria" },
];

export default function BuscarPage() {
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [departamentoId, setDepartamentoId] = useState<number | null>(null);
  const [servicio, setServicio] = useState("PASEO");
  const [paseadores, setPaseadores] = useState<Paseador[]>([]);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    get<Departamento[]>("/api/departamentos").then(setDepartamentos);
  }, []);

  // Se reejecuta cada vez que cambia el departamento (CA3 de la historia RF1)
  useEffect(() => {
    if (!departamentoId) return;
    setCargando(true);
    get<Paseador[]>(`/api/paseadores?departamentoId=${departamentoId}`)
      .then(setPaseadores)
      .finally(() => setCargando(false));
  }, [departamentoId]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Buscar prestadores</h1>

      <div className="grid gap-4 sm:grid-cols-2 mb-8">
        <div>
          <label className="block text-sm font-medium mb-1">Departamento</label>
          <select
            className="w-full rounded border border-gray-300 px-3 py-2"
            value={departamentoId ?? ""}
            onChange={(e) => setDepartamentoId(Number(e.target.value))}
          >
            <option value="">Seleccione un departamento</option>
            {departamentos.map((d) => (
              <option key={d.id} value={d.id}>{d.nombre}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Tipo de servicio</label>
          <div className="flex gap-2">
            {SERVICIOS.map((s) => (
              <button
                key={s.codigo}
                onClick={() => setServicio(s.codigo)}
                className={`flex-1 rounded border px-3 py-2 text-sm ${
                  servicio === s.codigo
                    ? "border-gray-800 bg-gray-800 text-white"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                {s.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {cargando && <p className="text-gray-500">Buscando prestadores...</p>}

      {/* CA4: mensaje informativo cuando no hay resultados */}
      {!cargando && departamentoId && paseadores.length === 0 && (
        <div className="rounded border border-gray-200 bg-gray-50 p-6 text-center">
          <p className="text-gray-600">
            No hay prestadores disponibles en este departamento por el momento.
          </p>
        </div>
      )}

      <ul className="space-y-3">
        {paseadores.map((p) => (
          <li key={p.id} className="rounded border border-gray-200 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">{p.nombre} {p.apellido}</p>
                <p className="text-sm text-gray-600">{p.departamento.nombre}</p>
                <p className="text-sm text-gray-500 mt-1">
                  {p.experienciaAnios} {p.experienciaAnios === 1 ? "año" : "años"} de experiencia
                </p>
              </div>
              <a
                href={`/solicitudes/nueva?paseadorId=${p.id}&servicio=${servicio}`}
                className="rounded bg-gray-800 px-4 py-2 text-sm text-white"
              >
                Solicitar
              </a>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
```

#### Ejemplo 4 — Selector de duración con tope (RF3)

```tsx
// src/components/SelectorDuracion.tsx
"use client";

const OPCIONES = [
  { valor: 0.5, etiqueta: "30 minutos" },
  { valor: 1.0, etiqueta: "1 hora" },
  { valor: 1.5, etiqueta: "1 hora 30 minutos" },
  { valor: 2.0, etiqueta: "2 horas" },
];

interface Props {
  valor: number;
  onChange: (valor: number) => void;
}

export function SelectorDuracion({ valor, onChange }: Props) {
  const actualizaciones = Math.floor((valor * 60) / 30) + 1;

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Duración del paseo</label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {OPCIONES.map((o) => (
          <button
            key={o.valor}
            type="button"
            onClick={() => onChange(o.valor)}
            className={`rounded border px-3 py-2 text-sm ${
              valor === o.valor
                ? "border-gray-800 bg-gray-800 text-white"
                : "border-gray-300 bg-white text-gray-700"
            }`}
          >
            {o.etiqueta}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Máximo permitido: 2 horas. Este paseo requerirá {actualizaciones} actualizaciones de estado.
      </p>
    </div>
  );
}
```

#### Ejemplo 5 — Errores de negocio en pantalla

```tsx
"use client";

import { useState } from "react";
import { post, ApiError } from "@/lib/api";

export function BotonAceptar({ solicitudId }: { solicitudId: number }) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aceptar() {
    setEnviando(true);
    setError(null);
    try {
      await post(`/api/solicitudes/${solicitudId}/aceptar`, {});
      window.location.reload();
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);   // muestra el mensaje real del backend
      } else {
        setError("No se pudo completar la acción");
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <button
        onClick={aceptar}
        disabled={enviando}
        className="rounded bg-gray-800 px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {enviando ? "Procesando..." : "Aceptar solicitud"}
      </button>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
```

#### Variables de entorno en el frontend

Con Docker, `NEXT_PUBLIC_API_URL` llega desde Compose. **No** hace falta crear un `.env.local` dentro de `frontend/`: eso duplicaría la configuración y sería otra fuente de verdad que mantener.

Recordar: solo las variables con prefijo `NEXT_PUBLIC_` son accesibles desde el navegador, y en el build de producción quedan incrustadas en el bundle.

---

## 7. Documentación de API

### 7.1 Convenciones generales

| Aspecto | Definición |
|---|---|
| URL base (desde el navegador) | `http://localhost:8080/api` |
| URL base (entre contenedores) | `http://backend:8080/api` |
| Formato | JSON en peticiones y respuestas |
| Autenticación | Cabecera `Authorization: Bearer <token>` |
| Nombres | `camelCase` en JSON, `snake_case` en base de datos |
| Fechas | ISO 8601 (`2026-09-20T14:30:00`) |
| Rutas | Sustantivos en plural; acciones de negocio como sub-recurso |

### 7.2 Códigos de estado HTTP

| Código | Cuándo se usa |
|---|---|
| 200 | Operación exitosa con contenido |
| 201 | Recurso creado |
| 204 | Operación exitosa sin contenido |
| 400 | Datos inválidos o regla de negocio incumplida |
| 401 | Falta el token o está vencido |
| 403 | Token válido pero sin permisos sobre ese recurso |
| 404 | Recurso inexistente |
| 409 | Conflicto de estado (transición inválida) |
| 500 | Error inesperado del servidor |

### 7.3 Formato de error unificado

Todos los errores devuelven exactamente esta estructura:

```json
{
  "codigo": "REGLA_NEGOCIO",
  "mensaje": "La duración del paseo no puede superar las 2 horas",
  "timestamp": "2026-09-15T18:42:10.123"
}
```

Códigos posibles: `VALIDACION`, `REGLA_NEGOCIO`, `TRANSICION_INVALIDA`, `RECURSO_NO_ENCONTRADO`, `ACCESO_DENEGADO`, `NO_AUTORIZADO`, `ERROR_INTERNO`.

#### 7.3.1 Listados

Todo `GET` que devuelve una colección responde con un **array JSON plano**, sin paginación. Si no hay resultados devuelve `[]`, no un error.

### 7.4 Autenticación

El token es un JWT firmado con HS256 (secreto en `APP_JWT_SECRET`, mínimo 32 caracteres) que vence a las **24 horas**. Se envía en cada petición con `Authorization: Bearer <token>`. Contiene solo el id del usuario: el rol y si sigue activo se leen de la base en cada petición, así que dar de baja a un usuario o cambiarle el rol tiene efecto inmediato.

| Situación | Respuesta |
|---|---|
| Falta el token, está vencido, alterado o el usuario fue dado de baja | `401 NO_AUTORIZADO` |
| Token válido pero el rol no alcanza | `403 ACCESO_DENEGADO` |

Endpoints públicos: `POST /api/auth/register`, `POST /api/auth/login` y los `GET` de `/api/departamentos` y `/api/tipos-servicio`. Todo lo demás exige token.

#### `POST /api/auth/register`

Público. Crea un usuario con rol `DUENO` o `PASEADOR` y devuelve el token, así el frontend no necesita un login extra después del registro. Reutiliza las reglas de `POST /api/usuarios` (email único, contraseña de 8 a 72 caracteres, `ADMIN` rechazado).

**Petición:**
```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "email": "juan@ejemplo.com",
  "password": "clave-segura-123",
  "telefono": "2614567890",
  "rol": "PASEADOR",
  "departamentoId": 3
}
```

> **Pendiente (módulo `paseador`):** cuando exista `paseador_perfiles`, el registro con `rol: "PASEADOR"` aceptará además `perfilPaseador` (`departamentoOperativoId`, `experienciaAnios`, `descripcion`). Hasta entonces no se envía.

**Respuesta 201:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "usuario": {
    "id": 12,
    "nombre": "Juan",
    "apellido": "Pérez",
    "email": "juan@ejemplo.com",
    "telefono": "2614567890",
    "rol": "PASEADOR",
    "departamentoId": 3,
    "departamentoNombre": "Godoy Cruz",
    "activo": true,
    "createdAt": "2026-09-21T21:10:00.123456"
  }
}
```

**Errores:** `400 VALIDACION` (datos inválidos), `400 REGLA_NEGOCIO` (email repetido, rol `ADMIN`), `404 RECURSO_NO_ENCONTRADO` (`departamentoId` inexistente).

#### `POST /api/auth/login`

Público.

**Petición:**
```json
{ "email": "juan@ejemplo.com", "password": "clave-segura-123" }
```

**Respuesta 200:** misma estructura que el registro.

**Errores:** `401 NO_AUTORIZADO` con el mensaje `Email o contraseña incorrectos`. Es el mismo mensaje si el email no existe, la contraseña no coincide o el usuario está dado de baja, para no revelar qué emails están registrados. `400 VALIDACION` si falta el email o la contraseña.

#### `GET /api/auth/me`

Requiere token. Devuelve el objeto `usuario` (misma forma que dentro de la respuesta de login) del usuario autenticado. Útil para restaurar la sesión al recargar. `401` si el token falta o no sirve.

### 7.5 Catálogos

#### `GET /api/departamentos`

Público. Devuelve un array ordenado por nombre.

```json
[
  { "id": 1, "nombre": "Capital" },
  { "id": 2, "nombre": "General Alvear" },
  { "id": 3, "nombre": "Godoy Cruz" }
]
```

#### `GET /api/departamentos/{id}`

Público. Devuelve `404 RECURSO_NO_ENCONTRADO` si no existe.

```json
{ "id": 1, "nombre": "Capital" }
```

#### `POST /api/departamentos`

Solo `ADMIN`. `401` sin token, `403` con otro rol.

```json
// Request
{ "nombre": "Ciudad Nueva" }

// Response 201
{ "id": 19, "nombre": "Ciudad Nueva" }
```

Devuelve `400 REGLA_NEGOCIO` si ya existe un departamento con ese nombre (comparación sin distinguir mayúsculas/minúsculas).

#### `PUT /api/departamentos/{id}`

Solo `ADMIN`. Mismo cuerpo que el POST. Devuelve `404 RECURSO_NO_ENCONTRADO` si el id no existe, `400 REGLA_NEGOCIO` si el nombre ya lo usa otro departamento.

#### `DELETE /api/departamentos/{id}`

Solo `ADMIN`. Devuelve `204` sin contenido. `404 RECURSO_NO_ENCONTRADO` si no existe.

#### `GET /api/tipos-servicio`

Público.

```json
[
  { "id": 1, "codigo": "PASEO",       "nombre": "Paseo",       "requiereDireccion": false, "requiereDuracion": true },
  { "id": 2, "codigo": "PELUQUERIA",  "nombre": "Peluquería",  "requiereDireccion": true,  "requiereDuracion": false },
  { "id": 3, "codigo": "VETERINARIA", "nombre": "Veterinaria", "requiereDireccion": true,  "requiereDuracion": false }
]
```

> El frontend debe usar `requiereDireccion` y `requiereDuracion` para mostrar u ocultar campos, en lugar de comparar contra códigos fijos.

También existen `GET /api/tipos-servicio/{id}` (público) y `POST`, `PUT`, `DELETE` (solo `ADMIN`). Detalle en `backend/API.md`, Módulo 4.

### 7.6 Paseadores

#### `GET /api/paseadores` (RF1)

Requiere token.

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `departamentoId` | integer | Sí | Departamento operativo a filtrar |

**Respuesta 200:**
```json
[
  {
    "id": 12,
    "nombre": "Juan",
    "apellido": "Pérez",
    "experienciaAnios": 2,
    "descripcion": "Experiencia con perros de porte grande",
    "disponible": true,
    "departamento": { "id": 3, "nombre": "Godoy Cruz" }
  }
]
```

Devuelve array vacío `[]` si no hay resultados, no un 404.

#### `GET /api/paseadores/{id}`

Requiere token. Mismo objeto que el listado. 404 si no existe.

Un `ADMIN` puede además crear, modificar y eliminar perfiles con `POST`, `PUT` y `DELETE /api/paseadores`. Detalle en `backend/API.md`, Módulo 5.

### 7.7 Mascotas

#### `GET /api/mascotas`

Requiere token, rol `DUENO`. Devuelve las mascotas del usuario autenticado.

```json
[
  {
    "id": 5,
    "nombre": "Rocco",
    "especie": "PERRO",
    "raza": "Labrador",
    "edadAnios": 4,
    "observaciones": "Tira de la correa al ver otros perros"
  }
]
```

#### `POST /api/mascotas`

Requiere token, rol `DUENO`.

```json
{
  "nombre": "Rocco",
  "especie": "PERRO",
  "raza": "Labrador",
  "edadAnios": 4,
  "observaciones": "Tira de la correa al ver otros perros"
}
```

**Respuesta 201:** el objeto creado.

#### `PUT /api/mascotas/{id}` y `DELETE /api/mascotas/{id}`

Requieren token, rol `DUENO`. Solo si la mascota pertenece al usuario (403 en caso contrario). El `DELETE` devuelve 204. También existe `GET /api/mascotas/{id}`, con la misma regla.

### 7.8 Solicitudes de servicio ✅ Implementado (Sprint 2)

Grupo central del Sprint 2. **Documentación completa y verificada contra el código real en `backend/API.md`, Módulo 7** — esa es la fuente de verdad para este recurso, no lo que sigue acá.

> **Aviso de corrección**: la primera versión de esta sección (escrita antes de programar el Sprint 2) planeaba `fechaServicio`, `direccionDestino` y un `motivo` en `rechazar`/`cancelar`. El equipo decidió, al implementarlo, simplificar el alcance: **no existe `fechaServicio`** (el pedido es para atender lo antes posible, no se agenda), el campo de dirección se llama **`direccion`**, y **`rechazar`/`cancelar` no llevan cuerpo**. La `SolicitudResponse` real tampoco anida objetos (`mascota`, `paseador`, `tipoServicio`): son campos planos (`mascotaNombre`, `paseadorNombre`, etc.). Queda como nota para que nadie se guíe por el ejemplo viejo de la sección 6.2 (Ejemplo 6, DTO con `fechaServicio` y `direccionDestino`), que tampoco se actualizó por ser código ilustrativo, no el real.

Resumen rápido (ver `backend/API.md` para el detalle, ejemplos de `curl` y todos los errores):

| Acción | Método | Rol | Estado origen → destino |
|---|---|---|---|
| Crear | `POST /api/solicitudes` | `DUENO` | — → `PENDIENTE_PASEADOR` |
| Listar propias | `GET /api/solicitudes/mias` | `DUENO` | — |
| Listar recibidas | `GET /api/solicitudes/recibidas` | `PASEADOR` | — |
| Listar todas | `GET /api/solicitudes` | `ADMIN` | — |
| Ver una | `GET /api/solicitudes/{id}` | Involucrados | — |
| Modificar duración/dirección | `PUT /api/solicitudes/{id}` | `DUENO` | Solo en `PENDIENTE_PASEADOR`, no cambia el estado |
| Eliminar | `DELETE /api/solicitudes/{id}` | `ADMIN` | — |
| Aceptar | `POST /api/solicitudes/{id}/aceptar` | `PASEADOR` destinatario | `PENDIENTE_PASEADOR` → `ACEPTADO_PASEADOR` |
| Rechazar | `POST /api/solicitudes/{id}/rechazar` | `PASEADOR` destinatario | `PENDIENTE_PASEADOR` → `CANCELADO` |
| Confirmar (RN2) | `POST /api/solicitudes/{id}/confirmar` | `DUENO` | `ACEPTADO_PASEADOR` → `CONFIRMADO_DUENO` |
| Cancelar | `POST /api/solicitudes/{id}/cancelar` | Dueño (en `PENDIENTE_PASEADOR`) o ambos (en `ACEPTADO_PASEADOR`) | → `CANCELADO` |

### 7.9 Resumen de endpoints

| Método | Ruta | Rol | Sprint | Estado |
|---|---|---|---|---|
| POST | `/api/auth/register` | Público | 1 | ✅ |
| POST | `/api/auth/login` | Público | 1 | ✅ |
| GET | `/api/auth/me` | Autenticado | 1 | ✅ |
| GET | `/api/departamentos` | Público | 1 | ✅ |
| GET | `/api/departamentos/{id}` | Público | 1 | ✅ |
| POST | `/api/departamentos` | `ADMIN` | 1 | ✅ |
| PUT | `/api/departamentos/{id}` | `ADMIN` | 1 | ✅ |
| DELETE | `/api/departamentos/{id}` | `ADMIN` | 1 | ✅ |
| GET | `/api/tipos-servicio` | Público | 1 | ✅ |
| GET | `/api/tipos-servicio/{id}` | Público | 2 | ✅ |
| POST / PUT / DELETE | `/api/tipos-servicio` | `ADMIN` | 2 | ✅ |
| GET | `/api/paseadores` | Autenticado | 1 | ✅ |
| GET | `/api/paseadores/{id}` | Autenticado | 1 | ✅ |
| POST / PUT / DELETE | `/api/paseadores` | `ADMIN` | 2 | ✅ |
| GET | `/api/mascotas` | DUENO | 1 | ✅ |
| GET | `/api/mascotas/{id}` | DUENO | 2 | ✅ |
| POST | `/api/mascotas` | DUENO | 1 | ✅ |
| PUT | `/api/mascotas/{id}` | DUENO | 1 | ✅ |
| DELETE | `/api/mascotas/{id}` | DUENO | 1 | ✅ |
| GET / POST / PUT / DELETE | `/api/usuarios` | `ADMIN` | 1 | ✅ |
| POST | `/api/solicitudes` | DUENO | 2 | ✅ |
| GET | `/api/solicitudes/mias` | DUENO | 2 | ✅ |
| GET | `/api/solicitudes/recibidas` | PASEADOR | 2 | ✅ |
| GET | `/api/solicitudes` | `ADMIN` | 2 | ✅ |
| GET | `/api/solicitudes/{id}` | Involucrados | 2 | ✅ |
| PUT | `/api/solicitudes/{id}` | DUENO | 2 | ✅ |
| DELETE | `/api/solicitudes/{id}` | `ADMIN` | 2 | ✅ |
| POST | `/api/solicitudes/{id}/aceptar` | PASEADOR | 2 | ✅ |
| POST | `/api/solicitudes/{id}/rechazar` | PASEADOR | 2 | ✅ |
| POST | `/api/solicitudes/{id}/confirmar` | DUENO | 2 | ✅ |
| POST | `/api/solicitudes/{id}/cancelar` | Involucrados | 2 | ✅ |
| POST | `/api/solicitudes/{id}/iniciar` | PASEADOR | 3 | 🔜 propuesto (7.10) |
| POST | `/api/solicitudes/{id}/actualizaciones` | PASEADOR | 3 | 🔜 propuesto (7.10) |
| GET | `/api/solicitudes/{id}/actualizaciones` | Involucrados | 3 | 🔜 propuesto (7.10) |
| POST | `/api/solicitudes/{id}/finalizar` | PASEADOR | 3 | 🔜 propuesto (7.10) |

### 7.10 Solicitudes — Sprint 3 (propuesto, no implementado)

**Nada de esto existe en el código todavía.** Es la propuesta de contrato para las tareas B3.3 a B3.6 de la sección 4.8, para que backend y frontend arranquen de la misma página. Hay que confirmarla en equipo antes de programarla (especialmente la tolerancia de alerta, punto D1 de 4.8) — no es un contrato cerrado como el de las secciones anteriores.

#### `POST /api/solicitudes/{id}/iniciar`

Requiere token de `PASEADOR`, debe ser el paseador de la solicitud. Cuerpo vacío. `CONFIRMADO_DUENO` → `EN_CURSO`. Agrega `iniciadoEn` a la respuesta.

#### `POST /api/solicitudes/{id}/actualizaciones`

Requiere token de `PASEADOR`, debe ser el paseador de la solicitud, que además debe estar `EN_CURSO`.

**Petición propuesta:**
```json
{ "comentario": "Todo bien, siguiendo el recorrido habitual" }
```

`comentario` opcional. El número de hito no lo manda el cliente: lo calcula el backend según cuánto pasó desde `iniciadoEn` (RN5). Rechaza con `REGLA_NEGOCIO` si todavía no corresponde el próximo hito, o si ya se registró.

**Respuesta 201 propuesta:**
```json
{ "id": 1, "solicitudId": 40, "numeroHito": 1, "momento": "2026-10-05T14:00:12", "comentario": "Todo bien, siguiendo el recorrido habitual" }
```

#### `GET /api/solicitudes/{id}/actualizaciones`

Requiere token, dueño o paseador involucrados. Array de hitos registrados, ordenados por `numeroHito`.

#### `POST /api/solicitudes/{id}/finalizar`

Requiere token de `PASEADOR`. Exige que estén registrados todos los hitos esperados (según `duracionHoras`); si falta alguno, `REGLA_NEGOCIO`. `EN_CURSO` → `FINALIZADO`. Agrega `finalizadoEn`.

#### Campos nuevos en `Solicitud`

| Campo | Tipo | Descripción |
|---|---|---|
| `iniciadoEn` | string \| null | Cuándo pasó a `EN_CURSO` |
| `finalizadoEn` | string \| null | Cuándo pasó a `FINALIZADO` |
| `hitosEsperados` | number \| null | Solo si `requiereDuracion`; `floor(duracionHoras*60/30) + 1` |
| `enAlerta` | boolean | `true` si el próximo hito superó la tolerancia (D1) sin registrarse |

---

## 8. Convenciones de trabajo

### 8.1 Ramas de Git

```
main                    → código estable, solo se actualiza al cerrar un sprint
develop                 → rama de integración
feature/RF1-filtro-departamentos
feature/RF4-validacion-mutua
fix/error-login-token
chore/docker-compose
```

Flujo: trabajar en `feature/...` → pull request hacia `develop` → al cerrar el sprint, `develop` → `main`.

### 8.2 Mensajes de commit

Formato: `<tipo>: <descripción en presente>`

```
feat: agregar filtro de paseadores por departamento
fix: corregir validación de duración máxima de paseo
docs: actualizar documentación de endpoints
refactor: extraer lógica de estados a enum
test: agregar pruebas de transiciones de solicitud
chore: configurar watch en compose.override.yaml
```

### 8.3 Antes de abrir un pull request

- [ ] `docker compose up --build` levanta los tres servicios sin errores.
- [ ] El código compila y los tests existentes pasan.
- [ ] No hay claves ni contraseñas en el código ni en archivos versionados.
- [ ] Si se agregó una variable de entorno, está en `.env.example`.
- [ ] Si se agregó una migración, es un archivo nuevo (no se editó uno existente).
- [ ] No quedaron `System.out.println` ni `console.log` de depuración.
- [ ] Si cambió la API, se actualizó la sección 7 de este documento.

### 8.4 Daily Scrum

15 minutos exactos, todos los días. Qué hice ayer, qué haré hoy, qué me está bloqueando. Los impedimentos se anotan en Huly, no solo se mencionan de palabra.

---

## 9. Checklist de arranque

### 9.1 Herramientas a instalar

Con Docker, la lista es mucho más corta que antes:

- [ ] **Docker Desktop** (incluye Docker Compose)
- [ ] **Git** configurado con nombre y correo
- [ ] Un editor: IntelliJ IDEA Community o VS Code
- [ ] Postman o la extensión Thunder Client de VS Code

Opcional (solo para quien prefiera correr el backend fuera de Docker):
- [ ] JDK 21
- [ ] Node.js 20 o superior

### 9.2 Verificación del entorno

```bash
docker --version                 # 24.x o superior
docker compose version           # 2.22 o superior (necesario para watch)
```

- [ ] `git clone` del repositorio funciona
- [ ] `cp .env.example .env` y se completaron las claves
- [ ] `docker compose watch` levanta los tres servicios
- [ ] `docker compose ps` muestra los tres en estado `running` y `db` en `healthy`
- [ ] `curl http://localhost:8080/api/departamentos` devuelve los 18 departamentos
- [ ] `http://localhost:3000` abre el frontend en el navegador
- [ ] El frontend consume la API sin errores de CORS
- [ ] Un cambio en un `.tsx` se refleja en el navegador sin recargar
- [ ] Un cambio en un `.java` reinicia el backend automáticamente
- [ ] `docker compose down -v && docker compose up` reconstruye todo desde cero

### 9.3 Acuerdos del equipo

- [ ] Backlog cargado en Huly con las tareas de Sprint 0, 1 y 2
- [ ] Repositorio creado con los tres integrantes como colaboradores
- [ ] El `.env` real compartido por un canal privado (nunca por el repositorio)
- [ ] Horario fijo de Daily Scrum acordado
- [ ] Este documento leído por los tres
