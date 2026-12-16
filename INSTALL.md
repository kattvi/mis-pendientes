# 🛠️ INSTALL – Mis Pendientes v2.1.0

Instrucciones para reproducir la configuración completa de **Mis Pendientes** en un entorno local:
base de datos **PostgreSQL**, servidor **Express.js**, dominio local **https://mispendientes.local** con certificado SSL/TLS y encabezados de seguridad.

> Probado en macOS 26 (Apple Silicon) el 2 de diciembre de 2026.

---

## 1. Versiones instaladas

| Componente | Versión | Función |
|---|---|---|
| Node.js | 24.18.0 | Entorno para ejecutar JavaScript en el servidor |
| npm | 11.16.0 | Gestor de paquetes de Node |
| Docker Desktop (Engine) | 29.7.2 | Ejecuta PostgreSQL en un contenedor |
| Docker Compose | 5.4.0 | Define el contenedor en `docker-compose.yml` |
| PostgreSQL | 17.12 (imagen `postgres:17-alpine`) | Base de datos relacional |
| Apache HTTP Server | 2.4.67 (incluido en macOS) | Proxy inverso con HTTPS en el puerto 443 |
| LibreSSL (`openssl`) | 3.3.6 (incluido en macOS) | Genera el certificado auto-firmado |

### Dependencias de Node (`package.json`)

| Paquete | Versión | Tipo | Para qué sirve |
|---|---|---|---|
| **express** | 5.3.0 | *Framework* principal | Servidor web y API REST (`/api/tareas`) |
| **pg** | 8.23.1 | Controlador | Conecta Express con PostgreSQL |
| **helmet** | 8.3.0 | *Plugin* de seguridad | Agrega los encabezados `Content-Security-Policy`, `Strict-Transport-Security` y otros |
| **express-validator** | 7.3.2 | *Plugin* de validación | Valida los datos que llegan a la API (título, materia, fecha) |
| **dotenv** | 18.0.10 | Configuración | Lee las credenciales del archivo `.env` |
| clean-css | 5.3.3 | Desarrollo | Minifica el CSS |
| terser | 5.51.4 | Desarrollo | Minifica el JavaScript |
| html-minifier-terser | 7.2.0 | Desarrollo | Minifica el HTML |
| sharp | 0.33.5 | Desarrollo | Optimiza las imágenes PNG |

Las versiones exactas quedan fijadas en `package-lock.json`.

---

## 2. Requisitos previos

- [Node.js](https://nodejs.org/) 20 o superior.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) **abierto** (la ballena en la barra de menú).
- Apache (en macOS ya viene instalado: `apachectl -v`).
- Permisos de administrador (`sudo`) para editar `/etc/hosts` y la configuración de Apache.

---

## 3. Instalación paso a paso

### 3.1 Descargar el proyecto e instalar dependencias

```bash
git clone https://github.com/kattvi/mis-pendientes.git
cd mis-pendientes
npm install
```

### 3.2 Variables de entorno

```bash
cp .env.example .env
```

Abre `.env` y cambia `DB_CLAVE` por una contraseña propia. Este archivo **no** se sube a GitHub.

### 3.3 Base de datos PostgreSQL

```bash
docker compose up -d
```

La primera vez, Docker descarga la imagen `postgres:17-alpine`, crea la base `mis_pendientes` y ejecuta automáticamente el script [`db/init.sql`](db/init.sql), que crea:

| Objeto | Detalle |
|---|---|
| Tabla `materias` | `id` (llave primaria), `nombre` (único), `creada_en` |
| Tabla `tareas` | `id` (llave primaria), `titulo`, `materia_id`, `fecha_entrega`, `hecha`, `creada_en`, `actualizada_en` |
| Relación | `tareas.materia_id` → `materias.id` (uno a muchos, `ON DELETE SET NULL`) |
| Índices | `idx_tareas_materia_id` (para el `JOIN`) e `idx_tareas_hecha_fecha` (para ordenar la lista) |
| Datos iniciales | 3 materias de ejemplo |

Verificar:

```bash
docker compose ps
docker exec -it mis-pendientes-db psql -U mispendientes -d mis_pendientes -c '\dt' -c '\d tareas'
```

### 3.4 Iniciar la aplicación (Express)

```bash
npm start
```

`npm start` primero genera la versión optimizada (`dist/`) y luego inicia el servidor. Debe aparecer:

```
✅ Conectado a PostgreSQL 17.12 · base "mis_pendientes" · 2 tablas
🚀 Mis Pendientes v2.1.0 en http://localhost:3000
```

Comprobar la conexión con la base de datos: <http://localhost:3000/api/salud>

> Deja esta Terminal abierta: si se cierra, la app se detiene.

### 3.5 Dominio local `mispendientes.local`

Agregar el dominio al archivo `/etc/hosts` (IPv4 e IPv6):

```bash
echo "127.0.0.1 mispendientes.local www.mispendientes.local" | sudo tee -a /etc/hosts
echo "::1 mispendientes.local www.mispendientes.local" | sudo tee -a /etc/hosts
sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
ping -c 1 mispendientes.local
```

### 3.6 Certificado SSL/TLS auto-firmado

```bash
mkdir -p certificados
openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 825 \
  -config servidor/openssl-mispendientes.cnf \
  -keyout certificados/mispendientes.local.key \
  -out certificados/mispendientes.local.crt
```

Copiarlo a Apache y proteger la llave privada:

```bash
sudo mkdir -p /etc/apache2/ssl
sudo cp certificados/mispendientes.local.* /etc/apache2/ssl/
sudo chmod 600 /etc/apache2/ssl/mispendientes.local.key
```

Para que Chrome y Safari no muestren la advertencia, se marca el certificado como confiable **solo en este equipo**:

```bash
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain certificados/mispendientes.local.crt
```

### 3.7 Apache: HTTPS y proxy inverso

La configuración está en [`servidor/mispendientes-local.conf`](servidor/mispendientes-local.conf):

| Virtual Host | Puerto | Qué hace |
|---|---|---|
| `*:80` `mispendientes.local` | 80 | Redirige todo a HTTPS (`Redirect permanent`, código 301) |
| `*:443` `mispendientes.local` | 443 (`Listen 443`) | Cifra con el certificado (`SSLEngine on`, TLS 1.2+) y pasa las peticiones a Express (`ProxyPass` → `127.0.0.1:3000`) |

```bash
sudo cp servidor/mispendientes-local.conf /etc/apache2/other/
sudo apachectl configtest      # Debe responder: Syntax OK
sudo apachectl restart
sudo apachectl -S              # Muestra los Virtual Hosts activos
```

Abrir: **<https://mispendientes.local>**

### 3.8 Verificar HTTPS y encabezados de seguridad

```bash
curl -sI http://mispendientes.local       # 301 → https://mispendientes.local/
curl -sI https://mispendientes.local      # 200 con Content-Security-Policy y Strict-Transport-Security
```

| Encabezado | Valor | Protege contra |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Conexiones sin cifrar: el navegador usa siempre HTTPS durante 1 año |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; ... frame-ancestors 'none'` | Inyección de scripts (XSS) y carga de recursos de otros sitios |
| `X-Content-Type-Options` | `nosniff` | Que el navegador "adivine" tipos de archivo |
| `X-Frame-Options` | `SAMEORIGIN` | *Clickjacking* (mostrar la app dentro de otro sitio) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Fuga de direcciones a otros sitios |

---

## 4. API REST

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salud` | Estado del servidor y de la conexión a PostgreSQL |
| GET | `/api/tareas` | Lista las tareas (pendientes primero, por fecha) |
| POST | `/api/tareas` | Crea una tarea `{ "titulo", "materia", "fecha" }` |
| PATCH | `/api/tareas/:id` | Marca o desmarca `{ "hecha": true \| false }` |
| DELETE | `/api/tareas/:id` | Borra una tarea |
| GET | `/api/materias` | Lista las materias (sugerencias del formulario) |

Si los datos no son válidos, la API responde **400** con la lista de errores de `express-validator`.

---

## 5. Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm start` | Genera `dist/` e inicia Express en el puerto 3000 |
| `npm run build` | Solo genera la versión optimizada |
| `npm run db:iniciar` | Enciende el contenedor de PostgreSQL |
| `npm run db:detener` | Apaga el contenedor (los datos se conservan en el volumen) |
| `docker compose down -v` | Apaga el contenedor **y borra** los datos (vuelve a correr `init.sql` la próxima vez) |
| `sudo apachectl restart` | Reinicia Apache después de cambiar su configuración |

---

## 6. Solución de problemas

| Problema | Solución |
|---|---|
| `failed to connect to the docker API` | Abre Docker Desktop y espera a que diga *Running* |
| `No se pudo conectar a PostgreSQL` al hacer `npm start` | Revisa que el contenedor esté *healthy* (`docker compose ps`) y que `.env` exista |
| La página dice "el servidor Express no está encendido" | Ejecuta `npm start` en otra Terminal |
| El navegador muestra "La conexión no es privada" | Repite el comando `security add-trusted-cert` y reinicia el navegador |
| `mispendientes.local` tarda o no abre | Revisa las dos líneas de `/etc/hosts` y limpia la caché DNS (paso 3.5) |
