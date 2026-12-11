/* =========================================================
   servidor.js - Servidor de Mis Pendientes con Express.js
   - Sirve la app optimizada (carpeta dist/)
   - Expone la API REST en /api (datos en PostgreSQL)
   - Agrega encabezados HTTP de seguridad con Helmet
   Uso:  npm start
   ========================================================= */

require('dotenv').config({ quiet: true });

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const { pool, verificarConexion } = require('./db');
const rutasTareas = require('./rutas/tareas');
const { version } = require('../package.json');

const app = express();
const PUERTO = Number(process.env.PUERTO) || 3000;
const CARPETA_APP = path.join(__dirname, '..', 'dist');

// Apache está delante como proxy inverso (HTTPS): confiar en él
app.set('trust proxy', 'loopback');
app.disable('x-powered-by');

// ---------- Encabezados de seguridad (Helmet) ----------
app.use(
  helmet({
    // Content-Security-Policy: solo se permiten recursos del propio sitio
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        manifestSrc: ["'self'"],
        workerSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"]
      }
    },
    // Strict-Transport-Security: el navegador usará siempre HTTPS (1 año)
    strictTransportSecurity: {
      maxAge: 31536000,
      includeSubDomains: true
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
  })
);

app.use(express.json({ limit: '10kb' }));

// ---------- Verificación de la conexión a la base de datos ----------
app.get('/api/salud', async (req, res) => {
  try {
    const info = await verificarConexion();
    res.json({
      estado: 'ok',
      app: `Mis Pendientes v${version}`,
      baseDeDatos: {
        motor: 'PostgreSQL',
        version: info.version,
        nombre: info.base,
        usuario: info.usuario,
        tablas: Number(info.tablas)
      },
      fecha: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({ estado: 'error', mensaje: 'Sin conexión a la base de datos' });
  }
});

// ---------- API REST ----------
app.use('/api', rutasTareas);
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ---------- Archivos de la app (HTML, CSS, JS, imágenes) ----------
app.use(
  express.static(CARPETA_APP, {
    extensions: ['html'],
    setHeaders(res, ruta) {
      // El Service Worker no se guarda en caché para recibir actualizaciones
      if (ruta.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache');
    }
  })
);

// ---------- Manejo de errores ----------
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' });
  }
  console.error('❌ Error:', error.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ---------- Inicio ----------
async function iniciar() {
  try {
    const info = await verificarConexion();
    console.log(`✅ Conectado a PostgreSQL ${info.version} · base "${info.base}" · ${info.tablas} tablas`);
  } catch (error) {
    console.error('❌ No se pudo conectar a PostgreSQL:', error.message);
    console.error('   ¿Está encendido el contenedor?  docker compose up -d');
    process.exit(1);
  }

  app.listen(PUERTO, '127.0.0.1', () => {
    console.log(`🚀 Mis Pendientes v${version} en http://localhost:${PUERTO}`);
  });
}

// Cierra las conexiones al detener el servidor (Ctrl + C)
process.on('SIGINT', async () => {
  await pool.end();
  process.exit(0);
});

iniciar();
