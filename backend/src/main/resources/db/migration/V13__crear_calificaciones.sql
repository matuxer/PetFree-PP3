CREATE TABLE calificaciones (
    id              BIGSERIAL       PRIMARY KEY,
    solicitud_id    BIGINT          NOT NULL UNIQUE REFERENCES solicitudes_servicio(id),
    dueno_id        BIGINT          NOT NULL REFERENCES usuarios(id),
    paseador_id     BIGINT          NOT NULL REFERENCES usuarios(id),
    puntaje         SMALLINT        NOT NULL,
    comentario      VARCHAR(500),
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_calificaciones_puntaje
        CHECK (puntaje BETWEEN 1 AND 5)
);

CREATE INDEX idx_calificaciones_paseador
    ON calificaciones (paseador_id);

CREATE INDEX idx_calificaciones_dueno
    ON calificaciones (dueno_id);