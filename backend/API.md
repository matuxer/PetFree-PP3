# API — I Want Your Pet Free

URL base (desde el navegador): `http://localhost:8080/api`

- JSON en `camelCase`, fechas en ISO 8601 (`2026-09-18T14:30:00`).
- Los ejemplos usan `curl`. Siempre con `Content-Type: application/json` cuando hay body.
- **Autenticación:** JWT en la cabecera `Authorization: Bearer <token>`. El token se obtiene con `POST /api/auth/login` (después de verificar el mail) y vence a las 24 horas (ver [Módulo 3 — Autenticación](#módulo-3--autenticación)).
- **Quién puede qué:** son públicos `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/verificar`, `POST /api/auth/reenviar-verificacion`, `GET /api/calificaciones/paseador/{id}` y los `GET` de `/api/departamentos` y `/api/tipos-servicio`. **Todo `/api/usuarios`** y los `POST`/`PUT`/`DELETE` de departamentos, tipos de servicio y paseadores son solo para `ADMIN`. Todo `/api/mascotas` es solo para `DUENO`, y solo sobre las mascotas propias. Las solicitudes exigen `DUENO`, `PASEADOR` o `ADMIN` según la acción (ver [Módulo 7](#módulo-7--solicitudes-de-servicio)). Los `GET` de paseadores exigen token de cualquier rol.
- Los ejemplos con `curl` de los módulos 1 y 2 están escritos sin token: donde el endpoint no es público hay que agregar `-H "Authorization: Bearer $TOKEN"`.

## Índice

- [Convenciones generales](#convenciones-generales) — formato de error, códigos HTTP y listados
- [Módulo 1 — Departamentos](#módulo-1--departamentos) — `GET` listar · `GET` por id · `POST` · `PUT` · `DELETE`
- [Módulo 2 — Usuarios](#módulo-2--usuarios) — `GET` listar · `GET` por id · `POST` · `PUT` · `DELETE` (solo `ADMIN`)
- [Módulo 3 — Autenticación](#módulo-3--autenticación) — `POST` register · `POST` verificar · `POST` reenviar-verificacion · `POST` login · `GET` me
- [Módulo 4 — Tipos de Servicio](#módulo-4--tipos-de-servicio) — `GET` listar · `GET` por id (públicos) · `POST` · `PUT` · `DELETE` (solo `ADMIN`)
- [Módulo 5 — Paseadores](#módulo-5--paseadores) — `GET` listar (filtro RF1) · `GET` por id · `POST` · `PUT` · `DELETE` (solo `ADMIN`)
- [Módulo 6 — Mascotas](#módulo-6--mascotas) — `GET` listar · `GET` por id · `POST` · `PUT` · `DELETE` (solo `DUENO`, solo propias)
- [Módulo 7 — Solicitudes de servicio](#módulo-7--solicitudes-de-servicio) — `GET` todas (`ADMIN`) · `POST` crear · `GET` mías/recibidas/por id · `PUT` (dueño, solo pendiente) · `DELETE` (`ADMIN`) · `POST` aceptar/rechazar/confirmar/cancelar (Sprint 2)
- [Módulo 8 — Disponibilidad y calendario](#módulo-8--disponibilidad-y-calendario) — `GET` franjas · `GET` días disponibles · `GET` horarios libres · `PUT` cargar franjas (`PASEADOR`)
- [Módulo 9 — Ciclo del paseo y calificaciones](#módulo-9--ciclo-del-paseo-y-calificaciones) — `POST` iniciar/finalizar (`PASEADOR`) · `POST` calificar (`DUENO`) · `GET` reseñas de un paseador (público)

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
| Auth | POST | `/api/auth/register` | Registrarse (público). Manda el mail de verificación; **no** devuelve token |
| Auth | POST | `/api/auth/verificar` | Verificar el mail con el token del link (público) |
| Auth | POST | `/api/auth/reenviar-verificacion` | Pedir un link de verificación nuevo (público) |
| Auth | POST | `/api/auth/login` | Iniciar sesión (público, solo con el mail verificado). Devuelve token |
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
| Disponibilidad | GET | `/api/paseadores/{paseadorId}/disponibilidad` | Franjas semanales del paseador |
| Disponibilidad | GET | `/api/paseadores/{paseadorId}/dias-disponibles` | Días del mes con horarios libres (calendario) |
| Disponibilidad | GET | `/api/paseadores/{paseadorId}/horarios-libres` | Horas de inicio libres de un día |
| Disponibilidad | PUT | `/api/paseadores/me/disponibilidad` | Reemplazar las franjas propias (`PASEADOR`) |
| Ciclo del paseo | POST | `/api/solicitudes/{id}/iniciar` | Iniciar el paseo (`PASEADOR` asignado) |
| Ciclo del paseo | POST | `/api/solicitudes/{id}/finalizar` | Finalizar el paseo (`PASEADOR` asignado) |
| Calificaciones | POST | `/api/calificaciones/solicitud/{solicitudId}` | Calificar un servicio finalizado (`DUENO`) |
| Calificaciones | GET | `/api/calificaciones/paseador/{paseadorId}` | Reseñas, promedio y cantidad de un paseador (público) |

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
| 403 | `EMAIL_NO_VERIFICADO` | Login con email y contraseña correctos, pero el mail todavía no se verificó |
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
| `emailVerificado` | boolean | `true` cuando el usuario hizo clic en el link del mail de verificación. Sin verificar no puede iniciar sesión |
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

**Verificación de cuenta por mail.** Al registrarse, el usuario recibe un mail con un link a `{frontend}/verificar?token=...` y **no puede iniciar sesión hasta hacer clic**. El token vence a las **24 horas** y sirve **una sola vez**. Los usuarios que existían antes de esta funcionalidad y el admin inicial se consideran verificados. En desarrollo los mails quedan en Mailpit: [http://localhost:8025](http://localhost:8025).

**Objeto `AuthResponse`** (lo devuelve login)

| Campo | Tipo | Descripción |
|---|---|---|
| `token` | string | Se envía después como `Authorization: Bearer <token>` |
| `usuario` | object | Objeto `Usuario` del módulo 2 |

### POST `/api/auth/register` — Registrarse

**Para qué sirve:** que un dueño o paseador cree su cuenta. Público. Crea el usuario sin verificar y le manda el mail de verificación. **Ya no devuelve token:** la sesión se inicia con `login` después de verificar.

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
{ "mensaje": "Te enviamos un mail a lucia@example.com para activar tu cuenta." }
```

Si el servidor de mail no responde, el registro igual se completa (el envío es asíncrono y el error queda en el log); el usuario puede pedir otro link con `reenviar-verificacion`.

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

**200 OK:** `AuthResponse`.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta el email o la contraseña | `El email es obligatorio, La contraseña es obligatoria` |
| 401 `NO_AUTORIZADO` | Email inexistente, contraseña incorrecta o usuario dado de baja | `Email o contraseña incorrectos` (siempre el mismo, para no revelar qué emails existen) |
| 403 `EMAIL_NO_VERIFICADO` | Email y contraseña correctos, pero el mail todavía no se verificó | `Tenés que verificar tu email antes de iniciar sesión. Revisá tu bandeja de entrada.` Se controla **después** de la contraseña, para no revelar qué cuentas están sin verificar |

### POST `/api/auth/verificar` — Verificar el mail

**Para qué sirve:** activar la cuenta con el token del link del mail. Público. Lo llama la página `/verificar` del frontend.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `token` | string | sí | El que viene en el link (`?token=...`) |

```bash
curl -X POST http://localhost:8080/api/auth/verificar \
  -H "Content-Type: application/json" -d '{ "token": "a85e2bc5-3a7b-413e-adc8-f8ca83967640" }'
```

**200 OK:** `{ "mensaje": "Tu cuenta quedó verificada. Ya podés iniciar sesión." }`. Si la cuenta ya estaba verificada (por ejemplo, se recargó la página o se abrió el link otra vez) responde 200 con `Tu cuenta ya está verificada. Ya podés iniciar sesión.`

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta el token | `El token es obligatorio` |
| 400 `REGLA_NEGOCIO` | El token no existe | `El link de verificación no es válido` |
| 400 `REGLA_NEGOCIO` | El link fue reemplazado porque se pidió uno más nuevo | `Este link ya no es válido: pediste uno más nuevo. Usá el último mail que te llegó` |
| 400 `REGLA_NEGOCIO` | Pasaron más de 24 horas | `El link venció. Pedí uno nuevo desde el inicio de sesión` |

### POST `/api/auth/reenviar-verificacion` — Pedir un link nuevo

**Para qué sirve:** mandar otro mail de verificación si no llegó o venció. Público. Invalida los links anteriores. Si al usuario se le mandó un mail hace menos de **1 minuto** no manda otro (evita que se use para llenarle la bandeja a alguien).

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `email` | string | sí | Formato de email |

**200 OK — siempre la misma respuesta**, exista o no el mail, esté o no verificado:

```json
{ "mensaje": "Si el email está registrado y sin verificar, te enviamos un link nuevo." }
```

Si respondiera distinto según el caso, cualquiera podría averiguar qué mails están registrados.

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
| `promedioCalificaciones` | number | Promedio de las calificaciones recibidas (1 a 5). `0` si todavía no tiene. Se calcula con una consulta, no se guarda (ver [Módulo 9](#módulo-9--ciclo-del-paseo-y-calificaciones)) |
| `cantidadCalificaciones` | number | Cantidad de calificaciones recibidas |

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
| `fechaHoraInicio` | string \| null | Turno elegido, hora local de Mendoza sin zona (`2026-12-03T10:00:00`). `null` solo en solicitudes creadas antes del calendario |
| `iniciadoEn` | string \| null | Cuándo el paseador inició el paseo (hora de Mendoza). `null` hasta que se inicia |
| `finalizadoEn` | string \| null | Cuándo el paseador finalizó el paseo (hora de Mendoza). `null` hasta que se finaliza |
| `createdAt` | string | Fecha de creación (ISO 8601) |
| `calificada` | boolean | `true` si el dueño ya calificó el servicio |

> El turno se elige entre los horarios libres del paseador (ver [Módulo 8](#módulo-8--disponibilidad-y-calendario)). No existe `motivo`/`motivoCancelacion`: rechazar y cancelar no llevan cuerpo.

## Máquina de estados

Están implementados todos los estados. `EN_CURSO` y `FINALIZADO` los producen `iniciar` y `finalizar` (ver [Módulo 9](#módulo-9--ciclo-del-paseo-y-calificaciones)). Cada transición le avisa por mail a la otra parte.

| Estado origen | Acción | Quién | Estado destino |
|---|---|---|---|
| `PENDIENTE_PASEADOR` | `POST .../aceptar` | Paseador destinatario | `ACEPTADO_PASEADOR` |
| `PENDIENTE_PASEADOR` | `POST .../rechazar` | Paseador destinatario | `CANCELADO` |
| `PENDIENTE_PASEADOR` | `POST .../cancelar` | Dueño (el paseador usa `rechazar`) | `CANCELADO` |
| `ACEPTADO_PASEADOR` | `POST .../confirmar` | Dueño | `CONFIRMADO_DUENO` |
| `ACEPTADO_PASEADOR` | `POST .../cancelar` | Dueño o paseador | `CANCELADO` |
| `CONFIRMADO_DUENO` | `POST .../iniciar` | Paseador asignado (desde 15 minutos antes del turno) | `EN_CURSO` |
| `EN_CURSO` | `POST .../finalizar` | Paseador asignado | `FINALIZADO` |

Cualquier otra combinación (por ejemplo, finalizar sin haber iniciado, o volver a actuar sobre `FINALIZADO` o `CANCELADO`) devuelve `409 TRANSICION_INVALIDA`.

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
| `fechaHoraInicio` | string | sí | `"2026-12-03T10:00"`, hora local de Mendoza, **sin `Z`**. Tiene que ser futura y dentro de los próximos 60 días, no caer domingo ni feriado, entrar completa en una franja del paseador, y el paseador no puede tener otra solicitud ese día (ver [Módulo 8](#módulo-8--disponibilidad-y-calendario)) |

**Ejemplo de uso (Paseo)**
```bash
curl -X POST http://localhost:8080/api/solicitudes \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "paseadorId": 6, "mascotaId": 3, "tipoServicioId": 1, "duracionHoras": 1.5, "fechaHoraInicio": "2026-12-03T10:00" }'
```

**Ejemplo de uso (Peluquería/Veterinaria)**
```bash
curl -X POST http://localhost:8080/api/solicitudes \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "paseadorId": 6, "mascotaId": 3, "tipoServicioId": 2, "direccion": "San Martín 123", "fechaHoraInicio": "2026-12-03T15:00" }'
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
  "fechaHoraInicio": "2026-12-03T10:00:00",
  "iniciadoEn": null,
  "finalizadoEn": null,
  "createdAt": "2026-09-28T22:33:55.266976",
  "calificada": false
}
```

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta `paseadorId`, `mascotaId`, `tipoServicioId` o `fechaHoraInicio`, o `duracionHoras` ≤ 0 | Mensaje del campo correspondiente |
| 400 `REGLA_NEGOCIO` | La fecha y hora ya pasaron | `El horario elegido ya pasó` |
| 400 `REGLA_NEGOCIO` | La fecha está a más de 60 días | `Solo se pueden pedir turnos dentro de los próximos 60 días` |
| 400 `REGLA_NEGOCIO` | El paseador tiene `disponible = false` | `El paseador no está disponible en este momento` |
| 400 `REGLA_NEGOCIO` | La fecha es domingo | `No se atiende los domingos` |
| 400 `REGLA_NEGOCIO` | La fecha es feriado o día no laborable | `No se atiende ese día: Navidad` |
| 400 `REGLA_NEGOCIO` | El paseador ya tiene una solicitud ese día (en cualquier estado menos cancelada) | `El paseador ya tiene una solicitud ese día` |
| 400 `REGLA_NEGOCIO` | El turno no entra completo en una franja del paseador ese día | `El paseador no atiende en ese día y horario` |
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
| 400 `REGLA_NEGOCIO` | La nueva duración hace que el turno ya no entre en la franja (solo si la solicitud tiene `fechaHoraInicio`) | Los mismos mensajes de turno que al crear |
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
| 400 `REGLA_NEGOCIO` | El paseador ya tiene otro paseo aceptado ese día (dos dueños pidieron el mismo día casi al mismo tiempo y ya aceptó el otro) | `Ya tenés un paseo aceptado ese día` |
| 400 `REGLA_NEGOCIO` | El horario de la solicitud ya pasó (conviene rechazarla) | `El horario de esta solicitud ya pasó` |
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

# Módulo 8 — Disponibilidad y calendario

El paseador carga sus horarios **semanales** (se repiten todas las semanas: "lunes de 09:00 a 13:00") y el dueño, al pedir un servicio, elige un día y un horario libre. Los turnos se ofrecen **cada 30 minutos** y todo el cálculo se hace en el backend, para que la regla viva en un solo lugar.

- Las horas son **hora local de Mendoza**, sin zona horaria: `"2026-12-03T10:00"`. El backend valida "¿ya pasó?" con el reloj de Mendoza (los contenedores corren en UTC).
- **Ojo con el id:** en estas rutas `{paseadorId}` es el id del **usuario** paseador (el `usuarioId` de [Módulo 5](#módulo-5--paseadores)), el mismo que usan las solicitudes. No es el id del perfil.
- Los `GET` exigen token de cualquier rol. El `PUT` es solo para `PASEADOR` y siempre opera sobre las franjas propias.

## Reglas del calendario

**Ventana de reserva: 60 días.** Solo se puede pedir turno de hoy a hoy + 60 días, ambos incluidos. Los días fuera de esa ventana no aparecen como disponibles ni como bloqueados. La ventana se mueve cada día.

**Días bloqueados** (no se puede pedir turno, aunque el paseador tenga una franja ese día):

| Tipo | Cuándo | Motivo que se muestra |
|---|---|---|
| `DOMINGO` | Todos los domingos | `Domingo` |
| `FERIADO` | Feriados nacionales, días no laborables y el feriado provincial de Mendoza | El nombre del feriado, por ejemplo `Navidad` |
| `OCUPADO` | El paseador ya tiene una solicitud ese día | `Paseador ocupado` |

- **Feriados.** Los fijos y los trasladables (Ley 27.399) se **calculan** para cualquier año, igual que Carnaval, Jueves Santo y Viernes Santo. Se incluye el 25 de julio, feriado provincial de Mendoza (Ley 4.081). Lo único que se carga a mano son los **días no laborables con fines turísticos** ("puentes"): los fija el Poder Ejecutivo por resolución cada año y no se pueden deducir. Están en `PUENTES_TURISTICOS`, dentro de `Feriados.java`. **2026** está cargado. **2027 todavía no fue decretado**: cuando se publique la resolución hay que agregar sus fechas ahí.
- **Un día, una solicitud.** Un paseador no puede tener dos solicitudes el mismo día. Cuentan las solicitudes en estado `PENDIENTE_PASEADOR`, `ACEPTADO_PASEADOR`, `CONFIRMADO_DUENO`, `EN_CURSO` y `FINALIZADO`. Las `CANCELADO` (rechazadas o canceladas) **no** bloquean el día, así que si el paseador rechaza una solicitud, el día vuelve a estar libre.
- Como una solicitud pendiente ya bloquea el día, el segundo dueño ya no puede pedir ese día mientras el paseador no responda. Al aceptar se vuelve a controlar igual (ver abajo), por si dos pedidos entraron casi al mismo tiempo.

**Objeto `Franja`**

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador |
| `diaSemana` | number | `1` = lunes ... `6` = sábado. El `7` (domingo) no se admite |
| `horaDesde` | string | `"HH:mm"` |
| `horaHasta` | string | `"HH:mm"`. Siempre mayor que `horaDesde` |

**Reglas de las franjas:** `horaDesde` < `horaHasta`; no puede haber franjas superpuestas el mismo día (dos franjas que solo se tocan, como 09:00-13:00 y 13:00-14:00, sí se aceptan); no se pueden cargar franjas los domingos; máximo 50 franjas. Los segundos se descartan.

**Reglas del turno** (se aplican al crear una solicitud y al modificar su duración):

- Tiene que ser futuro y estar dentro de los próximos 60 días.
- No puede caer domingo ni feriado.
- El paseador tiene que estar `disponible` (flag del perfil) y no tener otra solicitud ese día.
- Tiene que entrar **completo** dentro de una franja de ese día de la semana.
- Los servicios sin duración (peluquería, veterinaria) ocupan 1 hora.

**Al aceptar** (`POST /api/solicitudes/{id}/aceptar`) se vuelve a controlar que el horario no haya pasado y que el paseador no tenga **otro paseo ya aceptado** (`ACEPTADO_PASEADOR`, `CONFIRMADO_DUENO`, `EN_CURSO` o `FINALIZADO`) ese día. Otra solicitud todavía pendiente no impide aceptar.

## GET — Consultas

### GET `/api/paseadores/{paseadorId}/disponibilidad` — Franjas del paseador

Devuelve las franjas ordenadas por día y hora.

```bash
curl http://localhost:8080/api/paseadores/2/disponibilidad -H "Authorization: Bearer $TOKEN"
```

**200 OK**
```json
[
  { "id": 1, "diaSemana": 1, "horaDesde": "09:00", "horaHasta": "13:00" },
  { "id": 2, "diaSemana": 4, "horaDesde": "15:00", "horaHasta": "19:00" }
]
```

**Errores:** `404 RECURSO_NO_ENCONTRADO` si el id no es de un paseador activo.

### GET `/api/paseadores/{paseadorId}/dias-disponibles` — Un mes del calendario

Alimenta el calendario del dueño. Devuelve los días del mes con **al menos un horario libre** para la duración pedida, los días **bloqueados** con su motivo y hasta cuándo se puede reservar. Si el paseador tiene `disponible = false`, `disponibles` y `bloqueados` vienen vacíos.

| Parámetro | Obligatorio | Descripción |
|---|---|---|
| `mes` | sí | `AAAA-MM`, por ejemplo `2026-12` |
| `duracion` | no | Horas del turno. Por defecto `1`. Mayor a 0 y hasta 2 |

```bash
curl "http://localhost:8080/api/paseadores/2/dias-disponibles?mes=2026-12&duracion=1" -H "Authorization: Bearer $TOKEN"
```

**200 OK**
```json
{
  "reservaDesde": "2026-11-28",
  "reservaHasta": "2027-01-27",
  "disponibles": ["2026-12-02", "2026-12-09", "2026-12-14"],
  "bloqueados": [
    { "fecha": "2026-12-03", "tipo": "OCUPADO", "motivo": "Paseador ocupado" },
    { "fecha": "2026-12-06", "tipo": "DOMINGO", "motivo": "Domingo" },
    { "fecha": "2026-12-08", "tipo": "FERIADO", "motivo": "Inmaculada Concepción de María" }
  ]
}
```

Los días anteriores a `reservaDesde` y posteriores a `reservaHasta` no aparecen en ninguna de las dos listas. Un día que no está en ninguna lista es un día en que el paseador simplemente no atiende (sin franja) o ya no le quedan horarios libres.

### GET `/api/paseadores/{paseadorId}/horarios-libres` — Horarios libres de un día

Devuelve las horas de inicio posibles ese día, cada 30 minutos. Descarta los horarios que ya pasaron (si la fecha es hoy). Devuelve la lista vacía si el día está bloqueado, fuera de la ventana de 60 días o el paseador no está disponible.

| Parámetro | Obligatorio | Descripción |
|---|---|---|
| `fecha` | sí | `AAAA-MM-DD`, por ejemplo `2026-12-03` |
| `duracion` | no | Horas del turno. Por defecto `1`. Mayor a 0 y hasta 2 |

```bash
curl "http://localhost:8080/api/paseadores/2/horarios-libres?fecha=2026-12-09&duracion=1.5" -H "Authorization: Bearer $TOKEN"
```

**200 OK**
```json
["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]
```

**Errores (los dos `GET` de consulta)**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta `mes` / `fecha`, o el valor tiene formato inválido | `Falta el parámetro obligatorio 'fecha'` / `El parámetro 'fecha' tiene un valor inválido` |
| 400 `REGLA_NEGOCIO` | `duracion` ≤ 0 o mayor a 2 | `La duración debe ser mayor a 0 y de hasta 2 horas` |
| 404 `RECURSO_NO_ENCONTRADO` | El id no es de un paseador activo | `No existe un paseador con id 99` |

## PUT — Cargar la disponibilidad

### PUT `/api/paseadores/me/disponibilidad` — Reemplazar las franjas propias

Requiere token de `PASEADOR`. **Reemplaza todas** las franjas del paseador autenticado por la lista que se envía (una lista vacía las borra todas). Devuelve las franjas guardadas, ordenadas.

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `franjas` | array | sí | Hasta 50 elementos. Puede ir vacío |
| `franjas[].diaSemana` | number | sí | Entre 1 (lunes) y 6 (sábado) |
| `franjas[].horaDesde` | string | sí | `"HH:mm"` |
| `franjas[].horaHasta` | string | sí | `"HH:mm"`. Mayor que `horaDesde` |

```bash
curl -X PUT http://localhost:8080/api/paseadores/me/disponibilidad \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "franjas": [
        { "diaSemana": 1, "horaDesde": "09:00", "horaHasta": "13:00" },
        { "diaSemana": 4, "horaDesde": "15:00", "horaHasta": "19:00" }
      ] }'
```

**200 OK:** la lista de `Franja` guardadas.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta `franjas`, `diaSemana` fuera de 1-7, falta una hora o tiene formato inválido, más de 50 franjas | Mensaje del campo correspondiente |
| 400 `REGLA_NEGOCIO` | `diaSemana` = 7 (domingo) | `Los domingos no se atiende: no se pueden cargar franjas ese día` |
| 400 `REGLA_NEGOCIO` | `horaDesde` no es anterior a `horaHasta` | `El lunes: la hora de inicio tiene que ser anterior a la hora de fin` |
| 400 `REGLA_NEGOCIO` | Dos franjas se superponen el mismo día | `Hay franjas superpuestas el martes` |
| 403 `ACCESO_DENEGADO` | El token no es de un `PASEADOR` | `No tiene permiso para realizar esta acción` |

---

# Módulo 9 — Ciclo del paseo y calificaciones

Cierra la máquina de estados: después de `CONFIRMADO_DUENO`, el paseador **inicia** el paseo (`EN_CURSO`) y lo **finaliza** (`FINALIZADO`). Con el servicio finalizado, el dueño lo **califica** de 1 a 5 una sola vez.

```
CONFIRMADO_DUENO --iniciar--> EN_CURSO --finalizar--> FINALIZADO --(dueño califica)
```

- Las horas (`iniciadoEn`, `finalizadoEn`) y la regla de los 15 minutos usan el **reloj de Mendoza**, igual que el calendario.
- En la ruta de reseñas, `{paseadorId}` es el id del **usuario** paseador (`usuarioId`), no el id del perfil.
- El promedio **no se guarda en una columna**: se calcula con `AVG(puntaje)` cada vez que se pide. Así siempre está al día y no hay que mantenerlo sincronizado.

## POST — Iniciar y finalizar

### POST `/api/solicitudes/{id}/iniciar` — Iniciar el paseo

Requiere token de `PASEADOR`, y tiene que ser el paseador asignado. Cuerpo vacío. `CONFIRMADO_DUENO` → `EN_CURSO` y guarda `iniciadoEn`. Se habilita **15 minutos antes** de `fechaHoraInicio`. Las solicitudes sin fecha (anteriores al calendario) se pueden iniciar en cualquier momento.

**200 OK:** la `Solicitud` actualizada.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `REGLA_NEGOCIO` | Faltan más de 15 minutos para el turno | `Todavía no podés iniciar el paseo: se habilita 15 minutos antes del turno` |
| 403 `ACCESO_DENEGADO` | La solicitud es de otro paseador | `La solicitud no está dirigida al paseador autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | No existe la solicitud | `No existe una solicitud con id X` |
| 409 `TRANSICION_INVALIDA` | El estado no es `CONFIRMADO_DUENO` | `No se puede iniciar una solicitud en estado X` |

### POST `/api/solicitudes/{id}/finalizar` — Finalizar el paseo

Requiere token de `PASEADOR`, y tiene que ser el paseador asignado. Cuerpo vacío. `EN_CURSO` → `FINALIZADO` y guarda `finalizadoEn`.

**200 OK:** la `Solicitud` actualizada.

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 403 `ACCESO_DENEGADO` | La solicitud es de otro paseador | `La solicitud no está dirigida al paseador autenticado` |
| 404 `RECURSO_NO_ENCONTRADO` | No existe la solicitud | `No existe una solicitud con id X` |
| 409 `TRANSICION_INVALIDA` | El estado no es `EN_CURSO` (por ejemplo, finalizar sin haber iniciado) | `No se puede finalizar una solicitud en estado X` |

## POST — Calificar

### POST `/api/calificaciones/solicitud/{solicitudId}` — Calificar un servicio

Requiere token de `DUENO`, y tiene que ser el dueño de la solicitud. La solicitud tiene que estar `FINALIZADO` y no tener calificación. La base lo garantiza también con un `UNIQUE` sobre `solicitud_id` y un `CHECK` de 1 a 5 sobre `puntaje`.

**Opciones (body JSON)**

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `puntaje` | number | sí | Entero entre 1 y 5 |
| `comentario` | string | no | Hasta 500 caracteres |

```bash
curl -X POST http://localhost:8080/api/calificaciones/solicitud/11 \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{ "puntaje": 5, "comentario": "Muy puntual y cariñosa con Firulais" }'
```

**201 Created:**

```json
{
  "id": 1,
  "solicitudId": 11,
  "duenoId": 4,
  "duenoNombre": "Juan Pérez",
  "paseadorId": 6,
  "paseadorNombre": "Martina Paseadora",
  "puntaje": 5,
  "comentario": "Muy puntual y cariñosa con Firulais",
  "createdAt": "2026-12-02T13:45:10.123456"
}
```

**Errores**

| HTTP | Caso | Respuesta |
|---|---|---|
| 400 `VALIDACION` | Falta `puntaje`, es menor que 1 o mayor que 5, o el comentario supera 500 caracteres | Mensaje del campo correspondiente |
| 400 `REGLA_NEGOCIO` | La solicitud ya tiene calificación | `Esta solicitud ya tiene una calificación` |
| 403 `ACCESO_DENEGADO` | La solicitud es de otro dueño | `No tenés permiso para calificar esta solicitud` |
| 403 `ACCESO_DENEGADO` | El token no es de un `DUENO` | `No tiene permiso para realizar esta acción` |
| 404 `RECURSO_NO_ENCONTRADO` | No existe la solicitud | `No existe una solicitud con id X` |
| 409 `TRANSICION_INVALIDA` | La solicitud no está `FINALIZADO` | `Solo se pueden calificar solicitudes finalizadas` |

## GET — Reseñas

### GET `/api/calificaciones/paseador/{paseadorId}` — Reseñas de un paseador

Público (no requiere token). Devuelve el promedio, la cantidad y la lista de calificaciones, de la más nueva a la más vieja.

```json
{
  "paseadorId": 6,
  "promedio": 4.5,
  "cantidad": 2,
  "calificaciones": [ { "id": 2, "solicitudId": 14, "puntaje": 4, "comentario": null, "duenoNombre": "Ana Martínez", "...": "..." } ]
}
```

Si el paseador no tiene calificaciones devuelve `promedio: 0`, `cantidad: 0` y la lista vacía.
