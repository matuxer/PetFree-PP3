-- V6__crear_mascotas.sql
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
