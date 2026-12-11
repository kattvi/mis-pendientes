/* =========================================================
   Mis Pendientes - Lógica de la aplicación
   Desde la v2.0.0 las tareas se guardan en PostgreSQL a
   través de la API REST del servidor Express (/api).
   ========================================================= */

// ---------- Referencias a los elementos de la página ----------
const formulario = document.getElementById('formulario');
const inputTitulo = document.getElementById('titulo');
const inputMateria = document.getElementById('materia');
const inputFecha = document.getElementById('fecha');
const lista = document.getElementById('lista');
const mensajeVacio = document.getElementById('vacio');
const resumen = document.getElementById('resumen');
const botonesFiltro = document.querySelectorAll('.filtro');
const avisoError = document.getElementById('aviso-error');
const sugerenciasMateria = document.getElementById('sugerencias-materia');

// ---------- Estado de la aplicación ----------
let tareas = [];
let filtroActual = 'todas';

// ---------- Comunicación con la API ----------
async function api(ruta, opciones = {}) {
  const respuesta = await fetch('api/' + ruta, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones
  });
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}));
    const detalle = datos.detalles ? datos.detalles.map(d => d.mensaje).join('. ') : datos.error;
    throw new Error(detalle || 'Error ' + respuesta.status);
  }
  return respuesta.status === 204 ? null : respuesta.json();
}

function mostrarError(mensaje) {
  avisoError.textContent = mensaje;
  avisoError.hidden = !mensaje;
}

async function cargarTareas() {
  try {
    tareas = await api('tareas');
    mostrarError('');
  } catch (error) {
    mostrarError('No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
  }
  dibujar();
}

async function cargarMaterias() {
  try {
    const materias = await api('materias');
    sugerenciasMateria.replaceChildren(
      ...materias.map(m => {
        const opcion = document.createElement('option');
        opcion.value = m.nombre;
        return opcion;
      })
    );
  } catch (error) {
    // Las sugerencias son opcionales: si fallan, la app sigue funcionando
  }
}

// ---------- Utilidades de fecha ----------
function fechaDeHoy() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function formatearFecha(fechaTexto) {
  const [anio, mes, dia] = fechaTexto.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
}

// ---------- Acciones sobre las tareas ----------
async function agregarTarea(titulo, materia, fecha) {
  const nueva = await api('tareas', {
    method: 'POST',
    body: JSON.stringify({ titulo, materia, fecha })
  });
  tareas.push(nueva);
  dibujar();
  if (materia) cargarMaterias();
}

async function alternarTarea(id) {
  const tarea = tareas.find(t => t.id === id);
  if (!tarea) return;
  try {
    const actualizada = await api('tareas/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ hecha: !tarea.hecha })
    });
    Object.assign(tarea, actualizada);
    mostrarError('');
  } catch (error) {
    mostrarError('No se pudo actualizar la tarea: ' + error.message);
  }
  dibujar();
}

async function borrarTarea(id) {
  try {
    await api('tareas/' + id, { method: 'DELETE' });
    tareas = tareas.filter(t => t.id !== id);
    mostrarError('');
  } catch (error) {
    mostrarError('No se pudo borrar la tarea: ' + error.message);
  }
  dibujar();
}

// ---------- Dibujar la lista en pantalla ----------
function tareasVisibles() {
  const filtradas = tareas.filter(t => {
    if (filtroActual === 'pendientes') return !t.hecha;
    if (filtroActual === 'hechas') return t.hecha;
    return true;
  });

  // Ordenar: primero las pendientes, luego por fecha más cercana
  return filtradas.sort((a, b) => {
    if (a.hecha !== b.hecha) return a.hecha ? 1 : -1;
    return (a.fecha || '9999') < (b.fecha || '9999') ? -1 : 1;
  });
}

function crearElementoTarea(tarea) {
  const hoy = fechaDeHoy();
  const item = document.createElement('li');
  item.className = 'tarjeta tarea' + (tarea.hecha ? ' tarea--hecha' : '');

  const check = document.createElement('input');
  check.type = 'checkbox';
  check.className = 'tarea__check';
  check.checked = tarea.hecha;
  check.setAttribute('aria-label', 'Marcar como hecha: ' + tarea.titulo);
  check.addEventListener('change', () => alternarTarea(tarea.id));

  const info = document.createElement('div');
  info.className = 'tarea__info';

  const titulo = document.createElement('p');
  titulo.className = 'tarea__titulo';
  titulo.textContent = tarea.titulo;

  const detalle = document.createElement('p');
  detalle.className = 'tarea__detalle';
  const partes = [];
  if (tarea.materia) partes.push(tarea.materia);
  if (tarea.fecha) partes.push('Entrega: ' + formatearFecha(tarea.fecha));
  detalle.textContent = partes.join(' · ') || 'Sin fecha';

  // Etiqueta de aviso si la tarea vence hoy o ya venció
  if (!tarea.hecha && tarea.fecha) {
    const etiqueta = document.createElement('span');
    if (tarea.fecha === hoy) {
      etiqueta.className = 'etiqueta etiqueta--hoy';
      etiqueta.textContent = 'Vence hoy';
      detalle.appendChild(etiqueta);
    } else if (tarea.fecha < hoy) {
      etiqueta.className = 'etiqueta etiqueta--vencida';
      etiqueta.textContent = 'Vencida';
      detalle.appendChild(etiqueta);
    }
  }

  info.append(titulo, detalle);

  const borrar = document.createElement('button');
  borrar.type = 'button';
  borrar.className = 'tarea__borrar';
  borrar.textContent = '×';
  borrar.setAttribute('aria-label', 'Borrar tarea: ' + tarea.titulo);
  borrar.addEventListener('click', () => borrarTarea(tarea.id));

  item.append(check, info, borrar);
  return item;
}

function actualizarResumen() {
  const pendientes = tareas.filter(t => !t.hecha).length;
  if (tareas.length === 0) {
    resumen.textContent = 'Sin tareas por ahora';
  } else if (pendientes === 0) {
    resumen.textContent = '¡Todo listo! No tienes pendientes';
  } else {
    resumen.textContent = pendientes === 1 ? '1 tarea pendiente' : pendientes + ' tareas pendientes';
  }
}

function dibujar() {
  const visibles = tareasVisibles();
  lista.replaceChildren(...visibles.map(crearElementoTarea));
  mensajeVacio.hidden = visibles.length > 0;
  actualizarResumen();
}

// ---------- Eventos ----------
formulario.addEventListener('submit', async evento => {
  evento.preventDefault();
  const titulo = inputTitulo.value.trim();
  if (!titulo) return;

  const boton = formulario.querySelector('button[type="submit"]');
  boton.disabled = true;
  try {
    await agregarTarea(titulo, inputMateria.value.trim(), inputFecha.value);
    mostrarError('');
    formulario.reset();
    inputTitulo.focus();
  } catch (error) {
    mostrarError('No se pudo guardar la tarea: ' + error.message);
  } finally {
    boton.disabled = false;
  }
});

botonesFiltro.forEach(boton => {
  boton.addEventListener('click', () => {
    botonesFiltro.forEach(b => b.classList.remove('activo'));
    boton.classList.add('activo');
    filtroActual = boton.dataset.filtro;
    dibujar();
  });
});

// ---------- Service Worker: guarda la interfaz para abrirla más rápido ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(error => {
      console.warn('No se pudo registrar el Service Worker:', error);
    });
  });
}

// Primera carga al abrir la app
cargarTareas();
cargarMaterias();
