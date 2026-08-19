-- V3__indices_unicos_sin_distinguir_mayusculas.sql
-- La aplicación ya compara email y nombre sin distinguir mayúsculas; esto lo garantiza también
-- la base de datos (evita duplicados por condiciones de carrera entre dos peticiones simultáneas).
CREATE UNIQUE INDEX uq_usuarios_email_lower ON usuarios (lower(email));
CREATE UNIQUE INDEX uq_departamentos_nombre_lower ON departamentos (lower(nombre));
