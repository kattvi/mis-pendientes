/* =========================================================
   build.js - Prepara la versión optimizada de la app
   - Lee el código original de  src/
   - Minifica HTML, CSS y JS
   - Optimiza (comprime) las imágenes PNG
   - Escribe el resultado en  dist/
   Uso:  npm run build
   ========================================================= */

const fs = require('fs');
const path = require('path');
const CleanCSS = require('clean-css');
const { minify: minificarJS } = require('terser');
const { minify: minificarHTML } = require('html-minifier-terser');
const sharp = require('sharp');

const RAIZ = path.join(__dirname, '..');
const SRC = path.join(RAIZ, 'src');
const DIST = path.join(RAIZ, 'dist');

// Los archivos minificados llevan ".min" en el nombre
const RENOMBRAR = {
  'css/styles.css': 'css/styles.min.css',
  'js/app.js': 'js/app.min.js'
};

const reporte = [];

function leer(ruta) {
  return fs.readFileSync(path.join(SRC, ruta), 'utf8');
}

function escribir(ruta, contenido) {
  const destino = path.join(DIST, ruta);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, contenido);
}

function registrar(rutaOriginal, rutaFinal) {
  const antes = fs.statSync(path.join(SRC, rutaOriginal)).size;
  const despues = fs.statSync(path.join(DIST, rutaFinal)).size;
  reporte.push({ archivo: rutaFinal, antes, despues });
}

// Cambia las referencias a styles.css / app.js por las versiones .min
function usarNombresMin(texto) {
  let resultado = texto;
  for (const [original, minificado] of Object.entries(RENOMBRAR)) {
    resultado = resultado.split(original).join(minificado);
  }
  return resultado;
}

async function construir() {
  console.log('\n🔧 Construyendo versión optimizada de Mis Pendientes...\n');

  // 1) Borrar la carpeta dist anterior para empezar limpio
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // 2) CSS
  const css = new CleanCSS({ level: 2 }).minify(leer('css/styles.css'));
  escribir(RENOMBRAR['css/styles.css'], css.styles);
  registrar('css/styles.css', RENOMBRAR['css/styles.css']);

  // 3) JavaScript de la app
  const js = await minificarJS(leer('js/app.js'), { compress: true, mangle: true });
  escribir(RENOMBRAR['js/app.js'], js.code);
  registrar('js/app.js', RENOMBRAR['js/app.js']);

  // 4) Service Worker (se queda con su nombre: el navegador lo busca como sw.js)
  const sw = await minificarJS(usarNombresMin(leer('sw.js')), { compress: true, mangle: true });
  escribir('sw.js', sw.code);
  registrar('sw.js', 'sw.js');

  // 5) HTML (la app y las páginas legales)
  const paginas = fs.readdirSync(SRC).filter(nombre => nombre.endsWith('.html'));
  for (const pagina of paginas) {
    const html = await minificarHTML(usarNombresMin(leer(pagina)), {
      collapseWhitespace: true,
      removeComments: true,
      removeRedundantAttributes: true,
      minifyCSS: true,
      minifyJS: true
    });
    escribir(pagina, html);
    registrar(pagina, pagina);
  }

  // 6) Manifest (JSON sin espacios)
  const manifest = JSON.stringify(JSON.parse(leer('manifest.webmanifest')));
  escribir('manifest.webmanifest', manifest);
  registrar('manifest.webmanifest', 'manifest.webmanifest');

  // 7) Imágenes
  const carpetaImg = path.join(SRC, 'img');
  fs.mkdirSync(path.join(DIST, 'img'), { recursive: true });
  for (const nombre of fs.readdirSync(carpetaImg)) {
    const rutaRelativa = 'img/' + nombre;
    const origen = path.join(carpetaImg, nombre);

    if (nombre.endsWith('.png')) {
      // Reduce la paleta de colores y aplica la compresión máxima
      await sharp(origen)
        .png({ palette: true, quality: 80, compressionLevel: 9, effort: 10 })
        .toFile(path.join(DIST, rutaRelativa));
    } else if (nombre.endsWith('.svg')) {
      // SVG: quitar saltos de línea y espacios sobrantes
      const svg = fs.readFileSync(origen, 'utf8').replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
      escribir(rutaRelativa, svg);
    } else {
      fs.copyFileSync(origen, path.join(DIST, rutaRelativa));
    }
    registrar(rutaRelativa, rutaRelativa);
  }

  mostrarReporte();
}

function kb(bytes) {
  return (bytes / 1024).toFixed(2) + ' KB';
}

function mostrarReporte() {
  const filas = reporte.map(r => ({
    'Archivo': r.archivo,
    'Original': kb(r.antes),
    'Optimizado': kb(r.despues),
    'Ahorro': Math.round((1 - r.despues / r.antes) * 100) + ' %'
  }));
  console.table(filas);

  const totalAntes = reporte.reduce((suma, r) => suma + r.antes, 0);
  const totalDespues = reporte.reduce((suma, r) => suma + r.despues, 0);
  console.log(`\nTotal: ${kb(totalAntes)}  →  ${kb(totalDespues)}  ` +
    `(${Math.round((1 - totalDespues / totalAntes) * 100)} % menos)`);
  console.log('✅ Versión optimizada lista en la carpeta  dist/\n');
}

construir().catch(error => {
  console.error('❌ Error al construir:', error);
  process.exit(1);
});
