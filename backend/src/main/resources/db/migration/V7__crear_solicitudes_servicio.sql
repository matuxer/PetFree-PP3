-- V7__crear_solicitudes_servicio.sql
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
    -- Incluye EN_CURSO y FINALIZADO (Sprint 3) para no tener que tocar este CHECK más adelante:
    -- Flyway no permite editar una migración ya aplicada.
    CONSTRAINT chk_solicitudes_estado CHECK (estado IN (
        'PENDIENTE_PASEADOR', 'ACEPTADO_PASEADOR', 'CONFIRMADO_DUENO',
        'EN_CURSO', 'FINALIZADO', 'CANCELADO'
    )),
    -- RN1: un paseo no puede superar las 2 horas.
    CONSTRAINT chk_solicitudes_duracion_maxima CHECK (duracion_horas IS NULL OR (duracion_horas > 0 AND duracion_horas <= 2.0))
);

CREATE INDEX idx_solicitudes_dueno ON solicitudes_servicio (dueno_id);
CREATE INDEX idx_solicitudes_paseador ON solicitudes_servicio (paseador_id);
