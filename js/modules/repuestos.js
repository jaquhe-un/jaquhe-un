import { html, pintar, delegar, aviso, dialogo, preguntar, soloHttps } from '../lib/ui.js';
import { cabecera, dibujo } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import { TIENDAS, CATEGORIAS, enlaceBusqueda, enlaceMapa } from '../data/tiendas.js';

let q = '', tipo = '', cat = '';
let raiz;

const todas = () => [...store.todos('tiendas').map((t) => ({ ...t, propia: true })), ...TIENDAS];
const tel = (t) => { const n = t.replace(/\D/g, ''); return `tel:+57${n.replace(/^57(?=\d{10}$)/, '')}`; };

function ficha(t) {
  const busca = soloHttps(enlaceBusqueda(t, q));
  const web = soloHttps(t.web);
  return html`<article class="tarjeta tienda"><div class="conDibujo"><span class="lamina">${dibujo(t.tipo === 'online' ? 'envio' : 'tienda')}</span><div><h3>${t.nombre}</h3><p class="suave">${t.zona}</p></div></div>
    ${t.direccion ? html`<p>${t.direccion}</p>` : ''}${t.nota ? html`<p class="suave">${t.nota}</p>` : ''}
    <ul class="vende" aria-label="Vende">${t.cats.map((c) => html`<li>${dibujo(c, 'mini')}${c}</li>`)}</ul>
    ${t.revisado === 'directorio' ? html`<p class="suave">Datos de un directorio: llama antes de ir.</p>` : ''}
    <div class="fila">${busca ? html`<a class="btn pri chico" target="_blank" rel="noopener noreferrer" href="${busca}">Buscar “${q.trim()}”</a>` : ''}
      ${web && !busca ? html`<a class="btn chico" target="_blank" rel="noopener noreferrer" href="${web}">Abrir web</a>` : ''}
      ${t.direccion ? html`<a class="btn chico" target="_blank" rel="noopener noreferrer" href="${enlaceMapa(t)}">Ver en mapa</a>` : ''}
      ${t.telefono ? html`<a class="btn chico" href="${tel(t.telefono)}">${t.telefono}</a>` : ''}
      ${t.propia ? html`<button class="btn chico" data-click="editar" data-id="${t.id}">Editar</button><button class="btn chico" data-click="borrar" data-id="${t.id}">Borrar</button>` : ''}</div></article>`;
}

function resultados() {
  const l = todas().filter((t) => (!tipo || t.tipo === tipo) && (!cat || t.cats.includes(cat)));
  // Con texto escrito, primero las tiendas donde se puede buscar directo.
  if (q.trim()) l.sort((a, b) => !!b.buscar - !!a.buscar);
  return l.length ? html`<p class="suave">${l.length} ${l.length === 1 ? 'tienda' : 'tiendas'}</p><div class="rejilla">${l.map(ficha)}</div>`
    : html`<p class="vacio">${dibujo('tienda')}No hay tiendas con esos filtros. Quita uno o agrega una tienda.</p>`;
}

const boton = (acc, v, t, activo) => html`<button class="chip" data-click="${acc}" data-v="${v}" aria-pressed="${String(activo)}">${t}</button>`;

function dibujar() {
  pintar(raiz, html`${cabecera('repuestos', 'Repuestos', 'Tiendas de Bogotá y en línea.')}
    <label>Componente o palabra clave <input type="search" id="q" data-input="buscar" value="${q}" placeholder="Ej. MOSFET 10N60, flyback, ESP32" autocomplete="off"></label>
    <div class="fila" role="group" aria-label="Tipo de tienda">${boton('tipo', '', 'Todas', !tipo)}${boton('tipo', 'presencial', 'Presenciales en Bogotá', tipo === 'presencial')}${boton('tipo', 'online', 'Online', tipo === 'online')}</div>
    <div class="categorias" role="group" aria-label="Categoría">${CATEGORIAS.map((c) => html`<button data-click="cat" data-v="${c}" aria-pressed="${String(cat === c)}"><span class="lamina">${dibujo(c)}</span><span>${c}</span></button>`)}</div>
    <div class="fila"><button class="btn" data-click="nueva">Agregar tienda</button></div>
    <div id="res">${resultados()}</div>`);
}

function formTienda(t) {
  const d = dialogo(html`<h2>${t.id ? 'Editar tienda' : 'Agregar tienda'}</h2><form data-submit="ok">
    <label>Nombre <input name="nombre" value="${t.nombre}" required maxlength="100"></label>
    <label>Tipo <select name="tipo"><option value="presencial" ${t.tipo === 'presencial' ? html`selected` : ''}>Presencial</option><option value="online" ${t.tipo === 'online' ? html`selected` : ''}>Online</option></select></label>
    <label>Zona <input name="zona" value="${t.zona}" placeholder="Ej. Centro (Calle 20)" maxlength="60"></label>
    <label>Dirección <input name="direccion" value="${t.direccion}" maxlength="150"></label>
    <label>Teléfono <input name="telefono" type="tel" value="${t.telefono}" maxlength="30"></label>
    <label>Página web <input name="web" type="url" pattern="https://.*" title="Debe empezar por https://" value="${t.web}" placeholder="https://"></label>
    <label>Enlace de búsqueda <input name="buscar" type="url" pattern="https://.*" title="Debe empezar por https://" value="${t.buscar}" placeholder="https://tienda.com/?s={q}">
      <small class="suave">Opcional. Busca algo en la tienda, copia la dirección y cambia lo que buscaste por {q}.</small></label>
    <fieldset><legend>Vende</legend><div class="opciones">${CATEGORIAS.map((c) => html`<label class="opcion"><input type="checkbox" name="cats" value="${c}" ${t.cats.includes(c) ? html`checked` : ''}><span>${c}</span></label>`)}</div></fieldset>
    <label>Nota <input name="nota" value="${t.nota}" placeholder="Horario, qué conviene comprar ahí" maxlength="200"></label>
    <div class="fila fin"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Guardar</button></div></form>`,
  { submit: { ok: (f) => {
    const datos = new FormData(f);
    store.guardar('tiendas', { id: t.id, ...Object.fromEntries(datos), cats: datos.getAll('cats') });
    d.close(); aviso('Tienda guardada'); dibujar();
  } } });
}

export default {
  titulo: 'Repuestos',
  montar(el, params) {
    raiz = el;
    if (params.get('q')) { q = params.get('q'); tipo = ''; cat = ''; }
    dibujar();
    const res = () => pintar(el.querySelector('#res'), resultados());
    delegar(el, {
      input: { buscar: (i) => { q = i.value; res(); } },
      click: {
        tipo: (b) => { tipo = b.dataset.v; dibujar(); },
        cat: (b) => { cat = cat === b.dataset.v ? '' : b.dataset.v; dibujar(); },
        nueva: () => formTienda({ nombre: '', tipo: 'presencial', zona: '', direccion: '', telefono: '', web: '', buscar: '', cats: [], nota: '' }),
        editar: (b) => formTienda(store.uno('tiendas', b.dataset.id)),
        borrar: async (b) => { if (await preguntar('¿Borrar esta tienda?', 'Se quita de tu directorio en todos tus dispositivos.', [{ t: 'Borrar', v: 'si', clase: 'peligro' }])) { store.borrar('tiendas', b.dataset.id); dibujar(); } },
      },
    });
  },
};
