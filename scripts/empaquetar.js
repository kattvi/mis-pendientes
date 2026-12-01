/* =========================================================
   empaquetar.js - Crea el paquete comprimido para el servidor
   Comprime el contenido de  dist/  en un archivo .zip
   con el número de versión en el nombre.
   Uso:  npm run empaquetar   (primero ejecuta el build)
   ========================================================= */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const { name, version } = require('../package.json');

const nombrePaquete = `${name}-v${version}.zip`;
const rutaPaquete = path.join(RAIZ, nombrePaquete);

// Si ya existía un paquete con el mismo nombre, se reemplaza
fs.rmSync(rutaPaquete, { force: true });

console.log(`📦 Empaquetando dist/ en ${nombrePaquete} ...\n`);

// -r: incluye subcarpetas   -X: sin metadatos extra de macOS
execFileSync('zip', ['-r', '-X', rutaPaquete, '.', '-x', '.DS_Store', '*/.DS_Store'], {
  cwd: DIST,
  stdio: 'inherit'
});

const tamano = (fs.statSync(rutaPaquete).size / 1024).toFixed(2);
console.log(`\n✅ Paquete creado: ${nombrePaquete} (${tamano} KB)`);
console.log('   Este archivo es el que se sube/descomprime en el servidor web.\n');
