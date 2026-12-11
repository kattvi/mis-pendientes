/* =========================================================
   rutas/tareas.js - API REST de tareas y materias
     GET    /api/tareas          Lista todas las tareas
     POST   /api/tareas          Crea una tarea
     PATCH  /api/tareas/:id      Marca o desmarca una tarea como hecha
     DELETE /api/tareas/:id      Borra una tarea
     GET    /api/materias        Lista las materias (para sugerencias)
   Las entradas se validan con express-validator y las
   consultas usan parámetros ($1, $2...) para evitar
   inyección SQL.
   ========================================================= */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { pool } = require('../db');

const router = express.Router();

// Columnas que se regresan al navegador (la fecha como texto AAAA-MM-DD)
const SELECCION_TAREA = `
  SELECT t.id,
         t.titulo,
         m.nombre AS materia,
         to_char(t.fecha_entrega, 'YYYY-MM-DD') AS fecha,
         t.hecha
    FROM tareas t
    LEFT JOIN materias m ON m.id = t.materia_id`;

// Si alguna validación falló, responde 400 con la lista de errores
function revisarValidacion(req, res, next) {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({
      error: 'Datos no válidos',
      detalles: errores.array().map(e => ({ campo: e.path, mensaje: e.msg }))
    });
  }
  next();
}

const validarId = param('id').isInt({ min: 1 }).withMessage('El id debe ser un número entero').toInt();

// ---------- GET /api/tareas ----------
router.get('/tareas', async (req, res) => {
  const { rows } = await pool.query(
    `${SELECCION_TAREA}
     ORDER BY t.hecha, t.fecha_entrega NULLS LAST, t.id`
  );
  res.json(rows);
});

// ---------- POST /api/tareas ----------
router.post(
  '/tareas',
  body('titulo')
    .isString().withMessage('El título es obligatorio')
    .trim()
    .notEmpty().withMessage('El título es obligatorio')
    .isLength({ max: 120 }).withMessage('El título admite máximo 120 caracteres'),
  body('materia')
    .optional({ values: 'falsy' })
    .isString().trim()
    .isLength({ max: 60 }).withMessage('La materia admite máximo 60 caracteres'),
  body('fecha')
    .optional({ values: 'falsy' })
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('La fecha debe tener el formato AAAA-MM-DD')
    .isLength({ min: 10, max: 10 }).withMessage('La fecha debe tener el formato AAAA-MM-DD'),
  revisarValidacion,
  async (req, res) => {
    const { titulo, materia, fecha } = req.body;
    const cliente = await pool.connect();
    try {
      // Transacción: la materia y la tarea se guardan juntas o no se guarda nada
      await cliente.query('BEGIN');

      // Busca la materia; si no existe, la crea
      let materiaId = null;
      if (materia) {
        const existente = await cliente.query('SELECT id FROM materias WHERE nombre = $1', [materia]);
        const resultado = existente.rowCount > 0 ? existente : await cliente.query(
          `INSERT INTO materias (nombre) VALUES ($1)
           ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre
           RETURNING id`,
          [materia]
        );
        materiaId = resultado.rows[0].id;
      }

      const { rows } = await cliente.query(
        `INSERT INTO tareas (titulo, materia_id, fecha_entrega)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [titulo, materiaId, fecha || null]
      );
      await cliente.query('COMMIT');

      const creada = await pool.query(`${SELECCION_TAREA} WHERE t.id = $1`, [rows[0].id]);
      res.status(201).json(creada.rows[0]);
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }
);

// ---------- PATCH /api/tareas/:id ----------
router.patch(
  '/tareas/:id',
  validarId,
  body('hecha').isBoolean({ strict: true }).withMessage('"hecha" debe ser true o false'),
  revisarValidacion,
  async (req, res) => {
    const { rowCount } = await pool.query(
      'UPDATE tareas SET hecha = $1, actualizada_en = now() WHERE id = $2',
      [req.body.hecha, req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'La tarea no existe' });

    const { rows } = await pool.query(`${SELECCION_TAREA} WHERE t.id = $1`, [req.params.id]);
    res.json(rows[0]);
  }
);

// ---------- DELETE /api/tareas/:id ----------
router.delete('/tareas/:id', validarId, revisarValidacion, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM tareas WHERE id = $1', [req.params.id]);
  if (rowCount === 0) return res.status(404).json({ error: 'La tarea no existe' });
  res.status(204).end();
});

// ---------- GET /api/materias ----------
router.get('/materias', async (req, res) => {
  const { rows } = await pool.query('SELECT id, nombre FROM materias ORDER BY nombre');
  res.json(rows);
});

module.exports = router;
