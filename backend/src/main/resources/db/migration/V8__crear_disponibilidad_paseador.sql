-- V8__crear_disponibilidad_paseador.sql
-- Franjas semanales que se repiten: "lunes de 09:00 a 13:00".
-- paseador_id apunta a usuarios (igual que solicitudes_servicio), no a paseador_perfiles.
CREATE TABLE disponibilidad_paseador (
    id           BIGSERIAL PRIMARY KEY,
    paseador_id  BIGINT     NOT NULL REFERENCES usuarios(id),
    dia_semana   SMALLINT   NOT NULL,
    hora_desde   TIME       NOT NULL,
    hora_hasta   TIME       NOT NULL,
    -- 1 = lunes ... 7 = domingo (igual que java.time.DayOfWeek).
    CONSTRAINT chk_disponibilidad_dia_semana CHECK (dia_semana BETWEEN 1 AND 7),
    CONSTRAINT chk_disponibilidad_horas CHECK (hora_desde < hora_hasta)
);

CREATE INDEX idx_disponibilidad_paseador ON disponibilidad_paseador (paseador_id);
