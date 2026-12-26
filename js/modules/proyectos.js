import { html, pintar, delegar, aviso, dialogo, preguntar, mostrarPrompt, barra, cop, pesos, hoy, fecha } from '../lib/ui.js';
import { cabecera, dibujo } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import { totales, avance } from '../lib/proyecto.js';
import { cotizacion } from '../lib/pdf.js';

let raiz, P = null, filtro = '';
const SUMAS = [5000, 10000, 50000, 100000];
const guardar = () => { P = store.guardar('proyectos', P); };
const miles = (n) => (n ? n.toLocaleString('es-CO') : '');
const nuevo = (d) => ({ fecha: hoy(), contacto: '', cliente: '', descripcion: '', fases: [], repuestos: [], manoObra: 0, envio: 0, validez: 15, notas: '', ...d });

function lista() {
  const l = store.todos('proyectos').filter((p) => !filtro || p.tipo === filtro).sort((a, b) => b.t - a.t);
  pintar(raiz, html`${cabecera('proyectos', 'Proyectos', 'Fases, costos y cotizaciones en PDF.')}<div class="fila"><button class="btn pri" data-click="nuevo">Nuevo proyecto</button></div>
    <div class="fila" role="group" aria-label="Tipo de proyecto">${[['', 'Todos'], ['personal', 'Personales'], ['cliente', 'De clientes']].map(([v, t]) => html`<button class="chip" data-click="filtro" data-v="${v}" aria-pressed="${String(filtro === v)}">${t}</button>`)}</div>
    ${l.length ? html`<div class="rejilla">${l.map((p) => html`<a class="tarjeta proy" href="#/proyectos?id=${p.id}"><div class="conDibujo"><span class="lamina">${dibujo(p.tipo === 'cliente' ? 'cliente' : 'personal')}</span><div><h3>${p.nombre}</h3><p class="suave">${p.tipo === 'cliente' ? `Cliente${p.cliente ? `: ${p.cliente}` : ''}` : 'Personal'} · ${fecha(p.fecha)}</p></div></div>
      ${barra(avance(p), `Avance de ${p.nombre}`)}<div class="fila entre"><span>${p.fases.length ? `${avance(p)}% de avance` : 'Sin fases'}</span><b>${cop(totales(p).total)}</b></div></a>`)}</div>`
    : html`<p class="vacio">${dibujo(filtro === 'cliente' ? 'cliente' : 'personal')}${filtro ? 'No hay proyectos de este tipo.' : 'Aún no hay proyectos. Crea uno para llevar sus fases, costos y cotización.'}</p>`}`);
}

const dinero = (k, t) => html`<div class="dinero"><label>${t} <span class="unidad"><i>$</i><input inputmode="numeric" data-input="dinero" name="${k}" value="${miles(P[k])}" placeholder="0" autocomplete="off"></span></label>
  <div class="fila" role="group" aria-label="Sumar a ${t.toLowerCase()}">${SUMAS.map((s) => html`<button type="button" class="chip" data-click="sumar" data-k="${k}" data-v="${s}">+${s.toLocaleString('es-CO')}</button>`)}<button type="button" class="chip" data-click="cero" data-k="${k}">Poner en 0</button></div></div>`;

const resumenCostos = () => { const t = totales(P); return html`<dl class="res"><div><dt>Repuestos</dt><dd>${cop(t.repuestos)}</dd></div><div><dt>Mano de obra</dt><dd>${cop(t.manoObra)}</dd></div><div><dt>Envío o domicilio</dt><dd>${cop(t.envio)}</dd></div><div class="clave"><dt>Total</dt><dd>${cop(t.total)}</dd></div></dl>`; };
const resumenFases = () => (P.fases.length ? html`<p><b>${avance(P)}%</b> · ${P.fases.filter((f) => f.ok).length} de ${P.fases.length} fases terminadas</p>${barra(avance(P), 'Avance del proyecto')}` : html`<p class="suave">Agrega las fases o tareas. El avance se calcula al marcarlas.</p>`);

function detalle() {
  pintar(raiz, html`<p><a href="#/proyectos">Todos los proyectos</a></p><h1 id="tit">${P.nombre}</h1><p class="suave">Los cambios se guardan solos.</p>
    <div class="dosCol"><div>
    <section class="tarjeta"><h2>Datos</h2>
      <label>Nombre <input data-input="campo" name="nombre" value="${P.nombre}" maxlength="120"></label>
      <div class="dosCol"><label>Tipo <select data-input="campo" name="tipo"><option value="personal">Personal</option><option value="cliente" ${P.tipo === 'cliente' ? html`selected` : ''}>Cliente</option></select></label>
      <label>Fecha <input type="date" data-input="campo" name="fecha" value="${P.fecha}" required></label></div>
      ${P.tipo === 'cliente' ? html`<div class="dosCol"><label>Cliente <input data-input="campo" name="cliente" value="${P.cliente}" maxlength="120"></label><label>Contacto <input data-input="campo" name="contacto" value="${P.contacto}" placeholder="Teléfono o correo" maxlength="120"></label></div>` : ''}
      <label>Descripción <textarea rows="4" data-input="campo" name="descripcion" maxlength="5000">${P.descripcion}</textarea></label></section>
    <section class="tarjeta"><h2>Fases y tareas</h2><div id="av">${resumenFases()}</div>
      <ul class="fases">${P.fases.map((f, i) => html`<li><input type="checkbox" data-change="fase" data-i="${i}" ${f.ok ? html`checked` : ''} aria-label="Terminada: ${f.t}"><input data-input="faseTexto" data-i="${i}" value="${f.t}" aria-label="Fase ${i + 1}" maxlength="300"><button class="btn chico" data-click="quitarFase" data-i="${i}" aria-label="Quitar la fase ${i + 1}">Quitar</button></li>`)}</ul>
      <form class="fila" data-submit="fase"><input name="t" placeholder="Nueva fase" aria-label="Nueva fase" required maxlength="300"><button class="btn">Agregar</button></form></section>
    </div><div>
    <section class="tarjeta"><h2>Costos en COP</h2><h3>Repuestos</h3>
      <ul class="items">${P.repuestos.map((r, i) => html`<li><input class="desc" data-input="item" data-k="desc" data-i="${i}" value="${r.desc}" placeholder="Repuesto" aria-label="Repuesto ${i + 1}" maxlength="200">
        <input type="number" min="0" step="any" data-input="item" data-k="cant" data-i="${i}" value="${r.cant}" aria-label="Cantidad de ${r.desc || `repuesto ${i + 1}`}">
        <span class="unidad"><i>$</i><input inputmode="numeric" data-input="item" data-k="valor" data-i="${i}" value="${miles(r.valor)}" placeholder="0" aria-label="Valor unitario de ${r.desc || `repuesto ${i + 1}`}"></span>
        <button class="btn chico" data-click="quitarItem" data-i="${i}" aria-label="Quitar ${r.desc || `repuesto ${i + 1}`}">Quitar</button></li>`)}</ul>
      <button class="btn" data-click="item">Agregar repuesto</button>
      ${dinero('manoObra', 'Mano de obra')}${dinero('envio', 'Envío o domicilio')}<div id="tot">${resumenCostos()}</div></section>
    <section class="tarjeta"><h2>Cotización</h2>
      <label>Validez en días <input type="number" min="0" max="365" data-input="campo" name="validez" value="${P.validez}"></label>
      <label>Condiciones <textarea rows="3" data-input="campo" name="notas" maxlength="3000" placeholder="Forma de pago, garantía, tiempo de entrega">${P.notas}</textarea></label>
      <div class="fila"><button class="btn pri" data-click="pdf">Descargar PDF</button>${navigator.canShare?.({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] }) ? html`<button class="btn" data-click="compartir">Compartir PDF</button>` : ''}
      <button class="btn" data-click="prompt">Generar prompt del proyecto</button></div></section>
    <button class="btn peligro" data-click="borrar">Borrar proyecto</button></div></div>`);
}

function promptProyecto() {
  const t = totales(P);
  const pend = P.fases.filter((f) => !f.ok), hechas = P.fases.filter((f) => f.ok);
  return `Actúa como ingeniero electricista y electrónico senior. Ayúdame a diseñar y ejecutar este proyecto paso a paso.

## Proyecto
- Nombre: ${P.nombre}
- Tipo: ${P.tipo === 'cliente' ? 'para un cliente' : 'personal'}
- Descripción: ${P.descripcion || '(sin descripción, pregúntame lo que falte)'}

## Fases
${P.fases.length ? `Avance: ${avance(P)}%\n${hechas.map((f) => `- [x] ${f.t}`).concat(pend.map((f) => `- [ ] ${f.t}`)).join('\n')}` : 'Aún no están definidas: propónlas con una tarea verificable cada una.'}

## Presupuesto en COP
${P.repuestos.map((r) => `- ${r.desc || 'Repuesto'}: ${r.cant} × ${cop(r.valor)}`).join('\n') || '- Repuestos: sin definir'}
- Mano de obra: ${cop(t.manoObra)}
- Envío: ${cop(t.envio)}
- Total: ${cop(t.total)}

## Contexto
- Bogotá, Colombia. Red de 120 V y 60 Hz. Aplica RETIE y NTC 2050 si hay instalación eléctrica.
- Instrumentos: FNIRSI 2C53T (multímetro, osciloscopio de 2 canales, generador hasta 50 kHz) y mini fuente de laboratorio.
- Compro en el sector de la Calle 20, Mercado Libre, AliExpress, DigiKey, Mouser y LCSC.

## Qué necesito
1. Hazme primero las preguntas que cambien el diseño (máximo 5).
2. Propón la arquitectura y justifica los componentes principales con sus cálculos.
3. Entrega la lista de materiales con referencia, cantidad y alternativa que se consiga en Colombia.
4. Explica el montaje y las pruebas por fase, con los valores que debo medir.
5. Señala los riesgos eléctricos y si el presupuesto alcanza.
${pend.length ? `\nEmpieza por la fase: ${pend[0].t}.` : ''}`.trim();
}

async function hacerPDF(entregar) {
  try { await entregar(await cotizacion(P)); } catch (e) { if (e.name !== 'AbortError') aviso(`No se pudo crear el PDF: ${e.message}`, 'mal'); }
}

export default {
  titulo: 'Proyectos',
  montar(el, params) {
    raiz = el;
    P = params.get('id') ? store.uno('proyectos', params.get('id')) : null;
    if (P) detalle(); else lista();
    const costos = () => pintar(el.querySelector('#tot'), resumenCostos());
    const fases = () => pintar(el.querySelector('#av'), resumenFases());
    delegar(el, {
      click: {
        filtro: (b) => { filtro = b.dataset.v; lista(); },
        nuevo: () => {
          const d = dialogo(html`<h2>Nuevo proyecto</h2><form data-submit="ok"><label>Nombre <input name="nombre" required maxlength="120"></label>
            <fieldset><legend>Tipo</legend><div class="opciones dos"><label class="opcion"><input type="radio" name="tipo" value="personal" checked><span>Personal</span></label><label class="opcion"><input type="radio" name="tipo" value="cliente"><span>Cliente</span></label></div></fieldset>
            <label>Descripción <textarea name="descripcion" rows="3" maxlength="5000"></textarea></label>
            <div class="fila fin"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Crear</button></div></form>`,
          { submit: { ok: (f) => { const p = store.guardar('proyectos', nuevo(Object.fromEntries(new FormData(f)))); d.close(); location.hash = `#/proyectos?id=${p.id}`; } } });
        },
        quitarFase: (b) => { P.fases.splice(b.dataset.i, 1); guardar(); detalle(); },
        item: () => { P.repuestos.push({ desc: '', cant: 1, valor: 0 }); guardar(); detalle(); el.querySelector('.items li:last-child .desc').focus(); },
        quitarItem: (b) => { P.repuestos.splice(b.dataset.i, 1); guardar(); detalle(); },
        sumar: (b) => { const k = b.dataset.k; P[k] += Number(b.dataset.v); guardar(); el.querySelector(`[name="${k}"]`).value = miles(P[k]); costos(); },
        cero: (b) => { const k = b.dataset.k; P[k] = 0; guardar(); el.querySelector(`[name="${k}"]`).value = ''; costos(); },
        pdf: () => hacerPDF((f) => {
          const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name });
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); aviso('PDF descargado');
        }),
        compartir: () => hacerPDF((f) => navigator.share({ files: [f], title: P.nombre })),
        prompt: () => mostrarPrompt('Prompt del proyecto', promptProyecto()),
        borrar: async () => { if (await preguntar(`¿Borrar “${P.nombre}”?`, 'Se borran sus fases y costos en todos tus dispositivos. No se puede recuperar.', [{ t: 'Borrar', v: 'si', clase: 'peligro' }])) { store.borrar('proyectos', P.id); location.hash = '#/proyectos'; } },
      },
      input: {
        campo: (i) => {
          // Una fecha vacía o un nombre vacío no se guardan: dejarían la cotización sin número o la lista sin título.
          if (['fecha', 'nombre'].includes(i.name) && !i.value.trim()) return;
          P[i.name] = i.name === 'validez' ? Number(i.value) || 0 : i.value;
          guardar();
          if (i.name === 'nombre') el.querySelector('#tit').textContent = P.nombre;
          if (i.name === 'tipo') { detalle(); el.querySelector('[name=tipo]').focus(); }
        },
        dinero: (i) => { P[i.name] = pesos(i.value); i.value = miles(P[i.name]); guardar(); costos(); },
        item: (i) => {
          const r = P.repuestos[i.dataset.i], k = i.dataset.k;
          r[k] = k === 'desc' ? i.value : k === 'cant' ? Math.max(0, Number(i.value) || 0) : pesos(i.value);
          if (k === 'valor') i.value = miles(r.valor);
          guardar(); costos();
        },
        faseTexto: (i) => { P.fases[i.dataset.i].t = i.value; guardar(); },
      },
      change: { fase: (i) => { P.fases[i.dataset.i].ok = i.checked; guardar(); fases(); } },
      submit: { fase: (f) => { P.fases.push({ t: f.t.value.trim(), ok: false }); guardar(); detalle(); el.querySelector('form[data-submit=fase] input').focus(); } },
    });
  },
};
