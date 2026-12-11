/* =========================================================
   db.js - Conexión a PostgreSQL con el paquete "pg"
   Usa un "pool": un grupo de conexiones que se reutilizan.
   Los datos de conexión vienen del archivo .env
   ========================================================= */

const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PUERTO),
  database: process.env.DB_NOMBRE,
  user: process.env.DB_USUARIO,
  password: process.env.DB_CLAVE,
  max: 10
});

// Comprueba la conexión y regresa la versión del servidor
async function verificarConexion() {
  const { rows } = await pool.query(
    `SELECT current_database() AS base,
            current_user       AS usuario,
            split_part(version(), ' ', 2) AS version,
            (SELECT count(*) FROM information_schema.tables
              WHERE table_schema = 'public') AS tablas`
  );
  return rows[0];
}

module.exports = { pool, verificarConexion };
