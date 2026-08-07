-- V1__crear_departamentos.sql
CREATE TABLE departamentos (
    id   BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO departamentos (nombre) VALUES
    ('Capital'), ('General Alvear'), ('Godoy Cruz'), ('Guaymallén'),
    ('Junín'), ('La Paz'), ('Las Heras'), ('Lavalle'), ('Luján de Cuyo'),
    ('Maipú'), ('Malargüe'), ('Rivadavia'), ('San Carlos'), ('San Martín'),
    ('San Rafael'), ('Santa Rosa'), ('Tunuyán'), ('Tupungato');