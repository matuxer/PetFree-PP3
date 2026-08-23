-- V5__crear_paseador_perfiles.sql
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
