# 📋 Mis Pendientes

Aplicación web progresiva (**PWA**) para organizar tareas escolares y sus fechas de entrega.
Proyecto de la Unidad 2 (UVEG):

- **Reto 2 – `v1.0.0`:** empaquetado, versionamiento y despliegue de una aplicación web (secciones 1 a 3).
- **Reto 3 – `v2.0.0`:** base de datos, *framework*, pruebas, dominio local con HTTPS, seguridad y documentos legales (sección 4 y [INSTALL.md](INSTALL.md)).

**Versión actual:** `v2.0.0`

---

## ✨ Funciones

- Agregar tareas con **materia** y **fecha de entrega**.
- Avisos automáticos: etiqueta **"Vence hoy"** y **"Vencida"**.
- Marcar tareas como hechas y filtrar por *Todas / Pendientes / Hechas*.
- Las tareas se guardan en **PostgreSQL** a través de una API REST hecha con **Express.js** (desde `v2.0.0`).
- Sugerencias de materias ya registradas.
- Diseño adaptable a celular y con **modo oscuro** automático.
- **Aviso de Privacidad** y **Términos y Condiciones** enlazados en el pie de página.
- Se sirve por **HTTPS** en `https://mispendientes.local` con encabezados de seguridad.
- Se puede **instalar** como app (manifest + íconos), lista para convertirse en app de Android en el futuro.

## 🛠️ Tecnologías

| Uso | Herramienta |
|---|---|
| Estructura, estilos y lógica | HTML5, CSS3 y JavaScript |
| Servidor y API REST | Node.js + **Express.js 5** |
| Base de datos | **PostgreSQL 17** en Docker |
| Seguridad y validación | **Helmet** y **express-validator** |
| Minificación de CSS | [clean-css](https://github.com/clean-css/clean-css) |
| Minificación de JavaScript | [Terser](https://terser.org/) |
| Minificación de HTML | [html-minifier-terser](https://github.com/terser/html-minifier-terser) |
| Optimización de imágenes | [sharp](https://sharp.pixelplumbing.com/) |
| Control de versiones | Git + GitHub |
| Servidor web / HTTPS | Apache HTTP Server (proxy inverso con SSL/TLS) |

## 📁 Estructura del proyecto

```
mis-pendientes/
├── api/                      ← Servidor Express (v2.0.0)
│   ├── servidor.js           ← Inicia Express, Helmet y archivos estáticos
│   ├── db.js                 ← Conexión a PostgreSQL
│   └── rutas/tareas.js       ← API REST de tareas y materias
├── db/
│   └── init.sql              ← Script de inicialización (tablas, índices, relación)
├── src/                      ← Código fuente (legible, para desarrollar)
│   ├── index.html
│   ├── aviso-privacidad.html
│   ├── terminos.html
│   ├── manifest.webmanifest  ← Datos para instalar la app (PWA)
│   ├── sw.js                 ← Service Worker (modo sin internet)
│   ├── css/styles.css
│   ├── js/app.js
│   └── img/                  ← Íconos e ilustraciones
├── dist/                     ← Versión optimizada (la que se sube al servidor)
│   ├── index.html
│   ├── css/styles.min.css
│   ├── js/app.min.js
│   └── img/
├── scripts/
│   ├── build.js              ← Minifica y optimiza: src/ → dist/
│   └── empaquetar.js         ← Comprime dist/ en un .zip
├── servidor/
│   ├── mis-pendientes.conf          ← Virtual Hosts del Reto 2 (puertos y mapeo)
│   ├── mispendientes-local.conf     ← Dominio local con HTTPS (Reto 3)
│   └── openssl-mispendientes.cnf    ← Datos del certificado SSL
├── docker-compose.yml        ← Contenedor de PostgreSQL
├── .env.example              ← Plantilla de variables de entorno
├── package.json
├── INSTALL.md                ← Versiones e instrucciones de instalación
└── README.md
```

---

## 1️⃣ Preparación de la aplicación (optimización y empaquetado)

### 1.1 Organización de archivos
Los archivos se separaron por tipo en las carpetas `css/`, `js/` e `img/`. El código original vive en `src/` y la versión lista para producción se genera en `dist/`.

### 1.2 Optimización y minificación
Se instalaron las herramientas con:

```bash
npm install
```

Y se generó la versión optimizada con:

```bash
npm run build
```

El script `scripts/build.js`:
- **Minifica el CSS** (quita espacios, comentarios y reglas repetidas) → `styles.min.css`
- **Minifica el JavaScript** (quita espacios y acorta nombres de variables) → `app.min.js`
- **Minifica el HTML** y el `manifest`, y actualiza las rutas a los archivos `.min`
- **Optimiza las imágenes PNG** reduciendo su paleta de colores y aplicando compresión máxima

**Resultado:**

| Archivo | Original | Optimizado | Ahorro |
|---|---:|---:|---:|
| css/styles.min.css | 4.99 KB | 3.42 KB | 31 % |
| js/app.min.js | 6.03 KB | 3.65 KB | 40 % |
| sw.js | 1.30 KB | 0.61 KB | 53 % |
| index.html | 2.43 KB | 1.92 KB | 21 % |
| manifest.webmanifest | 0.54 KB | 0.42 KB | 23 % |
| img/icono-192.png | 3.72 KB | 1.16 KB | 69 % |
| img/icono-512.png | 12.00 KB | 3.21 KB | 73 % |
| img/icono.svg | 0.83 KB | 0.80 KB | 3 % |
| img/vacio.png | 13.07 KB | 4.83 KB | 63 % |
| **Total** | **44.91 KB** | **20.02 KB** | **55 %** |

### 1.3 Empaquetado
Se creó el paquete comprimido con:

```bash
npm run empaquetar
```

Esto genera **`mis-pendientes-v1.0.0.zip`** (14.28 KB) con el contenido de `dist/`, listo para descomprimirse en el servidor. El número de versión se toma de `package.json`.
El paquete se publica en la sección **Releases** de este repositorio.

---

## 2️⃣ Versionamiento

- El proyecto se controla con **Git** y se publicó en **GitHub**.
- Cada cambio se registró con un *commit* descriptivo que explica **qué** se hizo.
- Se siguió el **versionado semántico** (`MAYOR.MENOR.PARCHE`): la primera versión estable es `v1.0.0`.
- Se creó la etiqueta (*tag*) `v1.0.0` y un **Release** con el paquete `.zip` adjunto.

Historial de commits:

```bash
git log --oneline
```

---

## 3️⃣ Despliegue en servidor web (Apache)

Se eligió **Apache HTTP Server 2.4**, que viene incluido en macOS.

### 3.1 Despliegue del paquete
El paquete `.zip` se descomprimió en una carpeta propia del servidor:

```bash
sudo mkdir -p /Library/WebServer/apps/mis-pendientes
sudo unzip -o mis-pendientes-v1.0.0.zip -d /Library/WebServer/apps/mis-pendientes
```

### 3.2 Virtual Hosts, puertos y mapeo de directorios
La configuración está en [`servidor/mis-pendientes.conf`](servidor/mis-pendientes.conf) y se copió a `/etc/apache2/other/`, carpeta que Apache carga automáticamente.

| Virtual Host | Puerto | URL | Directorio en disco |
|---|---|---|---|
| `*:80` | 80 (definido en `httpd.conf`) | http://localhost/mis-pendientes | `/Library/WebServer/apps/mis-pendientes` (mediante `Alias`) |
| `*:8080` | 8080 (`Listen 8080`) | http://localhost:8080 | `/Library/WebServer/apps/mis-pendientes` (como `DocumentRoot`) |

- **`Alias /mis-pendientes`** mapea la ruta simulada de la URL a la carpeta del paquete.
- **`<Directory>`** da permiso de lectura (`Require all granted`) y oculta el listado de archivos (`-Indexes`).
- **`AddType application/manifest+json`** sirve el manifest de la PWA con el tipo correcto.
- Cada Virtual Host tiene sus propios registros (*logs*) en `/var/log/apache2/`.

### 3.3 Puesta en marcha

```bash
sudo cp servidor/mis-pendientes.conf /etc/apache2/other/
sudo apachectl configtest   # Debe responder: Syntax OK
sudo apachectl start
sudo apachectl -S           # Muestra los Virtual Hosts y puertos activos
```

Después de editar la configuración se aplica con `sudo apachectl restart`.

---

## 4️⃣ Versión 2.0.0: base de datos, seguridad y documentos legales

| Requisito | Implementación |
|---|---|
| Base de datos | PostgreSQL 17 en Docker; script [`db/init.sql`](db/init.sql) con tablas `materias` y `tareas`, llave foránea e índices |
| *Framework* | Express.js 5 con API REST en `/api` y verificación de conexión en `/api/salud` |
| *Plugins* | **Helmet** (encabezados de seguridad) y **express-validator** (validación de datos) |
| Dominio local | `mispendientes.local` en `/etc/hosts` |
| HTTPS | Certificado auto-firmado; Apache redirige el puerto 80 al 443 |
| Encabezados | `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, etc. |
| Documentos legales | [Aviso de Privacidad](src/aviso-privacidad.html) y [Términos y Condiciones](src/terminos.html), enlazados en el *footer* |

Las versiones instaladas y los pasos para reproducir la configuración están en **[INSTALL.md](INSTALL.md)**.

> Nota: las secciones 1 a 3 describen la `v1.0.0` (sitio estático). Desde la `v2.0.0` la app necesita el servidor Express para guardar los datos.

---

## ▶️ Cómo ejecutar el proyecto

```bash
git clone https://github.com/kattvi/mis-pendientes.git
cd mis-pendientes
npm install
cp .env.example .env   # y cambia la contraseña
docker compose up -d   # base de datos
npm start              # https://mispendientes.local (ver INSTALL.md)
```
