/* =========================================================
   Mis Pendientes - Lógica de la aplicación
   Las tareas se guardan en el navegador (localStorage),
   así que no se necesita base de datos ni servidor especial.
   ========================================================= */

const CLAVE_ALMACENAMIENTO = 'mis-pendientes';

// ---------- Referencias a los elementos de la página ----------
const formulario = document.getElementById('formulario');
const inputTitulo = document.getElementById('titulo');
const inputMateria = document.getElementById('materia');
const inputFecha = document.getElementById('fecha');
const lista = document.getElementById('lista');
const mensajeVacio = document.getElementById('vacio');
const resumen = document.getElementById('resumen');
const botonesFiltro = document.querySelectorAll('.filtro');

// ---------- Estado de la aplicación ----------
let tareas = cargarTareas();
let filtroActual = 'todas';

// ---------- Guardar y cargar del navegador ----------
function cargarTareas() {
  try {
    const datos = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    return datos ? JSON.parse(datos) : [];
  } catch (error) {
    return [];
  }
}

function guardarTareas() {
  try {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(tareas));
  } catch (error) {
    console.warn('No se pudieron guardar las tareas:', error);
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
function agregarTarea(titulo, materia, fecha) {
  tareas.push({
    id: Date.now(),
    titulo: titulo,
    materia: materia,
    fecha: fecha,
    hecha: false
  });
  guardarTareas();
  dibujar();
}

function alternarTarea(id) {
  const tarea = tareas.find(t => t.id === id);
  if (tarea) {
    tarea.hecha = !tarea.hecha;
    guardarTareas();
    dibujar();
  }
}

function borrarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  guardarTareas();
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
formulario.addEventListener('submit', evento => {
  evento.preventDefault();
  const titulo = inputTitulo.value.trim();
  if (!titulo) return;

  agregarTarea(titulo, inputMateria.value.trim(), inputFecha.value);
  formulario.reset();
  inputTitulo.focus();
});

botonesFiltro.forEach(boton => {
  boton.addEventListener('click', () => {
    botonesFiltro.forEach(b => b.classList.remove('activo'));
    boton.classList.add('activo');
    filtroActual = boton.dataset.filtro;
    dibujar();
  });
});

// ---------- Service Worker: permite usar la app sin internet ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(error => {
      console.warn('No se pudo registrar el Service Worker:', error);
    });
  });
}

// Primer dibujo al abrir la app
dibujar();
