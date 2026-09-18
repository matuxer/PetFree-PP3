# BASE DE DATOS II

## Diseño relacional, restricciones de integridad y consultas SQL

**Caso de estudio:** plataforma de servicios para mascotas (paseo, peluquería y veterinaria)

**Cátedra:** Base de Datos II  
**Institución:** IES 9-008 — Manuel Belgrano  
**Carrera:** Tecnicatura Superior en Desarrollo de Software  
**Integrantes:** Matias Biott, Maxi Averio, Mauro Romero

<div style="page-break-after: always;"></div>

## Contenido

- Caso de estudio
- 1. Modelo conceptual
- 2. Modelo relacional
- 3. Diseño físico en PostgreSQL
- 4. Carga de datos de muestra
- 5. Actividades a desplegar: restricciones y enumeraciones
- 6. Consultas: JOIN, GROUP BY y funciones de agregación
- 7. Subconsultas
- 8. Eliminación lógica (soft delete)
- 9. Conceptos aplicados

---

## Caso de estudio

Para aplicar los conceptos se modela una **plataforma que conecta a dueños de mascotas con paseadores y prestadores de servicios** (*I Want Your Pet Free*). Un dueño registra a sus mascotas, elige un paseador de su zona y le envía una **solicitud de servicio**. Hay tres tipos de servicio:

| Servicio | Qué es | Dato propio de la solicitud |
|---|---|---|
| **Paseo** | El paseador retira a la mascota y la pasea. | Duración. |
| **Peluquería** | Traslado y acompañamiento a una peluquería. | Dirección del establecimiento. |
| **Veterinaria** | Traslado y acompañamiento a una veterinaria. | Dirección del establecimiento. |

**Reglas del dominio** que el modelo debe poder respetar:

- Un paseo no puede durar más de 2 horas.
- Peluquería y Veterinaria necesitan una dirección; Paseo necesita una duración.
- Los paseadores se buscan por **departamento** (Mendoza tiene 18).
- Una solicitud pasa por varios estados: el paseador acepta, el dueño confirma y recién entonces el servicio queda cerrado.
- Una solicitud solo puede involucrar mascotas del dueño que la hace.

**Motor de base de datos:** PostgreSQL 16. Todas las sentencias y resultados de este informe se ejecutaron de verdad sobre una base con el diseño y los datos que se muestran.

<div style="page-break-after: always;"></div>

## 1. Modelo conceptual

El modelo conceptual es una representación abstracta de los datos, **independiente del gestor de base de datos**: dice *qué* información se guarda y cómo se relaciona, no *cómo* se almacena. Se expresa con el **modelo entidad-relación (MER)**.

### 1.1 Conceptos del MER

| Concepto | Definición | Ejemplo en el caso de estudio |
|---|---|---|
| **Entidad** | Objeto del mundo real sobre el que se guardan datos. | Mascota, Usuario, Departamento |
| **Atributo** | Propiedad de una entidad. Puede ser *obligatorio* u *opcional*. | `nombre` (obligatorio), `raza` (opcional) |
| **Identificador** | Atributo (o conjunto) que distingue a cada ocurrencia de la entidad. | `id` |
| **Relación** | Asociación entre entidades. | Un Usuario *es dueño de* varias Mascotas |
| **Cardinalidad** | Cuántas ocurrencias de una entidad se asocian con las de otra: 1:1, 1:N, N:M. | Departamento (1) — (N) Usuario |
| **Participación** | Si toda ocurrencia debe participar de la relación (*total*, obligatoria) o puede no hacerlo (*parcial*, opcional). | Toda Mascota *debe* tener dueño; una Solicitud *puede* no tener paseador asignado. |
| **Entidad asociativa** | Entidad que nace de resolver una relación N:M y puede tener atributos propios. | SolicitudServicio |
| **Especialización** | Una entidad general agrupa tipos distintos mediante un atributo discriminador. | Usuario, con `rol` = dueño, paseador o administrador |

Para delimitar el modelo conviene partir de las preguntas que la base debe poder responder:

- ¿Quién usa el sistema y con qué rol? → **Usuario**
- ¿En qué departamento vive cada usuario y en cuál trabaja cada paseador? → **Departamento**
- ¿Qué datos profesionales tiene un paseador? → **PaseadorPerfil**
- ¿Qué mascotas tiene cada dueño? → **Mascota**
- ¿Qué servicios se ofrecen y qué datos exige cada uno? → **TipoServicio**
- ¿Quién pidió qué servicio, para qué mascota, a qué paseador y en qué estado está? → **SolicitudServicio**

### 1.2 Entidades y atributos

#### Departamento
Cada una de las 18 divisiones políticas de Mendoza. Es un **catálogo**: un conjunto pequeño y estable de valores de referencia.

| Atributo | Descripción |
|---|---|
| `id` (PK) | Identificador |
| `nombre` | Nombre del departamento (único) |

#### Usuario
Toda persona registrada. Es una **especialización por atributo**: una sola entidad con un atributo `rol` (`DUENO`, `PASEADOR` o `ADMIN`) en lugar de una tabla por tipo de persona, porque los datos de acceso y contacto son los mismos para todos.

| Atributo | Descripción |
|---|---|
| `id` (PK) | Identificador |
| `nombre`, `apellido` | Datos personales |
| `email` | Identificador de inicio de sesión (único) |
| `password_hash` | Contraseña almacenada como *hash*, nunca en texto plano |
| `telefono` | Contacto (opcional) |
| `rol` | `DUENO`, `PASEADOR` o `ADMIN` |
| `departamento_id` (FK) | **Domicilio** del usuario |
| `activo` | Permite dar de baja a un usuario sin borrarlo (baja lógica) |
| `created_at` | Fecha y hora de alta |

#### PaseadorPerfil
Datos que solo tienen los usuarios con rol `PASEADOR`. Se separa de `Usuario` para no llenar de columnas vacías (`NULL`) a quienes no son paseadores.

| Atributo | Descripción |
|---|---|
| `id` (PK) | Identificador |
| `usuario_id` (FK, único) | Usuario al que pertenece el perfil (relación 1 a 1) |
| `departamento_operativo_id` (FK) | **Zona donde trabaja** (puede diferir del domicilio) |
| `experiencia_anios` | Años de experiencia |
| `descripcion` | Presentación del paseador (opcional) |
| `disponible` | Si está recibiendo solicitudes |
| `created_at` | Fecha y hora de alta |

#### Mascota
Animal que pertenece a un dueño.

| Atributo | Descripción |
|---|---|
| `id` (PK) | Identificador |
| `dueno_id` (FK) | Usuario dueño |
| `nombre` | Nombre de la mascota |
| `especie` | `PERRO`, `GATO` u `OTRO` |
| `raza`, `edad_anios`, `observaciones` | Datos opcionales |
| `created_at` | Fecha y hora de alta |

#### TipoServicio
Catálogo de servicios. Además del nombre guarda **qué datos exige cada servicio** (`requiere_direccion`, `requiere_duracion`): la regla queda en los datos y no repartida en el código.

| Atributo | Descripción |
|---|---|
| `id` (PK) | Identificador |
| `codigo` | `PASEO`, `PELUQUERIA` o `VETERINARIA` (único) |
| `nombre` | Nombre para mostrar |
| `requiere_direccion` | Si la solicitud debe indicar una dirección |
| `requiere_duracion` | Si la solicitud debe indicar una duración |

#### SolicitudServicio
Registra el pedido de un dueño, para una mascota suya, a un paseador, con un tipo de servicio. Recorre una serie de **estados** (sección 5.3).

| Atributo | Descripción |
|---|---|
| `id` (PK) | Identificador |
| `dueno_id` (FK) | Usuario que solicita |
| `paseador_id` (FK, opcional) | Usuario que atiende; puede ser `NULL` |
| `mascota_id` (FK) | Mascota involucrada |
| `tipo_servicio_id` (FK) | Paseo, Peluquería o Veterinaria |
| `estado` | Estado actual de la solicitud |
| `duracion_horas` | Solo para Paseo (opcional) |
| `direccion` | Solo para Peluquería y Veterinaria (opcional) |
| `created_at` | Fecha y hora de creación |

### 1.3 Relaciones, cardinalidad y participación

```
Departamento (1) ──────── (N) Usuario              domicilio del usuario
Departamento (1) ──────── (N) PaseadorPerfil       zona operativa del paseador
Usuario      (1) ──────── (0..1) PaseadorPerfil    solo los usuarios PASEADOR tienen perfil
Usuario      (1) ──────── (N) Mascota              un dueño tiene varias mascotas
Usuario      (1) ──────── (N) SolicitudServicio    como dueño (dueno_id)
Usuario      (0..1) ───── (N) SolicitudServicio    como paseador (paseador_id)
Mascota      (1) ──────── (N) SolicitudServicio    una mascota participa de varias solicitudes
TipoServicio (1) ──────── (N) SolicitudServicio    cada solicitud es de un único tipo

Dueño (N) ──────── (N) Paseador       resuelta con SolicitudServicio
Mascota (N) ────── (N) TipoServicio   resuelta con SolicitudServicio
```

`SolicitudServicio` es una **entidad asociativa**: resuelve las relaciones N:M entre dueños y paseadores y entre mascotas y tipos de servicio, y además tiene atributos propios (`estado`, `duracion_horas`, `direccion`).

### 1.4 Decisiones de modelado

| Decisión | Concepto | Motivo |
|---|---|---|
| `PaseadorPerfil` separada de `Usuario` | Evitar atributos que no aplican a todas las ocurrencias | No llenar `Usuario` de columnas `NULL` para dueños y administradores. |
| Domicilio y zona operativa son dos relaciones distintas hacia `Departamento` | Dos relaciones entre las mismas entidades | Un paseador puede vivir en Capital y trabajar en Godoy Cruz. |
| `TipoServicio` como entidad y no como lista fija | Catálogo | Agregar un servicio es insertar una fila, sin modificar la estructura. |
| `paseador_id` opcional | Participación parcial | Una solicitud puede existir antes de que haya un paseador comprometido. |
| `Usuario` con atributo `rol` | Especialización por discriminador | Evita duplicar datos comunes en tres tablas. |

<div style="page-break-after: always;"></div>

## 2. Modelo relacional

El modelo relacional traduce el MER a **relaciones** (tablas). Es el modelo en que se apoyan los gestores como PostgreSQL, MySQL u Oracle.

### 2.1 Terminología

| Modelo relacional | En SQL | Ejemplo |
|---|---|---|
| Relación | Tabla | `mascotas` |
| Tupla | Fila | Una mascota concreta: *Firulais, PERRO, Labrador* |
| Atributo | Columna | `especie` |
| Dominio | Tipo de dato + restricciones | `especie` ∈ {`PERRO`, `GATO`, `OTRO`} |
| Grado | Cantidad de columnas | `mascotas` tiene 8 |
| Cardinalidad de la relación | Cantidad de filas | Varía con los datos |

**Tipos de claves:**

| Clave | Definición | Ejemplo |
|---|---|---|
| **Clave candidata** | Atributo(s) que identifican a una fila de forma única y mínima. | En `usuarios`: `id` y `email`. |
| **Clave primaria (PK)** | La candidata elegida como identificador principal. No admite `NULL` ni repetidos. | `usuarios.id` |
| **Clave alternativa** | Candidata que no fue elegida como primaria; se protege con `UNIQUE`. | `usuarios.email`, `tipos_servicio.codigo` |
| **Clave foránea (FK)** | Atributo que referencia la clave primaria de otra tabla y asegura que el valor exista allí. | `mascotas.dueno_id` → `usuarios.id` |
| **Clave sustituta (surrogate)** | Identificador artificial, sin significado de negocio, generado por la base. | Todos los `id` (`BIGSERIAL`) |
| **Clave natural** | Identificador con significado propio en el dominio. | `tipos_servicio.codigo` (`'PASEO'`) |

Se eligieron claves sustitutas como primarias porque los datos naturales pueden cambiar (un email, un nombre) y una clave primaria debe ser estable: si cambia, hay que cambiarla también en todas las filas que la referencian.

### 2.2 Reglas de traducción del MER al modelo relacional

| Elemento del MER | Cómo se implementa | Dónde aparece |
|---|---|---|
| Entidad | Una tabla con su clave primaria | las 6 tablas |
| Relación 1:N | Clave foránea en la tabla del lado "N" | `mascotas.dueno_id`, `usuarios.departamento_id` |
| Relación 1:1 | Clave foránea con restricción `UNIQUE` | `paseador_perfiles.usuario_id` |
| Participación parcial | Clave foránea que admite `NULL` | `solicitudes_servicio.paseador_id` |
| Relación N:M | Tabla asociativa con claves foráneas hacia ambas entidades | `solicitudes_servicio` |
| Atributo obligatorio / opcional | `NOT NULL` / admite `NULL` | `nombre` / `raza` |

### 2.3 Diagrama entidad-relación

```mermaid
erDiagram
    departamentos ||--o{ usuarios : "domicilio"
    departamentos ||--o{ paseador_perfiles : "zona operativa"
    usuarios ||--o| paseador_perfiles : "tiene perfil"
    usuarios ||--o{ mascotas : "es dueño de"
    usuarios ||--o{ solicitudes_servicio : "solicita (dueno_id)"
    usuarios |o--o{ solicitudes_servicio : "atiende (paseador_id)"
    mascotas ||--o{ solicitudes_servicio : "participa en"
    tipos_servicio ||--o{ solicitudes_servicio : "clasifica"

    departamentos {
        bigint id PK
        varchar nombre UK
    }
    usuarios {
        bigint id PK
        varchar nombre
        varchar apellido
        varchar email UK
        varchar password_hash
        varchar telefono
        varchar rol
        bigint departamento_id FK
        boolean activo
        timestamp created_at
    }
    paseador_perfiles {
        bigint id PK
        bigint usuario_id FK, UK
        bigint departamento_operativo_id FK
        integer experiencia_anios
        text descripcion
        boolean disponible
        timestamp created_at
    }
    mascotas {
        bigint id PK
        bigint dueno_id FK
        varchar nombre
        varchar especie
        varchar raza
        integer edad_anios
        text observaciones
        timestamp created_at
    }
    tipos_servicio {
        bigint id PK
        varchar codigo UK
        varchar nombre
        boolean requiere_direccion
        boolean requiere_duracion
    }
    solicitudes_servicio {
        bigint id PK
        bigint dueno_id FK
        bigint paseador_id FK
        bigint mascota_id FK
        bigint tipo_servicio_id FK
        varchar estado
        numeric duracion_horas
        varchar direccion
        timestamp created_at
    }
```

### 2.4 Código para dbdiagram.io

El mismo modelo en DBML, para pegarlo en [dbdiagram.io](https://dbdiagram.io) y generar el diagrama visual:

```dbml
Table departamentos {
  id bigint [pk, increment]
  nombre varchar(50) [not null, unique]
}

Table usuarios {
  id bigint [pk, increment]
  nombre varchar(80) [not null]
  apellido varchar(80) [not null]
  email varchar(160) [not null, unique]
  password_hash varchar(255) [not null]
  telefono varchar(40)
  rol varchar(20) [not null, note: 'DUENO, PASEADOR, ADMIN']
  departamento_id bigint [not null, note: 'domicilio']
  activo boolean [not null, default: true]
  created_at timestamp [not null, default: `now()`]
}

Table paseador_perfiles {
  id bigint [pk, increment]
  usuario_id bigint [not null, unique, note: 'relación 1 a 1 con usuarios PASEADOR']
  departamento_operativo_id bigint [not null, note: 'zona donde trabaja']
  experiencia_anios integer [not null, default: 0]
  descripcion text
  disponible boolean [not null, default: true]
  created_at timestamp [not null, default: `now()`]
}

Table mascotas {
  id bigint [pk, increment]
  dueno_id bigint [not null]
  nombre varchar(80) [not null]
  especie varchar(20) [not null, note: 'PERRO, GATO, OTRO']
  raza varchar(80)
  edad_anios integer
  observaciones text
  created_at timestamp [not null, default: `now()`]
}

Table tipos_servicio {
  id bigint [pk, increment]
  codigo varchar(20) [not null, unique, note: 'PASEO, PELUQUERIA, VETERINARIA']
  nombre varchar(60) [not null]
  requiere_direccion boolean [not null, default: false]
  requiere_duracion boolean [not null, default: false]
}

Table solicitudes_servicio {
  id bigint [pk, increment]
  dueno_id bigint [not null]
  paseador_id bigint [note: 'NULL si todavía no hay paseador asignado']
  mascota_id bigint [not null]
  tipo_servicio_id bigint [not null]
  estado varchar(30) [not null, default: 'PENDIENTE_PASEADOR']
  duracion_horas numeric(3,1) [note: 'solo Paseo, máximo 2.0']
  direccion varchar(200) [note: 'solo Peluquería y Veterinaria']
  created_at timestamp [not null, default: `now()`]
}

Ref: usuarios.departamento_id > departamentos.id
Ref: paseador_perfiles.usuario_id - usuarios.id
Ref: paseador_perfiles.departamento_operativo_id > departamentos.id
Ref: mascotas.dueno_id > usuarios.id
Ref: solicitudes_servicio.dueno_id > usuarios.id
Ref: solicitudes_servicio.paseador_id > usuarios.id
Ref: solicitudes_servicio.mascota_id > mascotas.id
Ref: solicitudes_servicio.tipo_servicio_id > tipos_servicio.id
```

**Link del diagrama en dbdiagram.io:** [https://dbdiagram.io/d/6aa9d424fe722b4a39fed9b2](https://dbdiagram.io/d/6aa9d424fe722b4a39fed9b2)

### 2.5 Normalización

La **normalización** es el proceso de organizar las tablas para eliminar la redundancia y evitar tres tipos de anomalías: de **inserción** (no poder registrar un dato sin otro), de **actualización** (tener que cambiar el mismo dato en muchas filas) y de **borrado** (perder un dato al borrar otro).

| Forma normal | Condición | Cómo se cumple |
|---|---|---|
| **1FN** | Atributos atómicos, sin listas ni grupos repetidos. | Nombre y apellido van en columnas separadas. Las mascotas de un dueño no se guardan en una lista dentro de `usuarios`: son filas de `mascotas`. |
| **2FN** | Sin dependencias parciales de la clave. | Todas las claves primarias son simples (`id`), por lo que ningún atributo puede depender de "una parte" de la clave. |
| **3FN** | Sin dependencias transitivas entre atributos no clave. | El nombre del departamento vive solo en `departamentos`; los datos del servicio (nombre, `requiere_*`) solo en `tipos_servicio`. `solicitudes_servicio` guarda únicamente claves foráneas hacia ellos, no copias. |

**Ejemplo de lo que se evita.** Si `solicitudes_servicio` guardara el *nombre* del tipo de servicio en lugar de su clave, corregir un error de tipeo ("Peluquería" / "Peluqueria") obligaría a modificar cada solicitud (anomalía de actualización). Con la clave foránea, el nombre se corrige **una sola vez** en `tipos_servicio`.

`duracion_horas` y `direccion` admiten `NULL` porque dependen del tipo de servicio (un Paseo no tiene dirección, una Veterinaria no tiene duración): son atributos opcionales, no redundancia.

<div style="page-break-after: always;"></div>

## 3. Diseño físico en PostgreSQL

El **diseño físico** convierte el modelo relacional en sentencias SQL concretas para un gestor determinado: tipos de datos, restricciones e índices.

### 3.1 Sublenguajes de SQL

| Sublenguaje | Para qué sirve | Sentencias | Dónde aparece en este informe |
|---|---|---|---|
| **DDL** (definición) | Crear y modificar la estructura | `CREATE`, `ALTER`, `DROP` | Sección 3.3 |
| **DML** (manipulación) | Modificar los datos | `INSERT`, `UPDATE`, `DELETE` | Secciones 4, 5 y 8 |
| **DQL** (consulta) | Leer datos | `SELECT` | Secciones 6 y 7 |
| **TCL** (transacciones) | Agrupar operaciones | `BEGIN`, `COMMIT`, `ROLLBACK` | Sección 5 |

### 3.2 Tipos de datos elegidos

| Tipo | Uso | Por qué |
|---|---|---|
| `BIGSERIAL` | Todas las claves primarias | Entero de 64 bits con secuencia automática (equivale a `AUTO_INCREMENT` de MySQL). No se agota y la base genera el valor. |
| `VARCHAR(n)` | Nombres, email, códigos, estados | Texto con tope de longitud; el tope también es una validación. |
| `TEXT` | `descripcion`, `observaciones` | Texto libre sin tope razonable. |
| `INTEGER` | `edad_anios`, `experiencia_anios` | Cantidades enteras pequeñas. |
| `NUMERIC(3,1)` | `duracion_horas` | Decimal **exacto** (3 dígitos, 1 decimal: de 0,0 a 99,9). Un `FLOAT` es aproximado y puede introducir errores de redondeo, inaceptables al comparar contra un tope de 2,0 horas. |
| `BOOLEAN` | `activo`, `disponible`, `requiere_*` | Valores verdadero/falso. |
| `TIMESTAMP DEFAULT NOW()` | `created_at` | Fecha y hora de alta, cargada por la base si no se indica. |

### 3.3 Código de creación de las tablas (DDL)

Las tablas se crean en un orden determinado: una clave foránea solo puede referenciar a una tabla que **ya existe**, por eso primero van los catálogos y las tablas "padre" (`departamentos`, `usuarios`, `tipos_servicio`) y al final las que dependen de ellas (`solicitudes_servicio`).

```sql
-- Catálogo de departamentos (con sus 18 valores)
CREATE TABLE departamentos (
    id   BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO departamentos (nombre) VALUES
    ('Capital'), ('General Alvear'), ('Godoy Cruz'), ('Guaymallén'),
    ('Junín'), ('La Paz'), ('Las Heras'), ('Lavalle'), ('Luján de Cuyo'),
    ('Maipú'), ('Malargüe'), ('Rivadavia'), ('San Carlos'), ('San Martín'),
    ('San Rafael'), ('Santa Rosa'), ('Tunuyán'), ('Tupungato');

-- Usuarios (domicilio -> departamentos)
CREATE TABLE usuarios (
    id               BIGSERIAL    PRIMARY KEY,
    nombre           VARCHAR(80)  NOT NULL,
    apellido         VARCHAR(80)  NOT NULL,
    email            VARCHAR(160) NOT NULL UNIQUE,
    password_hash    VARCHAR(255) NOT NULL,
    telefono         VARCHAR(40),
    rol              VARCHAR(20)  NOT NULL,
    departamento_id  BIGINT       NOT NULL REFERENCES departamentos(id),
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_usuarios_rol CHECK (rol IN ('DUENO', 'PASEADOR', 'ADMIN'))
);

-- Índices únicos funcionales: evitan valores que solo difieren en mayúsculas (ver sección 5.2)
CREATE UNIQUE INDEX uq_usuarios_email_lower ON usuarios (lower(email));
CREATE UNIQUE INDEX uq_departamentos_nombre_lower ON departamentos (lower(nombre));

-- Catálogo de tipos de servicio
CREATE TABLE tipos_servicio (
    id                  BIGSERIAL   PRIMARY KEY,
    codigo              VARCHAR(20) NOT NULL UNIQUE,
    nombre              VARCHAR(60) NOT NULL,
    requiere_direccion  BOOLEAN     NOT NULL DEFAULT FALSE,
    requiere_duracion   BOOLEAN     NOT NULL DEFAULT FALSE
);

INSERT INTO tipos_servicio (codigo, nombre, requiere_direccion, requiere_duracion) VALUES
    ('PASEO',       'Paseo',       FALSE, TRUE),
    ('PELUQUERIA',  'Peluquería',  TRUE,  FALSE),
    ('VETERINARIA', 'Veterinaria', TRUE,  FALSE);

-- Perfil del paseador (1 a 1 con usuarios)
CREATE TABLE paseador_perfiles (
    id                          BIGSERIAL PRIMARY KEY,
    usuario_id                  BIGINT    NOT NULL UNIQUE REFERENCES usuarios(id),
    departamento_operativo_id   BIGINT    NOT NULL REFERENCES departamentos(id),
    experiencia_anios           INTEGER   NOT NULL DEFAULT 0,
    descripcion                 TEXT,
    disponible                  BOOLEAN   NOT NULL DEFAULT TRUE,
    created_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_paseador_perfiles_experiencia CHECK (experiencia_anios >= 0)
);

CREATE INDEX idx_paseador_perfiles_departamento ON paseador_perfiles (departamento_operativo_id, disponible);

-- Mascotas (pertenecen a un dueño)
CREATE TABLE mascotas (
    id              BIGSERIAL   PRIMARY KEY,
    dueno_id        BIGINT      NOT NULL REFERENCES usuarios(id),
    nombre          VARCHAR(80) NOT NULL,
    especie         VARCHAR(20) NOT NULL,
    raza            VARCHAR(80),
    edad_anios      INTEGER,
    observaciones   TEXT,
    created_at      TIMESTAMP   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_mascotas_especie CHECK (especie IN ('PERRO', 'GATO', 'OTRO')),
    CONSTRAINT chk_mascotas_edad_anios CHECK (edad_anios IS NULL OR edad_anios >= 0)
);

CREATE INDEX idx_mascotas_dueno ON mascotas (dueno_id);

-- Solicitudes de servicio (entidad asociativa)
CREATE TABLE solicitudes_servicio (
    id                  BIGSERIAL     PRIMARY KEY,
    dueno_id            BIGINT        NOT NULL REFERENCES usuarios(id),
    paseador_id         BIGINT        REFERENCES usuarios(id),
    mascota_id          BIGINT        NOT NULL REFERENCES mascotas(id),
    tipo_servicio_id    BIGINT        NOT NULL REFERENCES tipos_servicio(id),
    estado              VARCHAR(30)   NOT NULL DEFAULT 'PENDIENTE_PASEADOR',
    duracion_horas      NUMERIC(3,1),
    direccion           VARCHAR(200),
    created_at          TIMESTAMP     NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_solicitudes_estado CHECK (estado IN (
        'PENDIENTE_PASEADOR', 'ACEPTADO_PASEADOR', 'CONFIRMADO_DUENO',
        'EN_CURSO', 'FINALIZADO', 'CANCELADO'
    )),
    -- Un paseo no puede superar las 2 horas.
    CONSTRAINT chk_solicitudes_duracion_maxima CHECK (duracion_horas IS NULL OR (duracion_horas > 0 AND duracion_horas <= 2.0))
);

CREATE INDEX idx_solicitudes_dueno ON solicitudes_servicio (dueno_id);
CREATE INDEX idx_solicitudes_paseador ON solicitudes_servicio (paseador_id);
```

### 3.4 Índices

Un **índice** es una estructura auxiliar (en PostgreSQL, por defecto un árbol B) que permite encontrar filas sin recorrer toda la tabla, igual que el índice alfabético de un libro. Acelera las lecturas, pero ocupa espacio y vuelve más lentas las escrituras, porque hay que actualizarlo en cada `INSERT`, `UPDATE` o `DELETE`. Por eso se crean solo donde hay consultas frecuentes.

PostgreSQL crea automáticamente un índice por cada `PRIMARY KEY` y cada `UNIQUE`, pero **no** por las claves foráneas. Se agregaron estos:

| Índice | Columnas | Consulta que acelera |
|---|---|---|
| `idx_paseador_perfiles_departamento` | `(departamento_operativo_id, disponible)` | Buscar paseadores de un departamento que estén disponibles. Es un índice **compuesto**: el orden de las columnas importa. |
| `idx_mascotas_dueno` | `dueno_id` | Mascotas de un dueño. |
| `idx_solicitudes_dueno` | `dueno_id` | Solicitudes de un dueño. |
| `idx_solicitudes_paseador` | `paseador_id` | Solicitudes recibidas por un paseador. |
| `uq_usuarios_email_lower`, `uq_departamentos_nombre_lower` | `lower(email)`, `lower(nombre)` | Índices únicos **funcionales** (sección 5.2). |

### 3.5 Resumen de restricciones

El diseño aplica los tres grupos de restricciones de integridad del modelo relacional. En la sección 5 se explica cada una con pruebas que se ejecutan contra la base.

**Integridad de entidad** — todas las tablas tienen `PRIMARY KEY` sobre una columna `id BIGSERIAL`:

| Tabla | Clave primaria | Justificación |
|---|---|---|
| `departamentos` | `id` | Identifica cada departamento sin depender del nombre. |
| `usuarios` | `id` | Identificador estable: el email puede cambiar, el `id` no. |
| `tipos_servicio` | `id` | Las solicitudes referencian al tipo por `id`; `codigo` queda como clave alternativa (`UNIQUE`). |
| `paseador_perfiles` | `id` | Clave propia; `usuario_id` es `UNIQUE` para garantizar el 1 a 1. |
| `mascotas` | `id` | Dos mascotas pueden llamarse igual: el nombre no identifica. |
| `solicitudes_servicio` | `id` | Una misma mascota puede tener muchas solicitudes parecidas en distintas fechas. |

**Integridad referencial** — 8 claves foráneas:

| Restricción (FK) | Columna | Referencia | ¿Admite `NULL`? |
|---|---|---|---|
| `usuarios_departamento_id_fkey` | `usuarios.departamento_id` | `departamentos(id)` | No |
| `paseador_perfiles_usuario_id_fkey` | `paseador_perfiles.usuario_id` | `usuarios(id)` | No (y `UNIQUE`) |
| `paseador_perfiles_departamento_operativo_id_fkey` | `paseador_perfiles.departamento_operativo_id` | `departamentos(id)` | No |
| `mascotas_dueno_id_fkey` | `mascotas.dueno_id` | `usuarios(id)` | No |
| `solicitudes_servicio_dueno_id_fkey` | `solicitudes_servicio.dueno_id` | `usuarios(id)` | No |
| `solicitudes_servicio_paseador_id_fkey` | `solicitudes_servicio.paseador_id` | `usuarios(id)` | **Sí** |
| `solicitudes_servicio_mascota_id_fkey` | `solicitudes_servicio.mascota_id` | `mascotas(id)` | No |
| `solicitudes_servicio_tipo_servicio_id_fkey` | `solicitudes_servicio.tipo_servicio_id` | `tipos_servicio(id)` | No |

**Integridad de dominio** — 6 `CHECK`, 6 `UNIQUE` (4 de columna y 2 índices funcionales), `NOT NULL` y `DEFAULT` según la columna:

| Tabla | `CHECK` |
|---|---|
| `usuarios` | `chk_usuarios_rol`: `rol IN ('DUENO','PASEADOR','ADMIN')` |
| `paseador_perfiles` | `chk_paseador_perfiles_experiencia`: `experiencia_anios >= 0` |
| `mascotas` | `chk_mascotas_especie`: `especie IN ('PERRO','GATO','OTRO')` |
| `mascotas` | `chk_mascotas_edad_anios`: `edad_anios IS NULL OR edad_anios >= 0` |
| `solicitudes_servicio` | `chk_solicitudes_estado`: `estado IN (` los 6 estados `)` |
| `solicitudes_servicio` | `chk_solicitudes_duracion_maxima`: `duracion_horas IS NULL OR (duracion_horas > 0 AND duracion_horas <= 2.0)` |

<div style="page-break-after: always;"></div>

## 4. Carga de datos de muestra

**Inserts generados con IA** (Claude, de Anthropic) a partir del esquema anterior, y **ejecutados y verificados contra una base PostgreSQL 16** recién creada: todas las sentencias se aceptan sin violar ninguna restricción.

Criterios de la muestra:

- Los 18 departamentos y los 3 tipos de servicio **ya existen** (los carga el código de creación); la muestra no los repite.
- Se cargan **40 registros nuevos**: 12 usuarios, 5 perfiles de paseador, 9 mascotas y 14 solicitudes.
- Los datos son ficticios: los emails usan el dominio reservado `example.com` y el `password_hash` es un texto inventado.
- Se respetan las reglas del dominio: cada solicitud usa una mascota **del mismo dueño**; las de Peluquería y Veterinaria llevan dirección y las de Paseo llevan duración.
- Hay solicitudes en todos los estados, para poder consultar y agrupar por estado.
- Hay casos límite a propósito, útiles para las consultas: un paseo de exactamente 2,0 horas, un paseador no disponible, un paseador sin solicitudes, un dueño sin solicitudes y una mascota sin edad (`NULL`).

```sql
-- Usuarios (1 admin, 5 dueños, 5 paseadores y 1 dueño más para la prueba de baja lógica)
INSERT INTO usuarios (nombre, apellido, email, password_hash, telefono, rol, departamento_id) VALUES
    ('Admin',     'Demo',      'admin.demo@example.com',      '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', NULL,         'ADMIN',     1),
    ('Juan',      'Pérez',     'juan.perez@example.com',      '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2614111111', 'DUENO',     1),
    ('María',     'Gómez',     'maria.gomez@example.com',     '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2614222222', 'DUENO',     3),
    ('Carlos',    'López',     'carlos.lopez@example.com',    '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2614333333', 'DUENO',     4),
    ('Ana',       'Martínez',  'ana.martinez@example.com',    '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2614444444', 'DUENO',     9),
    ('Lucas',     'Rodríguez', 'lucas.rodriguez@example.com', '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2614555555', 'DUENO',    10),
    ('Sofía',     'Fernández', 'sofia.fernandez@example.com', '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2615111111', 'PASEADOR',  1),
    ('Diego',     'Torres',    'diego.torres@example.com',    '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2615222222', 'PASEADOR',  4),
    ('Valentina', 'Ruiz',      'valentina.ruiz@example.com',  '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2615333333', 'PASEADOR',  7),
    ('Martín',    'Sosa',      'martin.sosa@example.com',     '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2615444444', 'PASEADOR',  9),
    ('Camila',    'Vega',      'camila.vega@example.com',     '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2625555555', 'PASEADOR', 17),
    ('Roberto',   'Díaz',      'roberto.diaz@example.com',    '$2a$10$hashFicticioQueNoSirveParaIniciarSesion0000000000000', '2614666666', 'DUENO',     2);

-- Perfiles de paseador (relación 1 a 1 con los usuarios de rol PASEADOR: ids 7 a 11)
INSERT INTO paseador_perfiles (usuario_id, departamento_operativo_id, experiencia_anios, descripcion, disponible) VALUES
    (7,  3,  5, 'Paseos de perros grandes en Godoy Cruz', TRUE),
    (8,  4,  2, 'Paseos y traslados a veterinarias',      TRUE),
    (9,  7,  8, 'Experiencia con perros y gatos',         TRUE),
    (10, 9,  1, 'Paseos por la zona de Luján de Cuyo',    FALSE),
    (11, 17, 0, NULL,                                     TRUE);

-- Mascotas (cada una pertenece a un dueño: usuarios 2 a 6)
INSERT INTO mascotas (dueno_id, nombre, especie, raza, edad_anios, observaciones) VALUES
    (2, 'Firulais', 'PERRO', 'Labrador',       5,    'Muy activo, necesita correa'),
    (2, 'Luna',     'GATO',  'Siamés',         3,    NULL),
    (3, 'Toby',     'PERRO', 'Caniche',        2,    'Le teme a los petardos'),
    (3, 'Mishi',    'GATO',  'Común europeo',  7,    NULL),
    (4, 'Rocky',    'PERRO', 'Bulldog',        4,    'No debe correr con calor'),
    (5, 'Kiwi',     'OTRO',  'Conejo enano',   1,    NULL),
    (5, 'Bruno',    'PERRO', 'Ovejero alemán', 6,    NULL),
    (6, 'Coco',     'PERRO', 'Beagle',         3,    NULL),
    (6, 'Nala',     'GATO',  'Persa',          NULL, 'Edad desconocida (adoptada)');

-- Solicitudes de servicio (tipos: 1 = PASEO, 2 = PELUQUERIA, 3 = VETERINARIA)
INSERT INTO solicitudes_servicio (dueno_id, paseador_id, mascota_id, tipo_servicio_id, estado, duracion_horas, direccion, created_at) VALUES
    (2,  7, 1, 1, 'FINALIZADO',         1.0,  NULL,                            '2026-09-14 09:30'),
    (2,  7, 1, 1, 'FINALIZADO',         1.5,  NULL,                            '2026-09-21 10:00'),
    (2,  8, 2, 3, 'CONFIRMADO_DUENO',   NULL, 'Av. Las Heras 540, Capital',    '2026-09-24 15:45'),
    (3,  7, 3, 1, 'FINALIZADO',         2.0,  NULL,                            '2026-09-17 18:00'),
    (3,  7, 4, 2, 'ACEPTADO_PASEADOR',  NULL, 'Mitre 320, Godoy Cruz',         '2026-09-28 11:20'),
    (3,  8, 3, 1, 'PENDIENTE_PASEADOR', 1.0,  NULL,                            '2026-10-02 08:15'),
    (4,  8, 5, 1, 'EN_CURSO',           1.5,  NULL,                            '2026-10-03 17:30'),
    (4,  8, 5, 3, 'FINALIZADO',         NULL, 'Belgrano 1450, Guaymallén',     '2026-09-19 12:00'),
    (4,  9, 5, 1, 'CANCELADO',          0.5,  NULL,                            '2026-09-22 16:10'),
    (5, 10, 7, 1, 'FINALIZADO',         1.0,  NULL,                            '2026-09-15 07:45'),
    (5, 10, 6, 3, 'CANCELADO',          NULL, 'Ruta 7 km 1045, Luján de Cuyo', '2026-09-26 14:30'),
    (5,  9, 7, 1, 'CONFIRMADO_DUENO',   1.0,  NULL,                            '2026-10-01 19:00'),
    (6,  9, 8, 1, 'FINALIZADO',         2.0,  NULL,                            '2026-09-18 10:30'),
    (6,  9, 9, 2, 'PENDIENTE_PASEADOR', NULL, 'San Juan 780, Maipú',           '2026-10-03 09:10');
```

> Este script supone una base **recién creada** con el código de la sección 3.3, porque los `id` de usuarios, mascotas y tipos de servicio salen de las secuencias.

Verificación de la carga — cantidad de filas por tabla:

```sql
SELECT 'departamentos'        AS tabla, COUNT(*) AS filas FROM departamentos
UNION ALL SELECT 'tipos_servicio',        COUNT(*) FROM tipos_servicio
UNION ALL SELECT 'usuarios',              COUNT(*) FROM usuarios
UNION ALL SELECT 'paseador_perfiles',     COUNT(*) FROM paseador_perfiles
UNION ALL SELECT 'mascotas',              COUNT(*) FROM mascotas
UNION ALL SELECT 'solicitudes_servicio',  COUNT(*) FROM solicitudes_servicio;
```

**Resultado:**

| tabla | filas |
|---|---:|
| departamentos | 18 |
| tipos_servicio | 3 |
| usuarios | 12 |
| paseador_perfiles | 5 |
| mascotas | 9 |
| solicitudes_servicio | 14 |

<div style="page-break-after: always;"></div>

## 5. Actividades a desplegar

Las pruebas de esta sección son **reales**: cada sentencia se ejecutó contra la base cargada en la sección 4 y debajo se muestra el mensaje exacto con el que PostgreSQL responde.

### 5.1 Restricciones `ON DELETE` y `ON UPDATE`

Una clave foránea (FK) obliga a que cada valor de la tabla hija exista en la tabla padre. Es la **integridad referencial**. `ON DELETE` y `ON UPDATE` definen **qué hace la base cuando alguien intenta borrar o modificar una fila del padre que todavía tiene hijos**:

| Acción | Qué ocurre con las filas hijas | ¿Se usa acá? |
|---|---|---|
| `NO ACTION` (por defecto) | La operación se rechaza si hay hijos; se verifica al final de la sentencia. | **Sí, en las 8 FK** |
| `RESTRICT` | La operación se rechaza de inmediato. En la práctica se comporta igual que `NO ACTION`. | Equivalente |
| `CASCADE` | El cambio se propaga: al borrar el padre se borran los hijos; al cambiar su clave, se actualiza en los hijos. | No |
| `SET NULL` | La FK de los hijos pasa a `NULL` (solo posible si la columna admite `NULL`). | No |
| `SET DEFAULT` | La FK de los hijos toma su valor por defecto. | No |

En el código de creación (sección 3.3) no se escribió ninguna de estas cláusulas, por lo que **PostgreSQL aplica `NO ACTION` en `ON DELETE` y en `ON UPDATE`** (puede verificarse en la tabla del sistema `pg_constraint`: las columnas `confdeltype` y `confupdtype` valen `a` para las 8 claves). Es un comportamiento coherente con el resto del diseño, por estas razones:

- **`ON DELETE`: no se usa `CASCADE`.** Si borrar un usuario arrastrara a sus mascotas y solicitudes, se perdería el historial de otras personas (el paseador que atendió esas solicitudes dejaría de verlas). Para "eliminar" un usuario se usa la baja lógica (sección 8) y la FK protege al resto de los datos.
- **`ON DELETE SET NULL` no se usa** aunque `paseador_id` admite `NULL`: una solicitud que de repente pierde a su paseador sin que nadie lo decida quedaría en un estado incoherente.
- **`ON UPDATE` no aporta:** las claves primarias son `BIGSERIAL` generadas por la base y nunca se modifican, así que no hay un caso real en que cambie la clave de un padre. (`ON UPDATE CASCADE` tendría sentido con claves naturales que pueden cambiar.)

**Prueba 1 — borrar un departamento que tiene usuarios:**

```sql
DELETE FROM departamentos WHERE id = 3;
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  update or delete on table "departamentos" violates foreign key constraint "usuarios_departamento_id_fkey" on table "usuarios"
DETAIL:  Key (id)=(3) is still referenced from table "usuarios".
```

**Prueba 2 — borrar un usuario que tiene mascotas y solicitudes:**

```sql
DELETE FROM usuarios WHERE id = 2;
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  update or delete on table "usuarios" violates foreign key constraint "mascotas_dueno_id_fkey" on table "mascotas"
DETAIL:  Key (id)=(2) is still referenced from table "mascotas".
```

**Prueba 3 — `ON UPDATE`: cambiar el `id` de un departamento referenciado:**

```sql
UPDATE departamentos SET id = 100 WHERE id = 3;
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  update or delete on table "departamentos" violates foreign key constraint "usuarios_departamento_id_fkey" on table "usuarios"
DETAIL:  Key (id)=(3) is still referenced from table "usuarios".
```

**Prueba 4 — la restricción solo bloquea cuando hay hijos.** Tupungato (id 18) no tiene usuarios ni paseadores, así que se puede borrar. Se hace dentro de una **transacción** y se revierte para no alterar los datos. Una transacción agrupa sentencias que se confirman todas juntas (`COMMIT`) o se deshacen todas juntas (`ROLLBACK`): es la **atomicidad**, la "A" de las propiedades ACID.

```sql
BEGIN;
DELETE FROM departamentos WHERE id = 18;
SELECT COUNT(*) AS departamentos_dentro_de_la_transaccion FROM departamentos;
ROLLBACK;
SELECT COUNT(*) AS departamentos_despues_del_rollback FROM departamentos;
```

**Resultado:**

```text
BEGIN
DELETE 1
 departamentos_dentro_de_la_transaccion
----------------------------------------
                                     17
(1 row)
ROLLBACK
 departamentos_despues_del_rollback
------------------------------------
                                 18
(1 row)
```

**Prueba 5 — insertar una solicitud con una mascota que no existe** (la FK también protege la inserción):

```sql
INSERT INTO solicitudes_servicio (dueno_id, paseador_id, mascota_id, tipo_servicio_id)
VALUES (2, 7, 999, 1);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  insert or update on table "solicitudes_servicio" violates foreign key constraint "solicitudes_servicio_mascota_id_fkey"
DETAIL:  Key (mascota_id)=(999) is not present in table "mascotas".
```

### 5.2 Restricciones `CHECK`, `UNIQUE`, `NOT NULL` y `DEFAULT`

Son las restricciones de **dominio**: definen qué valores puede tomar cada columna.

#### `CHECK`: la regla vive en la base

Un `CHECK` es una condición que **toda fila** debe cumplir, sea cual sea el programa o la persona que inserte o modifique los datos. Es la última barrera: protege también ante un error de la aplicación o una carga manual.

| Restricción | Regla | Por qué |
|---|---|---|
| `chk_usuarios_rol` | `rol` ∈ {`DUENO`, `PASEADOR`, `ADMIN`} | Solo existen tres roles. |
| `chk_mascotas_especie` | `especie` ∈ {`PERRO`, `GATO`, `OTRO`} | Dominio cerrado de especies. |
| `chk_mascotas_edad_anios` | `edad_anios` es `NULL` o ≥ 0 | La edad es opcional, pero no puede ser negativa. |
| `chk_paseador_perfiles_experiencia` | `experiencia_anios` ≥ 0 | No existe experiencia negativa. |
| `chk_solicitudes_estado` | `estado` ∈ los 6 estados de la solicitud | Impide estados inventados (ver 5.3). |
| `chk_solicitudes_duracion_maxima` | `duracion_horas` es `NULL` o `0 < duración ≤ 2.0` | Un paseo no puede superar las 2 horas. |

> En SQL, un `CHECK` se considera cumplido cuando la condición da verdadero **o desconocido (`NULL`)**. Por eso `edad_anios >= 0` ya aceptaría `NULL`; escribir `IS NULL OR ...` deja explícita la intención de que la columna es opcional.

**Prueba — paseo de 3 horas (supera el tope):**

```sql
INSERT INTO solicitudes_servicio (dueno_id, paseador_id, mascota_id, tipo_servicio_id, duracion_horas)
VALUES (2, 7, 1, 1, 3.0);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  new row for relation "solicitudes_servicio" violates check constraint "chk_solicitudes_duracion_maxima"
```

**Prueba — duración cero:**

```sql
INSERT INTO solicitudes_servicio (dueno_id, paseador_id, mascota_id, tipo_servicio_id, duracion_horas)
VALUES (2, 7, 1, 1, 0);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  new row for relation "solicitudes_servicio" violates check constraint "chk_solicitudes_duracion_maxima"
```

**Prueba — estado que no existe:**

```sql
UPDATE solicitudes_servicio SET estado = 'APROBADO' WHERE id = 6;
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  new row for relation "solicitudes_servicio" violates check constraint "chk_solicitudes_estado"
```

**Prueba — especie fuera del dominio:**

```sql
INSERT INTO mascotas (dueno_id, nombre, especie) VALUES (2, 'Pepe', 'LORO');
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  new row for relation "mascotas" violates check constraint "chk_mascotas_especie"
```

**Prueba — edad negativa:**

```sql
INSERT INTO mascotas (dueno_id, nombre, especie, edad_anios) VALUES (2, 'Pepe', 'PERRO', -1);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  new row for relation "mascotas" violates check constraint "chk_mascotas_edad_anios"
```

**Prueba — rol inexistente:**

```sql
INSERT INTO usuarios (nombre, apellido, email, password_hash, rol, departamento_id)
VALUES ('Test', 'Rol', 'rol.invalido@example.com', 'x', 'SUPERUSUARIO', 1);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  new row for relation "usuarios" violates check constraint "chk_usuarios_rol"
```

#### `UNIQUE`: no puede haber dos filas iguales en esa columna

Un `UNIQUE` protege a una **clave alternativa** (sección 2.1). A diferencia de la clave primaria, admite `NULL` y puede haber varias por tabla.

| Restricción | Columna | Para qué sirve |
|---|---|---|
| `departamentos_nombre_key` | `departamentos.nombre` | No repetir departamentos. |
| `usuarios_email_key` | `usuarios.email` | El email es el identificador de inicio de sesión. |
| `tipos_servicio_codigo_key` | `tipos_servicio.codigo` | `codigo` es una clave natural: permite buscar el tipo por `'PASEO'` y, como es único, esa búsqueda devuelve a lo sumo una fila (se aprovecha en la sección 7). |
| `paseador_perfiles_usuario_id_key` | `paseador_perfiles.usuario_id` | Convierte la FK en una relación **1 a 1**: un usuario no puede tener dos perfiles. |
| `uq_usuarios_email_lower` | `lower(email)` | Índice único **funcional**: `Juan@x.com` y `juan@x.com` no pueden coexistir. |
| `uq_departamentos_nombre_lower` | `lower(nombre)` | Ídem para departamentos. |

Un `UNIQUE` común distingue mayúsculas de minúsculas. Los índices sobre `lower(...)` (sección 3.3) hacen que dos textos que solo difieren en las mayúsculas se consideren iguales.

**Prueba — dos perfiles para el mismo paseador (rompe el 1 a 1):**

```sql
INSERT INTO paseador_perfiles (usuario_id, departamento_operativo_id) VALUES (7, 1);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  duplicate key value violates unique constraint "paseador_perfiles_usuario_id_key"
DETAIL:  Key (usuario_id)=(7) already exists.
```

**Prueba — mismo email con otras mayúsculas:**

```sql
INSERT INTO usuarios (nombre, apellido, email, password_hash, rol, departamento_id)
VALUES ('Otro', 'Juan', 'JUAN.PEREZ@EXAMPLE.COM', 'x', 'DUENO', 1);
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  duplicate key value violates unique constraint "uq_usuarios_email_lower"
DETAIL:  Key (lower(email::text))=(juan.perez@example.com) already exists.
```

**Prueba — código de servicio repetido:**

```sql
INSERT INTO tipos_servicio (codigo, nombre) VALUES ('PASEO', 'Paseo duplicado');
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  duplicate key value violates unique constraint "tipos_servicio_codigo_key"
DETAIL:  Key (codigo)=(PASEO) already exists.
```

#### `NOT NULL` y `DEFAULT`

`NULL` representa un dato **desconocido o inexistente** (no es cero ni texto vacío). `NOT NULL` obliga a informar la columna. `DEFAULT` da un valor cuando la sentencia no lo indica. Se usan así:

| Columna | Definición | Efecto |
|---|---|---|
| `solicitudes_servicio.estado` | `NOT NULL DEFAULT 'PENDIENTE_PASEADOR'` | Toda solicitud nace pendiente de que el paseador responda. |
| `usuarios.activo` | `NOT NULL DEFAULT TRUE` | Los usuarios se crean activos. |
| `paseador_perfiles.disponible` | `NOT NULL DEFAULT TRUE` | Un paseador nuevo recibe solicitudes. |
| `paseador_perfiles.experiencia_anios` | `NOT NULL DEFAULT 0` | Sin dato, se asume cero. |
| `tipos_servicio.requiere_*` | `NOT NULL DEFAULT FALSE` | Un servicio nuevo no exige nada hasta que se indique. |
| `created_at` (`usuarios`, `paseador_perfiles`, `mascotas`, `solicitudes_servicio`) | `NOT NULL DEFAULT NOW()` | La base registra la fecha de alta. |

Son **opcionales (admiten `NULL`) a propósito:** `telefono`, `raza`, `edad_anios`, `observaciones`, `descripcion`, `paseador_id`, `duracion_horas` y `direccion`.

**Prueba — columna obligatoria sin valor:**

```sql
INSERT INTO mascotas (dueno_id, nombre) VALUES (2, 'Sin especie');
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  null value in column "especie" of relation "mascotas" violates not-null constraint
```

**Prueba — los `DEFAULT` en acción** (se inserta una fila indicando solo lo mínimo y se revierte):

```sql
BEGIN;
INSERT INTO solicitudes_servicio (dueno_id, paseador_id, mascota_id, tipo_servicio_id)
VALUES (2, 7, 1, 1)
RETURNING estado, duracion_horas, direccion, created_at IS NOT NULL AS created_at_cargado;
ROLLBACK;
```

**Resultado:**

```text
BEGIN
       estado       | duracion_horas | direccion | created_at_cargado
--------------------+----------------+-----------+--------------------
 PENDIENTE_PASEADOR |                |           | t
(1 row)
INSERT 0 1
ROLLBACK
```

#### Integridad de entidad (clave primaria)

La `PRIMARY KEY` equivale a `NOT NULL` + `UNIQUE`, y además crea un índice. `BIGSERIAL` le suma una secuencia que genera el valor, de modo que nunca hay que inventarlo a mano.

**Prueba — clave primaria repetida:**

```sql
INSERT INTO departamentos (id, nombre) VALUES (1, 'Otro Capital');
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  duplicate key value violates unique constraint "departamentos_pkey"
DETAIL:  Key (id)=(1) already exists.
```

**Prueba — clave primaria nula:**

```sql
INSERT INTO departamentos (id, nombre) VALUES (NULL, 'Sin id');
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  null value in column "id" of relation "departamentos" violates not-null constraint
```

### 5.3 Enumeraciones implementadas

Una **enumeración** es un dominio cerrado de valores permitidos: la columna solo puede tomar uno de una lista fija. Hay tres formas de implementarla en una base relacional:

| Alternativa | Ventaja | Desventaja | ¿Se usó? |
|---|---|---|---|
| Tipo `ENUM` del gestor | Tipado fuerte, ocupa poco | Se puede agregar un valor, pero quitarlo o reordenarlos es complicado. | No |
| Tabla de catálogo + clave foránea | Los valores son datos editables y pueden llevar columnas extra | Más pesada para valores que casi no cambian. | Solo en `tipos_servicio` |
| `VARCHAR` + `CHECK` | Simple y legible; el `CHECK` se modifica con una sentencia `ALTER` | El valor es texto | **Sí**, en `rol`, `especie` y `estado` |

Al guardar una enumeración se puede guardar el **texto** (`'PERRO'`) o su **posición numérica** (`0`, `1`, `2`). Se guarda el texto: con números, reordenar o intercalar un valor en la lista cambiaría el significado de todos los datos ya guardados, y las consultas serían ilegibles.

`tipos_servicio` es la excepción: es una tabla porque cada tipo **lleva datos propios** (`requiere_direccion`, `requiere_duracion`), algo que un simple valor de enumeración no puede expresar.

**Enumeraciones implementadas:**

| Columna | Valores | Significado |
|---|---|---|
| `usuarios.rol` | `DUENO` | Dueño de mascotas: crea solicitudes y las confirma. |
| | `PASEADOR` | Prestador: acepta o rechaza solicitudes. |
| | `ADMIN` | Administrador del sistema. |
| `mascotas.especie` | `PERRO`, `GATO`, `OTRO` | Especie de la mascota. |
| `solicitudes_servicio.estado` | `PENDIENTE_PASEADOR` | Creada; espera la respuesta del paseador. |
| | `ACEPTADO_PASEADOR` | El paseador aceptó; falta la confirmación del dueño. |
| | `CONFIRMADO_DUENO` | El dueño confirmó: el servicio queda cerrado. |
| | `EN_CURSO` | El servicio se está realizando. |
| | `FINALIZADO` | Servicio terminado. Estado terminal. |
| | `CANCELADO` | Rechazada o cancelada. Estado terminal. |

**`estado` modela un ciclo de vida.** El `CHECK` garantiza que el valor sea uno de los seis, pero **no** controla qué cambios de estado son válidos (por ejemplo, impedir pasar de `CANCELADO` a `CONFIRMADO_DUENO`). Esa regla compara el valor anterior con el nuevo y no se puede expresar con un `CHECK` de columna: se resuelve con un *trigger* o en la lógica de la aplicación. Las transiciones previstas son:

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE_PASEADOR : el dueño crea la solicitud
    PENDIENTE_PASEADOR --> ACEPTADO_PASEADOR : el paseador acepta
    PENDIENTE_PASEADOR --> CANCELADO : el paseador rechaza / el dueño cancela
    ACEPTADO_PASEADOR --> CONFIRMADO_DUENO : el dueño confirma
    ACEPTADO_PASEADOR --> CANCELADO : el dueño o el paseador cancelan
    CONFIRMADO_DUENO --> EN_CURSO : el paseador inicia
    EN_CURSO --> FINALIZADO : el paseador finaliza
    FINALIZADO --> [*]
    CANCELADO --> [*]
```

Distribución de las solicitudes de la muestra por estado:

```sql
SELECT estado, COUNT(*) AS cantidad
FROM solicitudes_servicio
GROUP BY estado
ORDER BY cantidad DESC, estado;
```

**Resultado:**

| estado | cantidad |
|---|---:|
| FINALIZADO | 6 |
| CANCELADO | 2 |
| CONFIRMADO_DUENO | 2 |
| PENDIENTE_PASEADOR | 2 |
| ACEPTADO_PASEADOR | 1 |
| EN_CURSO | 1 |

<div style="page-break-after: always;"></div>

## 6. Consultas: JOIN, GROUP BY y funciones de agregación

**Tipos de `JOIN`** — combinan filas de dos tablas a través de la condición `ON`:

| Tipo | Devuelve | ¿Se usa? |
|---|---|---|
| `INNER JOIN` | Solo las filas que tienen correspondencia en **ambas** tablas. | Sí (6.1 a 6.5) |
| `LEFT JOIN` | Todas las filas de la tabla izquierda; si no hay correspondencia, las columnas de la derecha quedan en `NULL`. | Sí (6.6 y 6.7) |
| `RIGHT JOIN` | Lo mismo que `LEFT`, pero conservando la tabla derecha. | No |
| `FULL JOIN` | Todas las filas de ambas tablas, con o sin correspondencia. | No |
| `CROSS JOIN` | Producto cartesiano: cada fila de una con cada fila de la otra. | No |

**`GROUP BY`** agrupa filas y permite aplicar **funciones de agregación** (`COUNT`, `SUM`, `AVG`, `MAX`, `MIN`) a cada grupo. **`WHERE`** filtra filas *antes* de agrupar y **`HAVING`** filtra los grupos *después* de calcular las agregaciones. El orden lógico en que se evalúa una consulta es distinto del orden en que se escribe:

| Orden de evaluación | Cláusula | Qué hace |
|---|---|---|
| 1 | `FROM` / `JOIN` | Arma el conjunto de filas de partida. |
| 2 | `WHERE` | Descarta filas. |
| 3 | `GROUP BY` | Agrupa las filas que quedaron. |
| 4 | `HAVING` | Descarta grupos. |
| 5 | `SELECT` | Calcula las columnas y agregaciones. |
| 6 | `ORDER BY` | Ordena el resultado. |

Por eso `ORDER BY` puede usar un alias definido en `SELECT`, pero `WHERE` y `HAVING` no.

### 6.1 `COUNT` + `JOIN`: ¿cuántas solicitudes hay de cada tipo de servicio?

```sql
SELECT t.nombre          AS tipo_servicio,
       COUNT(s.id)       AS cantidad_solicitudes
FROM tipos_servicio t
INNER JOIN solicitudes_servicio s ON s.tipo_servicio_id = t.id
GROUP BY t.id, t.nombre
ORDER BY cantidad_solicitudes DESC;
```

**Resultado:**

| tipo_servicio | cantidad_solicitudes |
|---|---:|
| Paseo | 9 |
| Veterinaria | 3 |
| Peluquería | 2 |

**Explicación:** el `INNER JOIN` une cada solicitud con su tipo a través de la FK `tipo_servicio_id`. `GROUP BY` arma un grupo por tipo y `COUNT(s.id)` cuenta las solicitudes de cada grupo. Se agrupa por `t.id` y `t.nombre` porque los campos no agregados del `SELECT` deben formar parte del `GROUP BY`.

### 6.2 `JOIN` con filtros: ¿cuántos paseos terminaron (`FINALIZADO`)?

```sql
SELECT COUNT(*) AS paseos_finalizados
FROM solicitudes_servicio s
INNER JOIN tipos_servicio t ON t.id = s.tipo_servicio_id
WHERE t.codigo = 'PASEO'
  AND s.estado = 'FINALIZADO';
```

**Resultado:**

| paseos_finalizados |
|---:|
| 5 |

**Explicación:** el `JOIN` permite filtrar por el **código** del tipo (`'PASEO'`) en lugar de depender del número de `id`. `WHERE` combina dos condiciones con `AND`. Hay 6 solicitudes finalizadas en total, pero una es de Veterinaria, por eso los paseos son 5.

### 6.3 `GROUP BY` + `JOIN` + agregaciones: horas de paseo por paseador

```sql
SELECT u.nombre || ' ' || u.apellido   AS paseador,
       COUNT(*)                        AS paseos,
       SUM(s.duracion_horas)           AS horas_totales,
       ROUND(AVG(s.duracion_horas), 2) AS horas_promedio,
       MAX(s.duracion_horas)           AS paseo_mas_largo
FROM solicitudes_servicio s
INNER JOIN usuarios u       ON u.id = s.paseador_id
INNER JOIN tipos_servicio t ON t.id = s.tipo_servicio_id
WHERE t.requiere_duracion = TRUE
  AND s.estado <> 'CANCELADO'
GROUP BY u.id, u.nombre, u.apellido
ORDER BY horas_totales DESC;
```

**Resultado:**

| paseador | paseos | horas_totales | horas_promedio | paseo_mas_largo |
|---|---:|---:|---:|---:|
| Sofía Fernández | 3 | 4.5 | 1.50 | 2.0 |
| Valentina Ruiz | 2 | 3.0 | 1.50 | 2.0 |
| Diego Torres | 2 | 2.5 | 1.25 | 1.5 |
| Martín Sosa | 1 | 1.0 | 1.00 | 1.0 |

**Explicación:** se filtra por `requiere_duracion = TRUE` (la columna del catálogo) en vez de comparar contra `'PASEO'`, de modo que si mañana se agrega otro servicio con duración, la consulta sigue valiendo. Se excluyen las canceladas porque esas horas no se van a prestar. Una sola pasada calcula cuatro agregaciones por paseador. `||` concatena texto.

### 6.4 `INNER JOIN` múltiple: reporte completo de solicitudes

```sql
SELECT s.id,
       s.created_at::date            AS fecha,
       d.nombre || ' ' || d.apellido AS dueno,
       m.nombre                      AS mascota,
       p.nombre || ' ' || p.apellido AS paseador,
       t.nombre                      AS servicio,
       s.estado,
       s.duracion_horas              AS horas
FROM solicitudes_servicio s
INNER JOIN usuarios d       ON d.id = s.dueno_id
INNER JOIN usuarios p       ON p.id = s.paseador_id
INNER JOIN mascotas m       ON m.id = s.mascota_id
INNER JOIN tipos_servicio t ON t.id = s.tipo_servicio_id
ORDER BY s.id;
```

**Resultado:**

| id | fecha | dueno | mascota | paseador | servicio | estado | horas |
|---:|---|---|---|---|---|---|---:|
| 1 | 2026-09-14 | Juan Pérez | Firulais | Sofía Fernández | Paseo | FINALIZADO | 1.0 |
| 2 | 2026-09-21 | Juan Pérez | Firulais | Sofía Fernández | Paseo | FINALIZADO | 1.5 |
| 3 | 2026-09-24 | Juan Pérez | Luna | Diego Torres | Veterinaria | CONFIRMADO_DUENO | NULL |
| 4 | 2026-09-17 | María Gómez | Toby | Sofía Fernández | Paseo | FINALIZADO | 2.0 |
| 5 | 2026-09-28 | María Gómez | Mishi | Sofía Fernández | Peluquería | ACEPTADO_PASEADOR | NULL |
| 6 | 2026-10-02 | María Gómez | Toby | Diego Torres | Paseo | PENDIENTE_PASEADOR | 1.0 |
| 7 | 2026-10-03 | Carlos López | Rocky | Diego Torres | Paseo | EN_CURSO | 1.5 |
| 8 | 2026-09-19 | Carlos López | Rocky | Diego Torres | Veterinaria | FINALIZADO | NULL |
| 9 | 2026-09-22 | Carlos López | Rocky | Valentina Ruiz | Paseo | CANCELADO | 0.5 |
| 10 | 2026-09-15 | Ana Martínez | Bruno | Martín Sosa | Paseo | FINALIZADO | 1.0 |
| 11 | 2026-09-26 | Ana Martínez | Kiwi | Martín Sosa | Veterinaria | CANCELADO | NULL |
| 12 | 2026-10-01 | Ana Martínez | Bruno | Valentina Ruiz | Paseo | CONFIRMADO_DUENO | 1.0 |
| 13 | 2026-09-18 | Lucas Rodríguez | Coco | Valentina Ruiz | Paseo | FINALIZADO | 2.0 |
| 14 | 2026-10-03 | Lucas Rodríguez | Nala | Valentina Ruiz | Peluquería | PENDIENTE_PASEADOR | NULL |

**Explicación:** une cuatro tablas en una sola vista legible. La tabla `usuarios` aparece **dos veces** con alias distintos (`d` para el dueño y `p` para el paseador), porque `solicitudes_servicio` tiene dos FK hacia ella (`dueno_id` y `paseador_id`). A esto se lo llama *autorreferencia de roles* y requiere alias para distinguir cada uso.

### 6.5 `HAVING`: paseadores con 3 o más solicitudes recibidas

```sql
SELECT u.nombre || ' ' || u.apellido AS paseador,
       COUNT(*)                      AS solicitudes_recibidas
FROM solicitudes_servicio s
INNER JOIN usuarios u ON u.id = s.paseador_id
GROUP BY u.id, u.nombre, u.apellido
HAVING COUNT(*) >= 3
ORDER BY solicitudes_recibidas DESC, paseador;
```

**Resultado:**

| paseador | solicitudes_recibidas |
|---|---:|
| Diego Torres | 4 |
| Sofía Fernández | 4 |
| Valentina Ruiz | 4 |

**Explicación:** la condición `COUNT(*) >= 3` no puede ir en `WHERE`, porque el conteo recién existe después de agrupar. `HAVING` filtra los grupos.

### 6.6 `LEFT JOIN`: solicitudes recibidas por *cada* paseador (incluso los que no tienen)

```sql
SELECT u.id, u.nombre, u.apellido, COUNT(s.id) AS solicitudes
FROM usuarios u
LEFT JOIN solicitudes_servicio s ON s.paseador_id = u.id
WHERE u.rol = 'PASEADOR'
GROUP BY u.id, u.nombre, u.apellido
ORDER BY solicitudes, u.id;
```

**Resultado:**

| id | nombre | apellido | solicitudes |
|---:|---|---|---:|
| 11 | Camila | Vega | 0 |
| 10 | Martín | Sosa | 2 |
| 7 | Sofía | Fernández | 4 |
| 8 | Diego | Torres | 4 |
| 9 | Valentina | Ruiz | 4 |

**Explicación:** con `INNER JOIN`, Camila Vega no aparecería porque no tiene ninguna solicitud. `LEFT JOIN` conserva a todos los paseadores y, donde no hay solicitud, `s.id` es `NULL`; por eso se cuenta `COUNT(s.id)` (que ignora `NULL` y da 0) y no `COUNT(*)` (que daría 1).

### 6.7 `LEFT JOIN` + `HAVING`: departamentos con paseadores disponibles

```sql
SELECT d.nombre AS departamento, COUNT(p.id) AS paseadores_disponibles
FROM departamentos d
LEFT JOIN paseador_perfiles p
       ON p.departamento_operativo_id = d.id
      AND p.disponible = TRUE
GROUP BY d.id, d.nombre
HAVING COUNT(p.id) > 0
ORDER BY paseadores_disponibles DESC, d.nombre;
```

**Resultado:**

| departamento | paseadores_disponibles |
|---|---:|
| Godoy Cruz | 1 |
| Guaymallén | 1 |
| Las Heras | 1 |
| Tunuyán | 1 |

**Explicación:** el filtro `disponible = TRUE` va en el `ON` y no en el `WHERE` para no convertir el `LEFT JOIN` en un `INNER JOIN` (un `WHERE` sobre la tabla derecha descartaría las filas con `NULL`). Martín Sosa (Luján de Cuyo) no figura porque su perfil está marcado como no disponible, y `HAVING` descarta los departamentos sin ningún paseador.

### 6.8 `NULL` y funciones de agregación

```sql
SELECT COUNT(*)                       AS total_solicitudes,
       COUNT(duracion_horas)          AS con_duracion,
       COUNT(direccion)               AS con_direccion,
       ROUND(AVG(duracion_horas), 2)  AS promedio_horas
FROM solicitudes_servicio;
```

**Resultado:**

| total_solicitudes | con_duracion | con_direccion | promedio_horas |
|---:|---:|---:|---:|
| 14 | 9 | 5 | 1.28 |

**Explicación:** `COUNT(*)` cuenta filas; `COUNT(columna)` cuenta solo las filas donde la columna **no es `NULL`**. Las funciones `SUM`, `AVG`, `MIN` y `MAX` también ignoran los `NULL`: el promedio se calcula sobre las solicitudes que tienen duración, no sobre las 14.

Un `NULL` no es igual a nada, ni siquiera a otro `NULL`, por eso la comparación con `=` nunca da verdadero y hay que usar `IS NULL`:

```sql
SELECT COUNT(*) FILTER (WHERE direccion = NULL)  AS con_igual_null,
       COUNT(*) FILTER (WHERE direccion IS NULL) AS con_is_null
FROM solicitudes_servicio;
```

**Resultado:**

| con_igual_null | con_is_null |
|---:|---:|
| 0 | 9 |

<div style="page-break-after: always;"></div>

## 7. Subconsultas

Una **subconsulta** es un `SELECT` dentro de otra sentencia. Según lo que devuelve, se usa de distinta forma:

| Tipo | Devuelve | Se usa con |
|---|---|---|
| **Escalar** | Un único valor | `=`, `>`, `<` |
| **De lista** | Una columna con varios valores | `IN`, `NOT IN` |
| **Correlacionada** | Depende de la fila de la consulta externa y se evalúa para cada una | `EXISTS`, `NOT EXISTS` |

### 7.1 Solicitud(es) con la mayor duración

```sql
SELECT id, dueno_id, paseador_id, mascota_id, estado, duracion_horas
FROM solicitudes_servicio
WHERE duracion_horas = (SELECT MAX(duracion_horas) FROM solicitudes_servicio);
```

**Resultado:**

| id | dueno_id | paseador_id | mascota_id | estado | duracion_horas |
|---:|---:|---:|---:|---|---:|
| 4 | 3 | 7 | 3 | FINALIZADO | 2.0 |
| 13 | 6 | 9 | 8 | FINALIZADO | 2.0 |

**Explicación:** la subconsulta escalar calcula el máximo (2,0) y la consulta externa trae todas las filas que lo igualan. Devuelve **dos** solicitudes porque hay un empate; con un `ORDER BY ... LIMIT 1` se habría perdido una. Que el máximo sea exactamente 2,0 es consecuencia del `CHECK` de la sección 5.2.

### 7.2 Solicitudes de un tipo de servicio, buscado por su código

```sql
SELECT s.id, m.nombre AS mascota, s.estado, s.direccion
FROM solicitudes_servicio s
INNER JOIN mascotas m ON m.id = s.mascota_id
WHERE s.tipo_servicio_id = (SELECT id FROM tipos_servicio WHERE codigo = 'PELUQUERIA');
```

**Resultado:**

| id | mascota | estado | direccion |
|---:|---|---|---|
| 5 | Mishi | ACEPTADO_PASEADOR | Mitre 320, Godoy Cruz |
| 14 | Nala | PENDIENTE_PASEADOR | San Juan 780, Maipú |

**Explicación:** la subconsulta traduce el código `'PELUQUERIA'` al `id` del tipo. Es seguro compararla con `=` porque `codigo` es `UNIQUE`: la subconsulta devuelve a lo sumo una fila. Sin esa restricción, PostgreSQL podría fallar con el error *more than one row returned by a subquery used as an expression*.

### 7.3 Subconsulta con `IN`: solicitudes de mascotas que son gatos

```sql
SELECT s.id, m.nombre AS mascota, t.nombre AS servicio, s.estado
FROM solicitudes_servicio s
INNER JOIN mascotas m       ON m.id = s.mascota_id
INNER JOIN tipos_servicio t ON t.id = s.tipo_servicio_id
WHERE s.mascota_id IN (SELECT id FROM mascotas WHERE especie = 'GATO')
ORDER BY s.id;
```

**Resultado:**

| id | mascota | servicio | estado |
|---:|---|---|---|
| 3 | Luna | Veterinaria | CONFIRMADO_DUENO |
| 5 | Mishi | Peluquería | ACEPTADO_PASEADOR |
| 14 | Nala | Peluquería | PENDIENTE_PASEADOR |

**Explicación:** la subconsulta devuelve una **lista** de ids (las mascotas gato) y `IN` pregunta si el `mascota_id` de la solicitud está en esa lista.

### 7.4 Paseadores con más experiencia que el promedio

```sql
SELECT u.nombre, u.apellido, p.experiencia_anios
FROM paseador_perfiles p
INNER JOIN usuarios u ON u.id = p.usuario_id
WHERE p.experiencia_anios > (SELECT AVG(experiencia_anios) FROM paseador_perfiles)
ORDER BY p.experiencia_anios DESC;
```

**Resultado:**

| nombre | apellido | experiencia_anios |
|---|---|---:|
| Valentina | Ruiz | 8 |
| Sofía | Fernández | 5 |

**Explicación:** la subconsulta calcula el promedio de experiencia de todos los paseadores (3,2 años en la muestra) y la externa se queda con los que lo superan. Como el promedio se recalcula cada vez, la consulta se mantiene correcta si cambian los datos. No se puede escribir `WHERE experiencia_anios > AVG(experiencia_anios)` directamente: las funciones de agregación no se permiten en `WHERE`.

### 7.5 Subconsulta correlacionada con `NOT EXISTS`: dueños que nunca hicieron una solicitud

```sql
SELECT u.id, u.nombre, u.apellido
FROM usuarios u
WHERE u.rol = 'DUENO'
  AND NOT EXISTS (SELECT 1 FROM solicitudes_servicio s WHERE s.dueno_id = u.id);
```

**Resultado:**

| id | nombre | apellido |
|---:|---|---|
| 12 | Roberto | Díaz |

**Explicación:** para cada dueño, la subconsulta busca si existe alguna solicitud suya (`s.dueno_id = u.id` es lo que la hace *correlacionada*). `NOT EXISTS` se queda con quienes no tienen ninguna. Se usa `NOT EXISTS` y no `NOT IN` porque `NOT IN` no devuelve ninguna fila si la subconsulta contiene algún `NULL`; `NOT EXISTS` no tiene esa trampa.

<div style="page-break-after: always;"></div>

## 8. Eliminación lógica (soft delete)

La **eliminación física** (`DELETE`) quita la fila de la base para siempre. La **eliminación lógica** no la quita: la marca como inactiva con una columna y la excluye de las consultas.

| | Eliminación física | Eliminación lógica |
|---|---|---|
| Sentencia | `DELETE` | `UPDATE ... SET activo = FALSE` |
| Historial | Se pierde | Se conserva |
| Claves foráneas | Impide el borrado si hay filas que la referencian | No hay problema: la fila sigue existiendo |
| Reversible | No (salvo respaldo) | Sí: se reactiva con otro `UPDATE` |
| Costo | Ninguno | Todas las consultas deben acordarse de filtrar los registros dados de baja |
| Espacio | Se libera | La fila sigue ocupando espacio |

### 8.1 Dónde se aplica en el diseño

| Tabla | Mecanismo | Alcance |
|---|---|---|
| `usuarios` | Columna `activo` (`BOOLEAN NOT NULL DEFAULT TRUE`) | "Eliminar" un usuario es `UPDATE ... SET activo = FALSE`. |
| `solicitudes_servicio` | Estado `CANCELADO` | Una solicitud nunca se borra: se cancela y queda en el historial. |
| `paseador_perfiles` | Columna `disponible` | No es una baja, sino una pausa: el paseador deja de aparecer en las búsquedas sin perder su perfil. |

**Por qué `usuarios` usa baja lógica:** un usuario está referenciado por mascotas y por solicitudes (como dueño y como paseador). Un `DELETE` físico sería rechazado por las claves foráneas (prueba 2 de la sección 5.1) y, de usar `CASCADE`, destruiría historial ajeno.

### 8.2 Ejemplo

Se da de baja al usuario 12 (Roberto Díaz, que nunca hizo una solicitud):

```sql
UPDATE usuarios SET activo = FALSE WHERE id = 12;
```

**Resultado:**

```text
UPDATE 1
```

Listado de usuarios **activos** (se filtra por `activo = TRUE`):

```sql
SELECT id, nombre, apellido, rol, activo
FROM usuarios
WHERE activo = TRUE
ORDER BY id;
```

**Resultado:**

| id | nombre | apellido | rol | activo |
|---:|---|---|---|---|
| 1 | Admin | Demo | ADMIN | t |
| 2 | Juan | Pérez | DUENO | t |
| 3 | María | Gómez | DUENO | t |
| 4 | Carlos | López | DUENO | t |
| 5 | Ana | Martínez | DUENO | t |
| 6 | Lucas | Rodríguez | DUENO | t |
| 7 | Sofía | Fernández | PASEADOR | t |
| 8 | Diego | Torres | PASEADOR | t |
| 9 | Valentina | Ruiz | PASEADOR | t |
| 10 | Martín | Sosa | PASEADOR | t |
| 11 | Camila | Vega | PASEADOR | t |

*(en PostgreSQL `t` significa `TRUE` y `f`, `FALSE`)*

Usuarios dados de baja:

```sql
SELECT id, nombre, apellido, rol, activo
FROM usuarios
WHERE activo = FALSE;
```

**Resultado:**

| id | nombre | apellido | rol | activo |
|---:|---|---|---|---|
| 12 | Roberto | Díaz | DUENO | f |

Resumen por rol, contando activos y dados de baja con `COUNT(*) FILTER`:

```sql
SELECT rol,
       COUNT(*) FILTER (WHERE activo)     AS activos,
       COUNT(*) FILTER (WHERE NOT activo) AS dados_de_baja
FROM usuarios
GROUP BY rol
ORDER BY rol;
```

**Resultado:**

| rol | activos | dados_de_baja |
|---|---:|---:|
| ADMIN | 1 | 0 |
| DUENO | 5 | 1 |
| PASEADOR | 5 | 0 |

Si el usuario vuelve, se **reactiva** sin perder nada:

```sql
UPDATE usuarios SET activo = TRUE WHERE id = 12;
SELECT id, nombre, activo FROM usuarios WHERE id = 12;
```

**Resultado:**

```text
UPDATE 1
 id | nombre  | activo
----+---------+--------
 12 | Roberto | t
(1 row)
```

### 8.3 Qué hay que tener en cuenta

**1. Las restricciones `UNIQUE` siguen valiendo para las filas dadas de baja.** El email de un usuario inactivo sigue ocupado: nadie puede registrarse con él. Es coherente con conservar la identidad histórica, pero si se quisiera liberar el email, la solución es reemplazar el índice por uno **parcial** que solo considere a los activos:

```sql
CREATE UNIQUE INDEX uq_usuarios_email_activos ON usuarios (lower(email)) WHERE activo;
```

**2. No todas las tablas tienen baja lógica.** `mascotas` y `departamentos` se borran físicamente, y la clave foránea impide hacerlo mientras tengan filas asociadas (sección 5.1). Una mascota con solicitudes no puede eliminarse; intento de borrar a Firulais:

```sql
DELETE FROM mascotas WHERE id = 1;
```

**Resultado — PostgreSQL rechaza la sentencia:**

```text
ERROR:  update or delete on table "mascotas" violates foreign key constraint "solicitudes_servicio_mascota_id_fkey" on table "solicitudes_servicio"
DETAIL:  Key (id)=(1) is still referenced from table "solicitudes_servicio".
```

Esa es la ventaja de combinar ambos mecanismos: la baja lógica para lo que tiene historial, y la integridad referencial como red de seguridad para el resto.

<div style="page-break-after: always;"></div>

## 9. Conceptos aplicados

| Concepto | Cómo se aplicó | Sección |
|---|---|---|
| Modelo entidad-relación | 6 entidades, relaciones 1:1 y 1:N, entidad asociativa y participación opcional | 1 |
| Claves (primaria, alternativa, foránea, sustituta) | `id` `BIGSERIAL`, `UNIQUE` en `email` y `codigo`, 8 claves foráneas | 2.1 |
| Normalización | 3FN: catálogos separados, sin datos copiados entre tablas | 2.5 |
| Tipos de datos | `NUMERIC` exacto para la duración, `BOOLEAN`, `TEXT`, `TIMESTAMP` | 3.2 |
| Índices | Simples, compuesto y funcionales | 3.4 |
| Integridad de entidad | `PRIMARY KEY` en todas las tablas | 5.2 |
| Integridad referencial | `FOREIGN KEY` con `NO ACTION` en `ON DELETE` y `ON UPDATE` | 5.1 |
| Integridad de dominio | 6 `CHECK`, 6 `UNIQUE`, `NOT NULL`, `DEFAULT` | 5.2 |
| Enumeraciones | `VARCHAR` + `CHECK`, y una tabla de catálogo | 5.3 |
| Transacciones | `BEGIN` / `ROLLBACK` para probar sin alterar los datos | 5.1 |
| `JOIN`, `GROUP BY`, `HAVING`, agregaciones | `INNER` y `LEFT JOIN`, `COUNT`, `SUM`, `AVG`, `MAX` | 6 |
| Tratamiento de `NULL` | `COUNT(columna)`, `IS NULL`, `LEFT JOIN` | 6.6 a 6.8 |
| Subconsultas | Escalar, de lista (`IN`) y correlacionada (`NOT EXISTS`) | 7 |
| Eliminación lógica | Columna `activo`, estado `CANCELADO` | 8 |

**Límite de las restricciones declarativas.** Un `CHECK` solo ve la fila que se está guardando. Por eso hay reglas del dominio que la base **no puede verificar sola** con las restricciones usadas acá:

- *Un servicio de Peluquería o Veterinaria debe llevar dirección*: depende de otra tabla (`tipos_servicio.requiere_direccion`). Se resolvería con un *trigger* o en la lógica de la aplicación.
- *Una solicitud solo puede usar mascotas del mismo dueño*: compara `solicitudes_servicio.dueno_id` con `mascotas.dueno_id`. Se podría garantizar con una **clave foránea compuesta** `(mascota_id, dueno_id)` hacia `mascotas(id, dueno_id)`, o con un *trigger*.
- *Qué cambios de estado son válidos*: compara el valor anterior con el nuevo (sección 5.3).

Distinguir qué reglas puede garantizar el motor y cuáles no es parte del diseño: las primeras se declaran en la base, que no tiene forma de saltearlas; las segundas deben controlarse en otro lugar.
