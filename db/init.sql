-- =========================================================
--  init.sql - Script de inicialización de la base de datos
--  Base de datos: PostgreSQL 17
--  Docker lo ejecuta automáticamente la primera vez que se
--  crea el contenedor (carpeta /docker-entrypoint-initdb.d).
--  También se puede correr a mano:
--    docker exec -i mis-pendientes-db psql -U mispendientes -d mis_pendientes < db/init.sql
-- =========================================================

-- ---------- Tabla 1: materias ----------
-- Catálogo de materias. El nombre no se puede repetir.
CREATE TABLE IF NOT EXISTS materias (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre     VARCHAR(60)  NOT NULL,
    creada_en  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_materias_nombre UNIQUE (nombre)
);

-- ---------- Tabla 2: tareas ----------
-- Cada tarea puede pertenecer a una materia (relación uno a muchos:
-- una materia tiene muchas tareas).
CREATE TABLE IF NOT EXISTS tareas (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo          VARCHAR(120) NOT NULL,
    materia_id      INTEGER,
    fecha_entrega   DATE,
    hecha           BOOLEAN      NOT NULL DEFAULT false,
    creada_en       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    actualizada_en  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_tareas_titulo_no_vacio CHECK (length(trim(titulo)) > 0),
    -- Llave foránea: si se borra la materia, la tarea se queda sin materia
    CONSTRAINT fk_tareas_materia FOREIGN KEY (materia_id)
        REFERENCES materias (id) ON DELETE SET NULL
);

-- ---------- Índices ----------
-- Acelera la unión (JOIN) entre tareas y materias
CREATE INDEX IF NOT EXISTS idx_tareas_materia_id ON tareas (materia_id);
-- Acelera el orden de la lista: primero pendientes, luego por fecha
CREATE INDEX IF NOT EXISTS idx_tareas_hecha_fecha ON tareas (hecha, fecha_entrega);

-- ---------- Datos iniciales ----------
INSERT INTO materias (nombre) VALUES
    ('Desarrollo de Aplicaciones Web y Móviles'),
    ('Cómputo en la Nube'),
    ('Bases de Datos')
ON CONFLICT (nombre) DO NOTHING;
