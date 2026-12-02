-- V14__verificacion_email.sql
-- Verificación de cuenta por mail: el usuario no puede iniciar sesión hasta hacer clic en el link.
-- (Iba a ser V10; se usó V14 porque las bases de desarrollo ya estaban en V13 y Flyway no acepta
-- una migración con número menor a la última aplicada.)

ALTER TABLE usuarios ADD COLUMN email_verificado BOOLEAN NOT NULL DEFAULT FALSE;

-- Los usuarios que ya existían (y el admin) se dan por verificados para no dejarlos afuera.
UPDATE usuarios SET email_verificado = TRUE;

-- Un token por cada mail de verificación enviado. Vence a las 24 horas y sirve una sola vez.
CREATE TABLE tokens_verificacion (
    id          BIGSERIAL    PRIMARY KEY,
    usuario_id  BIGINT       NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token       VARCHAR(64)  NOT NULL UNIQUE,
    expira_en   TIMESTAMP    NOT NULL,
    usado       BOOLEAN      NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_tokens_verificacion_usuario ON tokens_verificacion (usuario_id);
