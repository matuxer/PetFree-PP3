# API — I Want Your Pet Free

URL base (desde el navegador): `http://localhost:8080/api`

- JSON en `camelCase`, fechas en ISO 8601 (`2026-09-18T14:30:00`).
- Los ejemplos usan `curl`. Siempre con `Content-Type: application/json` cuando hay body.
- **Autenticación:** JWT en la cabecera `Authorization: Bearer <token>`. El token se obtiene con `POST /api/auth/login` o `POST /api/auth/register` y vence a las 24 horas (ver [Módulo 3 — Autenticación](#módulo-3--autenticación)).
- **Quién puede qué:** son públicos `POST /api/auth/register`, `POST /api/auth/login` y los `GET` de `/api/departamentos` y `/api/tipos-servicio`. **Todo `/api/usuarios`** y los `POST`/`PUT`/`DELETE` de departamentos, tipos de servicio y paseadores son solo para `ADMIN`. Todo `/api/mascotas` es solo para `DUENO`, y solo sobre las mascotas propias. Las solicitudes exigen `DUENO`, `PASEADOR` o `ADMIN` según la acción (ver [Módulo 7](#módulo-7--solicitudes-de-servicio)). Los `GET` de paseadores exigen token de cualquier rol.
- Los ejemplos con `curl` de los módulos 1 y 2 están escritos sin token: donde el endpoint no es público hay que agregar `-H "Authorization: Bearer $TOKEN"`.

## Índice

- [Convenciones generales](#convenciones-generales) — formato de error, códigos HTTP y listados
- [Módulo 1 — Departamentos](#módulo-1--departamentos) — `GET` listar · `GET` por id · `POST` · `PUT` · `DELETE`
- [Módulo 2 — Usuarios](#módulo-2--usuarios) — `GET` listar · `GET` por id · `POST` · `PUT` · `DELETE` (solo `ADMIN`)
- [Módulo 3 — Autenticación](#módulo-3--autenticación) — `POST` register · `POST` login · `GET` me
- [Módulo 4 — Tipos de Servicio](#módulo-4--tipos-de-servicio) — `GET` listar · `GET` por id (públicos) · `POST` · `PUT` · `DELETE` (solo `ADMIN`)
- [Módulo 5 — Paseadores](#módulo-5--paseadores) — `GET` listar (filtro RF1) · `GET` por id · `POST` · `PUT` · `DELETE` (solo `ADMIN`)
- [Módulo 6 — Mascotas](#módulo-6--mascotas) — `GET` listar · `GET` por id · `POST` · `PUT` · `DELETE` (solo `DUENO`, solo propias)
- [Módulo 7 — Solicitudes de servicio](#módulo-7--solicitudes-de-servicio) — `GET` todas (`ADMIN`) · `POST` crear · `GET` mías/recibidas/por id · `PUT` (dueño, solo pendiente) · `DELETE` (`ADMIN`) · `POST` aceptar/rechazar/confirmar/cancelar (Sprint 2)

| Módulo | Método | Ruta | Descripción |
|---|---|---|---|
| Departamentos | GET | `/api/departamentos` | Listar (ordenados por nombre) |
| Departamentos | GET | `/api/departamentos/{id}` | Obtener uno |
| Departamentos | POST | `/api/departamentos` | Crear |
| Departamentos | PUT | `/api/departamentos/{id}` | Actualizar |
| Departamentos | DELETE | `/api/departamentos/{id}` | Eliminar (borrado físico) |
| Usuarios | GET | `/api/usuarios` | Listar |
| Usuarios | GET | `/api/usuarios/{id}` | Obtener uno |
| Usuarios | POST | `/api/usuarios` | Crear |
| Usuarios | PUT | `/api/usuarios/{id}` | Actualizar |
| Usuarios | DELETE | `/api/usuarios/{id}` | Desactivar (baja lógica) |
| Auth | POST | `/api/auth/register` | Registrarse (público). Devuelve token |
| Auth | POST | `/api/auth/login` | Iniciar sesión (público). Devuelve token |
| Auth | GET | `/api/auth/me` | Usuario autenticado |
| Tipos de Servicio | GET | `/api/tipos-servicio` | Listar (público) |
| Tipos de Servicio | GET | `/api/tipos-servicio/{id}` | Obtener uno (público) |
| Tipos de Servicio | POST | `/api/tipos-servicio` | Crear (`ADMIN`) |
| Tipos de Servicio | PUT | `/api/tipos-servicio/{id}` | Actualizar (`ADMIN`) |
| Tipos de Servicio | DELETE | `/api/tipos-servicio/{id}` | Eliminar (`ADMIN`) |
| Paseadores | GET | `/api/paseadores` | Listar disponibles, filtro por `departamentoId` (RF1) |
| Paseadores | GET | `/api/paseadores/{id}` | Obtener uno |
| Paseadores | POST | `/api/paseadores` | Crear perfil para un usuario `PASEADOR` (`ADMIN`) |
| Paseadores | PUT | `/api/paseadores/{id}` | Actualizar perfil (`ADMIN`) |
| Paseadores | DELETE | `/api/paseadores/{id}` | Eliminar perfil (`ADMIN`) |
| Mascotas | GET | `/api/mascotas` | Listar las propias (`DUENO`) |
| Mascotas | GET | `/api/mascotas/{id}` | Obtener una mascota propia (`DUENO`) |
| Mascotas | POST | `/api/mascotas` | Crear una mascota propia (`DUENO`) |
| Mascotas | PUT | `/api/mascotas/{id}` | Actualizar una mascota propia (`DUENO`) |
| Mascotas | DELETE | `/api/mascotas/{id}` | Eliminar una mascota propia (`DUENO`) |
| Solicitudes | GET | `/api/solicitudes` | Listar todas (`ADMIN`) |
| Solicitudes | POST | `/api/solicitudes` | Crear (`DUENO`) |
| Solicitudes | GET | `/api/solicitudes/mias` | Listar las propias (`DUENO`) |
| Solicitudes | GET | `/api/solicitudes/recibidas` | Listar las recibidas (`PASEADOR`) |
| Solicitudes | GET | `/api/solicitudes/{id}` | Obtener una (dueño o paseador involucrados) |
| Solicitudes | PUT | `/api/solicitudes/{id}` | Cambiar duración o dirección (`DUENO`, solo `PENDIENTE_PASEADOR`) |
| Solicitudes | DELETE | `/api/solicitudes/{id}` | Eliminar (`ADMIN`) |
| Solicitudes | POST | `/api/solicitudes/{id}/aceptar` | Aceptar (`PASEADOR` destinatario) |
| Solicitudes | POST | `/api/solicitudes/{id}/rechazar` | Rechazar (`PASEADOR` destinatario) |
| Solicitudes | POST | `/api/solicitudes/{id}/confirmar` | Confirmar (`DUENO`) |
| Solicitudes | POST | `/api/solicitudes/{id}/cancelar` | Cancelar (dueño o paseador involucrados) |

---

# Convenciones generales

Valen para todos los módulos.

## Formato de error

Todos los errores devuelven el mismo formato:

```json
{
  "codigo": "REGLA_NEGOCIO",
  "mensaje": "Ya existe un departamento con ese nombre",
  "timestamp": "2026-09-18T14:30:00.123"
}
```

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 400 | `VALIDACION` | Falla Bean Validation o el JSON está mal formado. `mensaje` junta todos los errores separados por coma |
| 400 | `REGLA_NEGOCIO` | Duplicados (nombre, email) o violación de restricción de base de datos |
| 401 | `NO_AUTORIZADO` | Falta el token, está vencido o alterado, el usuario fue dado de baja, o las credenciales del login son incorrectas |
| 403 | `ACCESO_DENEGADO` | Token válido pero el rol no alcanza (ej. un dueño llamando a `/api/usuarios`) |
| 404 | `RECURSO_NO_ENCONTRADO` | El `id` (o el `departamentoId` referenciado) no existe |

## Códigos HTTP de éxito

| HTTP | Cuándo |
|---|---|
| 200 OK | `GET` y `PUT` correctos. Devuelven body |
| 201 Created | `POST` correcto. Devuelve el recurso creado |
| 204 No Content | `DELETE` correcto. Sin body |

## Listados

Todos los `GET` de listado devuelven un **array JSON plano**, sin paginación. Si no hay resultados devuelven `[]`, que no es un error.

---

# Módulo 1 — Departamentos

La lectura (`GET`) es pública. Crear, actualizar y eliminar requiere token de `ADMIN`.

Los 18 departamentos de Mendoza vienen cargados por migración (ids del 1 al 18, en orden alfabético: `1` Capital … `18` Tupungato). Se usan como domicilio de los usuarios.

**Objeto `Departamento`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador |
| `nombre` | string | Nombre del departamento |

## GET — Departamentos

### GET `/api/departamentos` — Listar

**Para qué sirve:** obtener los departamentos para llenar un `<select>`. Devuelve un array ordenado por nombre.

**Ejemplo de uso**
```bash
curl http://localhost:8080/api/departamentos
```

**200 OK**
```json
[
  { "id": 1, "nombre": "Capital" },
  { "id": 2, "nombre": "General Alvear" },
  { "id": 3, "nombre": "Godoy Cruz" }
]
```

### GET `/api/departamentos/{id}` — Obtener uno

**Para qué sirve:** traer un departamento puntual cuando ya se conoce su `id` (por ejemplo, para mostrar el nombre del domicilio de un usuario).

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del departamento |

**Ejemplo de uso**
```bash
curl http://localhost:8080/api/departamentos/1
```

**200 OK**
```json
{ "id": 1, "nombre": "Capital" }
```

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 404 | El `id` no existe | `{ "codigo": "RECURSO_NO_ENCONTRADO", "mensaje": "No existe un departamento con id 99", ... }` |

## POST — Departamentos

### POST `/api/departamentos` — Crear

**Para qué sirve:** dar de alta un departamento nuevo.

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `nombre` | string | sí | No vacío, máx. 50 caracteres, único (sin distinguir mayúsculas) |

**Ejemplo de uso**
```bash
curl -X POST http://localhost:8080/api/departamentos \
  -H "Content-Type: application/json" \
  -d '{ "nombre": "Zona de Prueba" }'
```

**201 Created**
```json
{ "id": 19, "nombre": "Zona de Prueba" }
```

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 | Nombre repetido (`"maipú"` o `"MAIPÚ"` también cuentan como repetido) | `{ "codigo": "REGLA_NEGOCIO", "mensaje": "Ya existe un departamento con ese nombre", ... }` |
| 400 | Nombre vacío o ausente | `{ "codigo": "VALIDACION", "mensaje": "El nombre es obligatorio", ... }` |
| 400 | Nombre de más de 50 caracteres | `{ "codigo": "VALIDACION", "mensaje": "El nombre no puede superar los 50 caracteres", ... }` |
| 400 | JSON mal formado o sin body | `{ "codigo": "VALIDACION", "mensaje": "El cuerpo de la petición falta, está mal formado o tiene un valor inválido", ... }` |

## PUT — Departamentos

### PUT `/api/departamentos/{id}` — Actualizar

**Para qué sirve:** cambiar el nombre de un departamento existente. Reemplaza el nombre completo.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del departamento a modificar |

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `nombre` | string | sí | No vacío, máx. 50 caracteres, único **entre los demás** departamentos (sin distinguir mayúsculas) |

**Ejemplo de uso**
```bash
curl -X PUT http://localhost:8080/api/departamentos/19 \
  -H "Content-Type: application/json" \
  -d '{ "nombre": "Zona Piloto" }'
```

**200 OK**
```json
{ "id": 19, "nombre": "Zona Piloto" }
```

**Errores**

| HTTP | Caso |
|---|---|
| 400 `VALIDACION` | Nombre vacío, demasiado largo o body mal formado |
| 400 `REGLA_NEGOCIO` | El nombre ya lo usa **otro** departamento: la base de datos lo rechaza con el mensaje genérico `El dato ingresado viola una restricción de integridad` |
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe |

## DELETE — Departamentos

### DELETE `/api/departamentos/{id}` — Eliminar

**Para qué sirve:** borrar un departamento. Es un **borrado físico**: la fila desaparece de la base.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del departamento a eliminar |

**Ejemplo de uso**
```bash
curl -X DELETE http://localhost:8080/api/departamentos/19
```

**204 No Content** (sin body)

**Errores**

| HTTP | Caso |
|---|---|
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe |
| 400 `REGLA_NEGOCIO` | El departamento está referenciado por usuarios: la base de datos rechaza el borrado (FK) y responde con el mensaje genérico `El dato ingresado viola una restricción de integridad` |

---

# Módulo 2 — Usuarios

**Todos los endpoints de este módulo requieren token de `ADMIN`** (`401` sin token, `403` con otro rol). Para que una persona se registre por su cuenta se usa `POST /api/auth/register`.

Dueños, paseadores y administradores. **La contraseña nunca se devuelve** en ninguna respuesta.

**Objeto `Usuario`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador |
| `nombre` | string | |
| `apellido` | string | |
| `email` | string | Siempre en minúsculas |
| `telefono` | string \| null | |
| `rol` | string | `DUENO`, `PASEADOR` o `ADMIN` |
| `departamentoId` | number | Departamento de domicilio |
| `departamentoNombre` | string | |
| `activo` | boolean | `false` si fue dado de baja |
| `createdAt` | string | Fecha de creación (ISO 8601) |

## GET — Usuarios

### GET `/api/usuarios` — Listar

**Para qué sirve:** listar todos los usuarios, ordenados por apellido y nombre. **Incluye los dados de baja.**

**Ejemplo de uso**
```bash
curl http://localhost:8080/api/usuarios
```

**200 OK**
```json
[
  {
    "id": 1,
    "nombre": "Lucía",
    "apellido": "Gómez",
    "email": "lucia@example.com",
    "telefono": "2614567890",
    "rol": "PASEADOR",
    "departamentoId": 3,
    "departamentoNombre": "Godoy Cruz",
    "activo": true,
    "createdAt": "2026-09-18T14:30:00.123456"
  }
]
```

### GET `/api/usuarios/{id}` — Obtener uno

**Para qué sirve:** traer un usuario puntual cuando ya se conoce su `id`. Devuelve también a los usuarios dados de baja.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del usuario |

**Ejemplo de uso**
```bash
curl http://localhost:8080/api/usuarios/1
```

**200 OK**: objeto `Usuario`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 404 | El `id` no existe | `{ "codigo": "RECURSO_NO_ENCONTRADO", "mensaje": "No existe un usuario con id 99", ... }` |

## POST — Usuarios

### POST `/api/usuarios` — Crear

**Para qué sirve:** registrar un usuario nuevo (dueño o paseador). Queda con `activo: true`.

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `nombre` | string | sí | No vacío, máx. 80 |
| `apellido` | string | sí | No vacío, máx. 80 |
| `email` | string | sí | Formato `algo@dominio.ext`, máx. 160, único (sin distinguir mayúsculas). Se guarda en minúsculas |
| `password` | string | sí | Entre 8 y 72 caracteres. Se guarda con BCrypt, nunca en texto plano |
| `telefono` | string | no | Opcional. Formato `+54 261 555-1234` (dígitos, espacios, paréntesis y guiones; 6 a 40 caracteres) |
| `rol` | string | sí | `DUENO` \| `PASEADOR`. **`ADMIN` se rechaza** con `400 REGLA_NEGOCIO` |
| `departamentoId` | number | sí | Departamento de domicilio. Debe existir |
| `perfilPaseador` | object | según `rol` | **Obligatorio si `rol` es `PASEADOR`.** Si `rol` es `DUENO` se ignora. Ver tabla siguiente |

**Objeto `perfilPaseador`** (solo cuando `rol` es `PASEADOR`)

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `departamentoOperativoId` | number | sí | Zona donde ofrece el servicio. Puede ser distinto del `departamentoId` (domicilio). Debe existir |
| `experienciaAnios` | number | no | Entero ≥ 0. Si se omite, queda en `0` |
| `descripcion` | string | no | Máx. 500 caracteres |

**Ejemplo de uso**

1. Dueño con todos los datos:
   ```bash
   curl -X POST http://localhost:8080/api/usuarios \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Lucía",
       "apellido": "Gómez",
       "email": "lucia@example.com",
       "password": "clave1234",
       "telefono": "2614567890",
       "rol": "DUENO",
       "departamentoId": 1
     }'
   ```

2. Paseador, con perfil de paseador obligatorio:
   ```bash
   curl -X POST http://localhost:8080/api/usuarios \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Martín",
       "apellido": "Rojas",
       "email": "martin@example.com",
       "password": "clave1234",
       "rol": "PASEADOR",
       "departamentoId": 3,
       "perfilPaseador": {
         "departamentoOperativoId": 3,
         "experienciaAnios": 2,
         "descripcion": "Paseo perros grandes y chicos, disponible por la tarde"
       }
     }'
   ```

**201 Created** (ejemplo 1)
```json
{
  "id": 1,
  "nombre": "Lucía",
  "apellido": "Gómez",
  "email": "lucia@example.com",
  "telefono": "2614567890",
  "rol": "DUENO",
  "departamentoId": 1,
  "departamentoNombre": "Capital",
  "activo": true,
  "createdAt": "2026-09-18T14:30:00.123456"
}
```

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Uno o varios campos inválidos (se juntan todos los mensajes) | `{ "codigo": "VALIDACION", "mensaje": "El email no tiene un formato válido, La contraseña debe tener entre 8 y 72 caracteres", ... }` |
| 400 `VALIDACION` | JSON mal formado o `rol` inexistente | `El cuerpo de la petición falta, está mal formado o tiene un valor inválido` |
| 400 `REGLA_NEGOCIO` | Email repetido | `Ya existe un usuario con ese email` |
| 400 `REGLA_NEGOCIO` | `rol: "ADMIN"` | `No se puede crear un usuario con rol ADMIN por este medio` |
| 400 `REGLA_NEGOCIO` | `rol: "PASEADOR"` sin `perfilPaseador` | `El perfil de paseador es obligatorio para el rol PASEADOR` |
| 404 `RECURSO_NO_ENCONTRADO` | `departamentoId` inexistente | `No existe un departamento con id 99` |
| 404 `RECURSO_NO_ENCONTRADO` | `perfilPaseador.departamentoOperativoId` inexistente | `No existe un departamento con id 99` |

## PUT — Usuarios

### PUT `/api/usuarios/{id}` — Actualizar

**Para qué sirve:** modificar los datos personales de un usuario (nombre, apellido, teléfono y domicilio). **No permite cambiar `email`, `password` ni `rol`.** Reemplaza los cuatro campos: si se omite `telefono`, queda en `null`.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del usuario a modificar |

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `nombre` | string | sí | No vacío, máx. 80 |
| `apellido` | string | sí | No vacío, máx. 80 |
| `telefono` | string | no | Mismo formato que en el POST. Si se omite, queda en `null` |
| `departamentoId` | number | sí | Debe existir |

**Ejemplos de uso**

1. Cambiar teléfono y departamento:
   ```bash
   curl -X PUT http://localhost:8080/api/usuarios/1 \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Lucía",
       "apellido": "Gómez",
       "telefono": "2614000000",
       "departamentoId": 2
     }'
   ```

2. Borrar el teléfono (omitirlo):
   ```bash
   curl -X PUT http://localhost:8080/api/usuarios/1 \
     -H "Content-Type: application/json" \
     -d '{ "nombre": "Lucía", "apellido": "Gómez", "departamentoId": 2 }'
   ```

**200 OK**: objeto `Usuario` actualizado.

**Errores**

| HTTP | Caso |
|---|---|
| 400 `VALIDACION` | Campos inválidos o body mal formado |
| 404 `RECURSO_NO_ENCONTRADO` | El usuario o el `departamentoId` no existen (el `mensaje` indica cuál) |

## DELETE — Usuarios

### DELETE `/api/usuarios/{id}` — Desactivar

**Para qué sirve:** dar de baja a un usuario. Es una **baja lógica**: el usuario no se borra, queda con `activo: false`. Sigue apareciendo en `GET /api/usuarios` (por defecto) y en `GET /api/usuarios/{id}`; usar `?activo=true` para listar solo los activos. Llamarlo dos veces sobre el mismo usuario no da error.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del usuario a desactivar |

**Ejemplo de uso**
```bash
curl -X DELETE http://localhost:8080/api/usuarios/1
```

**204 No Content** (sin body)

**Errores**

| HTTP | Caso |
|---|---|
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe |

---

# Módulo 3 — Autenticación

El token es un JWT (HS256) que vence a las **24 horas**. Contiene solo el id del usuario; el rol y si sigue activo se consultan en la base en cada petición, por eso dar de baja a un usuario lo deja afuera de inmediato aunque su token no haya vencido.

**Objeto `AuthResponse`** (lo devuelven register y login)

| Campo | Tipo | Descripción |
|---|---|---|
| `token` | string | Se envía después como `Authorization: Bearer <token>` |
| `usuario` | object | Objeto `Usuario` del módulo 2 |

### POST `/api/auth/register` — Registrarse

**Para qué sirve:** que un dueño o paseador cree su cuenta y quede con sesión iniciada. Público.

**Opciones (body JSON):** mismos campos y reglas que `POST /api/usuarios` (`nombre`, `apellido`, `email`, `password`, `telefono`, `rol`, `departamentoId`, `perfilPaseador`). El `rol` solo puede ser `DUENO` o `PASEADOR`.

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Lucía",
    "apellido": "Gómez",
    "email": "lucia@example.com",
    "password": "clave1234",
    "rol": "DUENO",
    "departamentoId": 1
  }'
```

Para registrarse como paseador, `perfilPaseador` es obligatorio (ver [Módulo 2 — Usuarios](#post-apiusuarios--crear)):

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Martín",
    "apellido": "Rojas",
    "email": "martin@example.com",
    "password": "clave1234",
    "rol": "PASEADOR",
    "departamentoId": 3,
    "perfilPaseador": { "departamentoOperativoId": 3, "experienciaAnios": 2 }
  }'
```

**201 Created**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "usuario": {
    "id": 1,
    "nombre": "Lucía",
    "apellido": "Gómez",
    "email": "lucia@example.com",
    "telefono": null,
    "rol": "DUENO",
    "departamentoId": 1,
    "departamentoNombre": "Capital",
    "activo": true,
    "createdAt": "2026-09-21T21:10:00.123456"
  }
}
```

**Errores:** los mismos que `POST /api/usuarios` (`400 VALIDACION`, `400 REGLA_NEGOCIO` por email repetido o rol `ADMIN`, `404` por departamento inexistente).

### POST `/api/auth/login` — Iniciar sesión

**Para qué sirve:** obtener un token con email y contraseña. Público.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `email` | string | sí | Se compara sin distinguir mayúsculas ni espacios de los extremos |
| `password` | string | sí | |

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{ "email": "lucia@example.com", "password": "clave1234" }'
```

**200 OK:** `AuthResponse` (igual que el registro).

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta el email o la contraseña | `El email es obligatorio, La contraseña es obligatoria` |
| 401 `NO_AUTORIZADO` | Email inexistente, contraseña incorrecta o usuario dado de baja | `Email o contraseña incorrectos` (siempre el mismo, para no revelar qué emails existen) |

### GET `/api/auth/me` — Usuario autenticado

**Para qué sirve:** restaurar la sesión al recargar la página y conocer el rol del usuario. Requiere token.

```bash
curl http://localhost:8080/api/auth/me -H "Authorization: Bearer $TOKEN"
```

**200 OK:** objeto `Usuario`.

**Errores:** `401 NO_AUTORIZADO` si falta el token, venció, fue alterado o el usuario fue dado de baja.

---

# Módulo 4 — Tipos de Servicio

Los `GET` son públicos; crear, modificar y eliminar requiere token de `ADMIN`. Vienen 3 filas cargadas por migración (Paseo, Peluquería, Veterinaria). `requiereDireccion` y `requiereDuracion` son las columnas que RN1 y RN4 leen para decidir si un servicio pide duración o dirección — no hay que hardcodear el `codigo` en el frontend para esa decisión.

**Objeto `TipoServicio`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador |
| `codigo` | string | `PASEO`, `PELUQUERIA` o `VETERINARIA` |
| `nombre` | string | Nombre para mostrar |
| `requiereDireccion` | boolean | `true` en Peluquería y Veterinaria (RN4) |
| `requiereDuracion` | boolean | `true` solo en Paseo (RN1) |

### GET `/api/tipos-servicio` — Listar

**Para qué sirve:** llenar el selector de tipo de servicio al crear una solicitud, y saber si hay que pedir duración o dirección.

> Devuelve un array ordenado por `id`.

```bash
curl http://localhost:8080/api/tipos-servicio
```

**200 OK**
```json
[
  { "id": 1, "codigo": "PASEO", "nombre": "Paseo", "requiereDireccion": false, "requiereDuracion": true },
  { "id": 2, "codigo": "PELUQUERIA", "nombre": "Peluquería", "requiereDireccion": true, "requiereDuracion": false },
  { "id": 3, "codigo": "VETERINARIA", "nombre": "Veterinaria", "requiereDireccion": true, "requiereDuracion": false }
]
```

**Errores:** ninguno propio del endpoint (no admite parámetros).

### GET `/api/tipos-servicio/{id}` — Obtener uno

Público.

```bash
curl http://localhost:8080/api/tipos-servicio/1
```

**200 OK:** objeto `TipoServicio`.

**Errores:** `404 RECURSO_NO_ENCONTRADO` si el `id` no existe (`No existe un tipo de servicio con id 99`).

### POST `/api/tipos-servicio` — Crear

Requiere token de `ADMIN`.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `codigo` | string | sí | No vacío, máx. 20 caracteres, único |
| `nombre` | string | sí | No vacío, máx. 60 caracteres |
| `requiereDireccion` | boolean | sí | |
| `requiereDuracion` | boolean | sí | |

```bash
curl -X POST http://localhost:8080/api/tipos-servicio \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "codigo": "GUARDERIA", "nombre": "Guardería", "requiereDireccion": true, "requiereDuracion": false }'
```

**201 Created:** objeto `TipoServicio`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Campos faltantes o inválidos | Mensaje de cada campo |
| 400 `REGLA_NEGOCIO` | Código repetido | `Ya existe un tipo de servicio con ese código` |

### PUT `/api/tipos-servicio/{id}` — Actualizar

Requiere token de `ADMIN`. Mismo body y reglas que el `POST`. Reemplaza todos los campos.

**200 OK:** objeto `TipoServicio` actualizado. **Errores:** `400 VALIDACION`, `404 RECURSO_NO_ENCONTRADO`, y `400 REGLA_NEGOCIO` con el mensaje genérico de integridad si el código ya lo usa otro tipo.

### DELETE `/api/tipos-servicio/{id}` — Eliminar

Requiere token de `ADMIN`. Borrado físico.

**204 No Content.** **Errores:** `404 RECURSO_NO_ENCONTRADO`; `400 REGLA_NEGOCIO` (`El dato ingresado viola una restricción de integridad`) si hay solicitudes que usan ese tipo.

---

# Módulo 5 — Paseadores

Requiere token de cualquier rol (`401` sin token). Es la vista pública del perfil de un usuario con rol `PASEADOR`: combina datos de `Usuario` (nombre, apellido, teléfono) con los de su `PaseadorPerfil` (zona de trabajo, experiencia, descripción, disponibilidad).

El perfil de paseador se crea automáticamente al registrarse con `rol: "PASEADOR"` (ver [Módulo 2 — Usuarios](#post-apiusuarios--crear)). Además, un `ADMIN` puede crear, modificar o eliminar perfiles con `POST`, `PUT` y `DELETE /api/paseadores`.

**El listado trae solo paseadores disponibles y activos**: `disponible: true` en su perfil y el usuario con `activo: true`. No hay forma de traer los que no cumplen esa condición desde este endpoint.

**Objeto `Paseador`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador del perfil de paseador (no el `id` del usuario) |
| `usuarioId` | number | Identificador del usuario dueño del perfil |
| `nombre` | string | |
| `apellido` | string | |
| `telefono` | string \| null | |
| `departamentoOperativoId` | number | Zona donde ofrece el servicio (RF1). Puede diferir del domicilio |
| `departamentoOperativoNombre` | string | |
| `experienciaAnios` | number | |
| `descripcion` | string \| null | |
| `disponible` | boolean | Siempre `true` en el listado. `GET /{id}` puede devolver `false` |

## GET — Paseadores

### GET `/api/paseadores` — Listar

**Para qué sirve:** RF1, el filtro de paseadores por departamento. Es lo que alimenta la pantalla principal al elegir un departamento.

**Opciones (query)**

| Param | Tipo | Por defecto | Descripción |
|---|---|---|---|
| `departamentoId` | number | — | Departamento operativo. Si se omite, trae paseadores de todos los departamentos |

Ordenados por experiencia, de mayor a menor.

**Ejemplos de uso**

1. Paseadores de Godoy Cruz (departamento 3):
   ```bash
   curl "http://localhost:8080/api/paseadores?departamentoId=3" -H "Authorization: Bearer $TOKEN"
   ```

2. Todos los departamentos:
   ```bash
   curl "http://localhost:8080/api/paseadores" -H "Authorization: Bearer $TOKEN"
   ```

**200 OK** (ejemplo 1)
```json
[
  {
    "id": 1,
    "usuarioId": 5,
    "nombre": "Martín",
    "apellido": "Rojas",
    "telefono": "2614567890",
    "departamentoOperativoId": 3,
    "departamentoOperativoNombre": "Godoy Cruz",
    "experienciaAnios": 5,
    "descripcion": "Paseo perros grandes y chicos",
    "disponible": true
  }
]
```

Si no hay paseadores disponibles en el departamento, devuelve `[]` (no es un error): es el caso que la pantalla principal debe mostrar con un mensaje informativo.

**Errores:** `401 NO_AUTORIZADO` sin token.

### GET `/api/paseadores/{id}` — Obtener uno

**Para qué sirve:** traer el detalle de un paseador puntual (por ejemplo, al abrir su ficha desde el listado).

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador del **perfil** de paseador (el campo `id` del listado, no el `usuarioId`) |

```bash
curl http://localhost:8080/api/paseadores/1 -H "Authorization: Bearer $TOKEN"
```

**200 OK:** objeto `Paseador`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 401 `NO_AUTORIZADO` | Sin token | — |
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe | `No existe un paseador con id 99` |

## POST, PUT y DELETE — Paseadores

### POST `/api/paseadores` — Crear perfil

Requiere token de `ADMIN`. Crea el perfil de un usuario que ya tiene rol `PASEADOR` y todavía no tiene perfil.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `usuarioId` | number | sí | Usuario con rol `PASEADOR`, sin perfil |
| `departamentoOperativoId` | number | sí | Debe existir |
| `experienciaAnios` | number | no | Entero ≥ 0. Si se omite, queda en `0` |
| `descripcion` | string | no | Máx. 500 caracteres |

**201 Created:** objeto `Paseador`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `REGLA_NEGOCIO` | El usuario no es `PASEADOR` | `El usuario indicado no tiene rol PASEADOR` |
| 400 `REGLA_NEGOCIO` | El usuario ya tiene perfil | `El usuario ya tiene un perfil de paseador` |
| 404 `RECURSO_NO_ENCONTRADO` | `usuarioId` o `departamentoOperativoId` inexistentes | `No existe un usuario/departamento con id 99` |

### PUT `/api/paseadores/{id}` — Actualizar perfil

Requiere token de `ADMIN`. `id` es el del perfil.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `departamentoOperativoId` | number | sí | Debe existir |
| `experienciaAnios` | number | sí | Entero ≥ 0 |
| `descripcion` | string | no | Máx. 500 caracteres |
| `disponible` | boolean | sí | Con `false` deja de aparecer en el listado |

**200 OK:** objeto `Paseador`. **Errores:** `400 VALIDACION`, `404 RECURSO_NO_ENCONTRADO`.

### DELETE `/api/paseadores/{id}` — Eliminar perfil

Requiere token de `ADMIN`. Borra el perfil (el usuario sigue existiendo). **204 No Content.** **Errores:** `404 RECURSO_NO_ENCONTRADO`.

---

# Módulo 6 — Mascotas

**Todos los endpoints de este módulo requieren token de `DUENO`** (`401` sin token, `403` con otro rol). Un dueño solo puede ver, editar o borrar **sus propias** mascotas (RN6): no existe forma de listar ni operar sobre las de otro usuario desde esta API.

**Objeto `Mascota`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador |
| `nombre` | string | |
| `especie` | string | `PERRO`, `GATO` u `OTRO` |
| `raza` | string \| null | |
| `edadAnios` | number \| null | |
| `observaciones` | string \| null | |
| `createdAt` | string | Fecha de alta (ISO 8601) |

No incluye `duenoId`: siempre es el usuario autenticado, nunca se recibe ni se puede indicar en el body.

## GET — Mascotas

### GET `/api/mascotas` — Listar las propias

**Para qué sirve:** el ABM de mascotas del dueño, y el selector de mascota al crear una solicitud.

> Devuelve un array ordenado por `nombre`.

```bash
curl http://localhost:8080/api/mascotas -H "Authorization: Bearer $TOKEN"
```

**200 OK**
```json
[
  { "id": 1, "nombre": "Firulais", "especie": "PERRO", "raza": "Mestizo", "edadAnios": 3, "observaciones": null, "createdAt": "2026-09-18T14:30:00.123456" }
]
```

Si el dueño no cargó mascotas todavía, devuelve `[]` (no es un error).

**Errores:** `401 NO_AUTORIZADO` sin token; `403 ACCESO_DENEGADO` si el token no es de `DUENO`.

### GET `/api/mascotas/{id}` — Obtener una propia

```bash
curl http://localhost:8080/api/mascotas/1 -H "Authorization: Bearer $TOKEN"
```

**200 OK:** objeto `Mascota`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 403 `ACCESO_DENEGADO` | La mascota es de otro dueño | `La mascota no pertenece al usuario autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe | `No existe una mascota con id 99` |

## POST — Mascotas

### POST `/api/mascotas` — Crear

**Para qué sirve:** que un dueño cargue una mascota nueva.

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `nombre` | string | sí | No vacío, máx. 80 caracteres |
| `especie` | string | sí | `PERRO` \| `GATO` \| `OTRO` |
| `raza` | string | no | Máx. 80 caracteres |
| `edadAnios` | number | no | Entero ≥ 0 |
| `observaciones` | string | no | Máx. 1000 caracteres |

```bash
curl -X POST http://localhost:8080/api/mascotas \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "nombre": "Firulais", "especie": "PERRO", "raza": "Mestizo", "edadAnios": 3 }'
```

**201 Created:** objeto `Mascota`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 401 `NO_AUTORIZADO` | Sin token | — |
| 403 `ACCESO_DENEGADO` | Token que no es de `DUENO` | — |
| 400 `VALIDACION` | Campos inválidos (nombre vacío, especie inexistente, edad negativa, body mal formado) | Ver mensaje de cada campo |

## PUT — Mascotas

### PUT `/api/mascotas/{id}` — Actualizar

**Para qué sirve:** editar los datos de una mascota propia. Reemplaza todos los campos.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador de la mascota a modificar |

**Opciones (body JSON):** los mismos campos y reglas que el `POST`.

```bash
curl -X PUT http://localhost:8080/api/mascotas/1 \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "nombre": "Firulais", "especie": "PERRO", "raza": "Mestizo", "edadAnios": 4 }'
```

**200 OK:** objeto `Mascota` actualizado.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Campos inválidos o body mal formado | Ver mensaje de cada campo |
| 403 `ACCESO_DENEGADO` | La mascota existe pero es de **otro** dueño | `La mascota no pertenece al usuario autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe | `No existe una mascota con id 99` |

## DELETE — Mascotas

### DELETE `/api/mascotas/{id}` — Eliminar

**Para qué sirve:** borrar una mascota propia. Es un **borrado físico**.

**Opciones (path)**

| Param | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | number | sí | Identificador de la mascota a eliminar |

```bash
curl -X DELETE http://localhost:8080/api/mascotas/1 -H "Authorization: Bearer $TOKEN"
```

**204 No Content** (sin body)

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 403 `ACCESO_DENEGADO` | La mascota es de otro dueño | `La mascota no pertenece al usuario autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe | `No existe una mascota con id 99` |
| 400 `REGLA_NEGOCIO` | La mascota tiene solicitudes | `El dato ingresado viola una restricción de integridad` |

---

# Módulo 7 — Solicitudes de servicio

Núcleo del Sprint 2: el pedido de un dueño hacia un paseador puntual, con doble confirmación (RN2). No tiene paginado: son listados chicos por usuario, ordenados por `createdAt` descendente.

**Objeto `Solicitud`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador |
| `duenoId` | number | Id del usuario dueño |
| `duenoNombre` | string | `nombre apellido` del dueño |
| `paseadorId` | number | Id del usuario paseador (el `usuarioId` de [Módulo 5](#módulo-5--paseadores), no el id del perfil) |
| `paseadorNombre` | string | `nombre apellido` del paseador |
| `mascotaId` | number | |
| `mascotaNombre` | string | |
| `tipoServicioId` | number | |
| `tipoServicioCodigo` | string | `PASEO`, `PELUQUERIA` o `VETERINARIA` |
| `tipoServicioNombre` | string | |
| `estado` | string | Ver máquina de estados más abajo |
| `duracionHoras` | number \| null | Solo si el tipo de servicio `requiereDuracion`. Máximo 2 (RN1) |
| `direccion` | string \| null | Solo si el tipo de servicio `requiereDireccion` (RN4) |
| `createdAt` | string | Fecha de creación (ISO 8601) |

> No existe `fechaServicio`: el pedido es para atender lo antes posible, no se agenda para una fecha futura. Tampoco existe `motivo`/`motivoCancelacion`: rechazar y cancelar no llevan cuerpo.

## Máquina de estados

Implementados en Sprint 2 (`PENDIENTE_PASEADOR`, `ACEPTADO_PASEADOR`, `CONFIRMADO_DUENO`, `CANCELADO`). `EN_CURSO` y `FINALIZADO` ya están reservados en la base (`CHECK` de `solicitudes_servicio`) para el Sprint 3, pero ningún endpoint los produce todavía.

| Estado origen | Acción | Quién | Estado destino |
|---|---|---|---|
| `PENDIENTE_PASEADOR` | `POST .../aceptar` | Paseador destinatario | `ACEPTADO_PASEADOR` |
| `PENDIENTE_PASEADOR` | `POST .../rechazar` | Paseador destinatario | `CANCELADO` |
| `PENDIENTE_PASEADOR` | `POST .../cancelar` | Dueño (el paseador usa `rechazar`) | `CANCELADO` |
| `ACEPTADO_PASEADOR` | `POST .../confirmar` | Dueño | `CONFIRMADO_DUENO` |
| `ACEPTADO_PASEADOR` | `POST .../cancelar` | Dueño o paseador | `CANCELADO` |

Cualquier otra combinación (incluido volver a actuar sobre `CONFIRMADO_DUENO` o `CANCELADO`) devuelve `409 TRANSICION_INVALIDA`.

## POST — Crear

### POST `/api/solicitudes` — Crear

Requiere token de `DUENO`.

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `paseadorId` | number | sí | Debe ser el id de un usuario con rol `PASEADOR` activo |
| `mascotaId` | number | sí | Debe pertenecer al dueño autenticado (RN6) |
| `tipoServicioId` | number | sí | |
| `duracionHoras` | number | según el tipo | Obligatoria si `tipoServicio.requiereDuracion`. Mayor a 0 y hasta 2 (RN1) |
| `direccion` | string | según el tipo | Obligatoria si `tipoServicio.requiereDireccion` (RN4). Máx. 200 caracteres |

**Ejemplo de uso (Paseo)**
```bash
curl -X POST http://localhost:8080/api/solicitudes \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "paseadorId": 6, "mascotaId": 3, "tipoServicioId": 1, "duracionHoras": 1.5 }'
```

**Ejemplo de uso (Peluquería/Veterinaria)**
```bash
curl -X POST http://localhost:8080/api/solicitudes \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "paseadorId": 6, "mascotaId": 3, "tipoServicioId": 2, "direccion": "San Martín 123" }'
```

**201 Created**
```json
{
  "id": 3,
  "duenoId": 5,
  "duenoNombre": "Test Frontend",
  "paseadorId": 6,
  "paseadorNombre": "Martina Paseadora",
  "mascotaId": 3,
  "mascotaNombre": "Firulais",
  "tipoServicioId": 1,
  "tipoServicioCodigo": "PASEO",
  "tipoServicioNombre": "Paseo",
  "estado": "PENDIENTE_PASEADOR",
  "duracionHoras": 1.5,
  "direccion": null,
  "createdAt": "2026-09-28T22:33:55.266976"
}
```

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta `paseadorId`, `mascotaId` o `tipoServicioId`, o `duracionHoras` ≤ 0 | Mensaje del campo correspondiente |
| 400 `REGLA_NEGOCIO` | El `paseadorId` no corresponde a un usuario `PASEADOR` activo | `El usuario indicado no es un paseador activo` |
| 400 `REGLA_NEGOCIO` | Falta `duracionHoras` en un tipo que la requiere | `La duración es obligatoria para este tipo de servicio` |
| 400 `REGLA_NEGOCIO` | `duracionHoras` mayor a 2 (RN1) | `La duración del paseo no puede superar las 2 horas` |
| 400 `REGLA_NEGOCIO` | Falta `direccion` en un tipo que la requiere (RN4) | `La dirección es obligatoria para este tipo de servicio` |
| 403 `ACCESO_DENEGADO` | La mascota es de otro dueño (RN6) | `La mascota no pertenece al usuario autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | `mascotaId`, `paseadorId` o `tipoServicioId` inexistentes | `No existe una mascota/un paseador/un tipo de servicio con id 99` |

## GET — Listados y detalle

### GET `/api/solicitudes` — Listar todas

Requiere token de `ADMIN`. Devuelve todas las solicitudes, ordenadas por fecha de creación descendente.

```bash
curl http://localhost:8080/api/solicitudes -H "Authorization: Bearer $TOKEN"
```

### GET `/api/solicitudes/mias` — Listar las propias

Requiere token de `DUENO`. Devuelve un array con todas las solicitudes del dueño autenticado, sin importar el estado, ordenadas por fecha de creación descendente.

```bash
curl http://localhost:8080/api/solicitudes/mias -H "Authorization: Bearer $TOKEN"
```

**200 OK**: array de `Solicitud`. `[]` si todavía no hizo ninguna.

### GET `/api/solicitudes/recibidas` — Listar las recibidas

Requiere token de `PASEADOR`. Mismo formato, filtrado por `paseadorId`.

```bash
curl http://localhost:8080/api/solicitudes/recibidas -H "Authorization: Bearer $TOKEN"
```

### GET `/api/solicitudes/{id}` — Obtener una

Requiere token. Sin restricción de rol: alcanza con ser el dueño o el paseador de esa solicitud puntual.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe | `No existe una solicitud con id 99` |
| 403 `ACCESO_DENEGADO` | El usuario autenticado no es el dueño ni el paseador de esa solicitud | `No tiene permiso para ver esta solicitud` |

## PUT y DELETE

### PUT `/api/solicitudes/{id}` — Modificar

Requiere token de `DUENO`, y debe ser el dueño de la solicitud. **Solo mientras está en `PENDIENTE_PASEADOR`**: una vez que el paseador aceptó, las condiciones ya no se pueden cambiar (RN2). No permite cambiar el estado, el paseador, la mascota ni el tipo de servicio.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `duracionHoras` | number | según el tipo | Mismas reglas que al crear (RN1) |
| `direccion` | string | según el tipo | Mismas reglas que al crear (RN4) |

```bash
curl -X PUT http://localhost:8080/api/solicitudes/3 \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "duracionHoras": 1 }'
```

**200 OK:** objeto `Solicitud`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `REGLA_NEGOCIO` | La solicitud ya no está pendiente | `Solo se puede modificar una solicitud pendiente de aceptación` |
| 400 `REGLA_NEGOCIO` | Duración o dirección inválidas | Los mismos mensajes que al crear |
| 403 `ACCESO_DENEGADO` | La solicitud es de otro dueño | `La solicitud no pertenece al usuario autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | El `id` no existe | `No existe una solicitud con id 99` |

### DELETE `/api/solicitudes/{id}` — Eliminar

Requiere token de `ADMIN`. Borrado físico, en cualquier estado. Para que un usuario dé de baja una solicitud se usa `cancelar`.

**204 No Content.** **Errores:** `404 RECURSO_NO_ENCONTRADO`.

## POST — Transiciones de estado

### POST `/api/solicitudes/{id}/aceptar` — Aceptar (RN2)

Requiere token de `PASEADOR`, y debe ser el paseador destinatario. Cuerpo vacío. `PENDIENTE_PASEADOR` → `ACEPTADO_PASEADOR`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 403 `ACCESO_DENEGADO` | La solicitud no fue dirigida a este paseador | `La solicitud no está dirigida al paseador autenticado` |
| 409 `TRANSICION_INVALIDA` | El estado actual no es `PENDIENTE_PASEADOR` | `No se puede aceptar una solicitud en estado X` |

### POST `/api/solicitudes/{id}/rechazar` — Rechazar

Requiere token de `PASEADOR` destinatario. Cuerpo vacío (no lleva motivo). `PENDIENTE_PASEADOR` → `CANCELADO`. Mismos errores que `aceptar`, con el mensaje de transición ajustado a "rechazar".

### POST `/api/solicitudes/{id}/confirmar` — Confirmar (RN2)

Requiere token de `DUENO`, y debe ser el dueño de la solicitud. Cuerpo vacío. `ACEPTADO_PASEADOR` → `CONFIRMADO_DUENO`. Es el cierre de la validación mutua: recién acá el servicio queda pactado.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 403 `ACCESO_DENEGADO` | La solicitud es de otro dueño | `La solicitud no pertenece al usuario autenticado` |
| 409 `TRANSICION_INVALIDA` | El estado actual no es `ACEPTADO_PASEADOR` | `No se puede confirmar una solicitud en estado X` |

### POST `/api/solicitudes/{id}/cancelar` — Cancelar

Requiere token, sin rol fijo: puede llamarlo el dueño o el paseador, pero con una regla adicional según el estado. Cuerpo vacío (no lleva motivo).

| Estado actual | Quién puede cancelar |
|---|---|
| `PENDIENTE_PASEADOR` | Solo el dueño (el paseador usa `rechazar`) |
| `ACEPTADO_PASEADOR` | Dueño o paseador |
| Cualquier otro | Nadie: `409 TRANSICION_INVALIDA` |

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 403 `ACCESO_DENEGADO` | El paseador intenta cancelar en `PENDIENTE_PASEADOR` | `Solo el dueño puede cancelar una solicitud pendiente de aceptación` |
| 403 `ACCESO_DENEGADO` | El usuario no es el dueño ni el paseador de la solicitud | `No tiene permiso para operar sobre esta solicitud` |
| 409 `TRANSICION_INVALIDA` | El estado no es `PENDIENTE_PASEADOR` ni `ACEPTADO_PASEADOR` | `No se puede cancelar una solicitud en estado X` |

---

**Próximo (Sprint 3, no implementado):** iniciar/finalizar el servicio y las actualizaciones de estado cada 30 minutos (RF5, RF7). Propuesta completa en `PROYECTO.md`, sección 7.10 — antes de codear hay que confirmarla con el equipo, sobre todo la tolerancia de la alerta.
