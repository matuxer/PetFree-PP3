-- V2__crear_usuarios.sql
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
