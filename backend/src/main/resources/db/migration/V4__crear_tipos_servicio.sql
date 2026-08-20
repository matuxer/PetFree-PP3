-- V4__crear_tipos_servicio.sql
CREATE TABLE tipos_servicio (
    id                  BIGSERIAL   PRIMARY KEY,
    codigo              VARCHAR(20) NOT NULL UNIQUE,
    nombre              VARCHAR(60) NOT NULL,
    requiere_direccion  BOOLEAN     NOT NULL DEFAULT FALSE,
    requiere_duracion   BOOLEAN     NOT NULL DEFAULT FALSE
);

INSERT INTO tipos_servicio (codigo, nombre, requiere_direccion, requiere_duracion) VALUES
    ('PASEO',       'Paseo',       FALSE, TRUE),
    ('PELUQUERIA',  'Peluquería',  TRUE,  FALSE),
    ('VETERINARIA', 'Veterinaria', TRUE,  FALSE);
