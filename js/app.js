import { APP } from './config.js';
import { html, pintar, icono } from './lib/ui.js';
import { dibujo } from './lib/dibujos.js';
import * as store from './lib/store.js';
import * as nube from './lib/cloud.js';
import { abrirEditor } from './modules/editar-ia.js';
import inicio from './modules/inicio.js';
import diagnostico from './modules/diagnostico.js';
import repuestos from './modules/repuestos.js';
import herramientas from './modules/herramientas.js';
import proyectos from './modules/proyectos.js';
import pensum from './modules/pensum.js';
import ajustes from './modules/ajustes.js';

const RUTAS = { inicio, diagnostico, repuestos, herramientas, proyectos, pensum, ajustes };
const MENU = [['diagnostico', 'Diagnóstico'], ['repuestos', 'Repuestos'], ['herramientas', 'Cálculos'], ['proyectos', 'Proyectos'], ['pensum', 'Pensum']];
const main = document.getElementById('main');
// Sin la sesión del dueño solo se ven Cálculos y la pantalla para entrar.
const LIBRES = ['herramientas', 'ajustes'];
let ruta = 'inicio', abierto = nube.accesoTotal();

const leerHash = () => { const [r, q] = location.hash.replace(/^#\/?/, '').split('?'); return [Object.hasOwn(RUTAS, r) ? r : 'inicio', new URLSearchParams(q)]; };

async function mostrar(conservar) {
  const y = scrollY;
  const [pedida, params] = leerHash();
  const r = !abierto && pedida === 'inicio' ? 'herramientas' : pedida;
  ruta = r;
  // Un contenedor nuevo por visita, para que los oyentes del módulo anterior desaparezcan con él.
  const el = document.createElement('div');
  el.style.setProperty('--c', `var(--c-${r})`);
  document.title = r === 'inicio' ? APP.nombre : `${RUTAS[r].titulo} · ${APP.nombre}`;
  document.querySelectorAll('[data-ruta]').forEach((a) => (a.dataset.ruta === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  main.replaceChildren(el);
  if (!abierto && !LIBRES.includes(r)) {
    pintar(el, html`<div class="tituloFicha"><span class="lamina">${dibujo('candado')}</span><h1>${RUTAS[r].titulo}</h1></div><p>Esta sección es privada. Entra con la cuenta autorizada para verla.</p><div class="fila"><a class="btn pri" href="#/ajustes">Entrar</a><a class="btn" href="#/herramientas">Ir a Cálculos</a></div>`);
    return scrollTo(0, 0);
  }
  try { await RUTAS[r].montar(el, params); } catch (e) {
    console.error(e);
    pintar(el, html`<h1>No se pudo abrir ${RUTAS[r].titulo}</h1><p>${e.message}</p><p>Recarga la página. Tus datos guardados siguen en el dispositivo.</p>`);
  }
  scrollTo(0, conservar ? y : 0);
}

function menu() {
  pintar(document.getElementById('menu'), html`${MENU.filter(([r]) => abierto || LIBRES.includes(r)).map(([r, t]) => html`<a href="#/${r}" data-ruta="${r}" style="--c:var(--c-${r})">${icono(r)}<span>${t}</span></a>`)}`);
  document.getElementById('ia').hidden = !abierto;
}

function estadoSesion() {
  const { usuario, estado } = nube.sesion();
  const t = { 'sin-configurar': 'Ajustes', fuera: 'Entrar', cargando: 'Conectando', sincronizando: 'Sincronizando', 'al-dia': 'Al día', 'sin-red': 'Sin red', error: 'Revisar nube', 'no-autorizado': 'No autorizada' }[estado];
  const b = document.getElementById('sesion');
  b.textContent = t;
  b.title = usuario?.email ?? 'Cuenta y ajustes';
  b.dataset.estado = estado;
  if (abierto !== nube.accesoTotal()) { abierto = !abierto; menu(); return mostrar(true); }
  // En Ajustes no se redibuja mientras se escribe la clave.
  if (ruta === 'ajustes' && !document.activeElement?.matches('input')) mostrar(true);
}

document.getElementById('marca').append(APP.nombre);
menu();
const ia = document.getElementById('ia');
ia.prepend(...pintar(document.createElement('span'), icono('codigo')).childNodes);
ia.addEventListener('click', () => abrirEditor(ruta));

addEventListener('hashchange', () => mostrar());
// Al llegar datos de la nube se redibuja, salvo que haya un campo en edición o un diálogo abierto.
store.alCambiar((origen) => {
  if (origen === 'nube' && !document.querySelector('dialog[open]') && !document.activeElement?.matches('main input, main textarea, main select')) mostrar(true);
});
nube.alCambiarSesion(estadoSesion);
addEventListener('unhandledrejection', (e) => console.error(e.reason));

mostrar();
estadoSesion();
nube.iniciar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
