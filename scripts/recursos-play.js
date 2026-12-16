/* =========================================================
   recursos-play.js - Genera los recursos gráficos para la
   ficha de Google Play a partir del ícono de la app.
     play-store/icono-512.png          Ícono 512 x 512 (PNG 32 bits)
     play-store/imagen-destacada.png   Imagen destacada 1024 x 500 (PNG 24 bits)
   Uso:  npm run recursos-play
   ========================================================= */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(RAIZ, 'play-store');
const svgOriginal = fs.readFileSync(path.join(RAIZ, 'src', 'img', 'icono.svg'), 'utf8');

// Google Play recorta el ícono con su propia máscara redondeada:
// se entrega cuadrado, sin esquinas redondeadas ni sombra.
const svgCuadrado = svgOriginal.replace('rx="96"', 'rx="0"');

// Contenido interno del ícono (sin la etiqueta <svg>) para reutilizarlo
const dibujoIcono = svgOriginal.replace(/<svg[^>]*>|<\/svg>/g, '');

const imagenDestacada = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4f46e5"/>
      <stop offset="1" stop-color="#312e81"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="500" fill="url(#fondo)"/>
  <circle cx="930" cy="70" r="150" fill="#ffffff" opacity="0.06"/>
  <circle cx="860" cy="470" r="120" fill="#ffffff" opacity="0.05"/>
  <g transform="translate(90 120) scale(0.5)">${dibujoIcono}</g>
  <text x="400" y="215" font-family="Helvetica, Arial, sans-serif" font-size="64" font-weight="bold" fill="#ffffff">Mis Pendientes</text>
  <text x="402" y="275" font-family="Helvetica, Arial, sans-serif" font-size="30" fill="#e0e7ff">Organiza tus tareas escolares</text>
  <text x="402" y="315" font-family="Helvetica, Arial, sans-serif" font-size="30" fill="#e0e7ff">y nunca olvides una entrega.</text>
</svg>`;

async function generar() {
  fs.mkdirSync(SALIDA, { recursive: true });

  await sharp(Buffer.from(svgCuadrado))
    .resize(512, 512)
    .png()
    .toFile(path.join(SALIDA, 'icono-512.png'));

  await sharp(Buffer.from(imagenDestacada))
    .flatten({ background: '#4f46e5' }) // sin transparencia (24 bits)
    .png()
    .toFile(path.join(SALIDA, 'imagen-destacada.png'));

  console.log('\n🎨 Recursos gráficos para Google Play\n');
  const filas = [];
  for (const archivo of ['icono-512.png', 'imagen-destacada.png']) {
    const ruta = path.join(SALIDA, archivo);
    const datos = await sharp(ruta).metadata();
    filas.push({
      Archivo: 'play-store/' + archivo,
      Medidas: `${datos.width} x ${datos.height}`,
      Canales: datos.hasAlpha ? '32 bits (con alfa)' : '24 bits (sin alfa)',
      Peso: (fs.statSync(ruta).size / 1024).toFixed(1) + ' KB'
    });
  }
  console.table(filas);
  console.log('✅ Requisitos: ícono 512x512 PNG 32 bits (máx. 1 MB) · imagen destacada 1024x500 sin alfa\n');
}

generar().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
