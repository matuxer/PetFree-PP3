-- V9__agregar_fecha_hora_a_solicitudes.sql
-- Opcional (sin NOT NULL): las solicitudes anteriores a esta migración no tienen fecha.
ALTER TABLE solicitudes_servicio ADD COLUMN fecha_hora_inicio TIMESTAMP;

-- Sirve para buscar rápido los turnos de un paseador en un día.
CREATE INDEX idx_solicitudes_paseador_fecha ON solicitudes_servicio (paseador_id, fecha_hora_inicio);
