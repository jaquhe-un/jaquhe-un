import { html, pintar, delegar, aviso, dialogo, preguntar, barra, pct } from '../lib/ui.js';
import { cabecera, dibujo, dibujoMateria } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import { ESTADOS, validarPlan, resumen, faltantes, promedios, leerNota, ponerNota } from '../lib/pensum.js';
import * as semestre from './semestre.js';

let base = null, seccion = 'pensum', vista = 'semestre', filtro = '';
let raiz;
const doc = () => store.uno('estado', 'pensum') ?? { id: 'pensum', estados: {}, plan: null, planT: 0 };
const planActual = () => doc().plan ?? base;

export async function cargarBase() {
  base ??= await fetch('js/data/pensum-unal.json').then((r) => r.json()).then((j) => validarPlan(j).plan);
  return { plan: planActual(), estados: doc().estados };
}

const num = (n) => n.toLocaleString('es-CO');
const prom = (n) => (n === null ? '—' : n.toFixed(2));
const SECCIONES = [['pensum', 'Historia'], ['tentativas', 'Próximo semestre'], ['horario', 'Horarios']];

function materia(m, plan, estados) {
  const e = estados[m.codigo]?.e ?? 'P';
  const falta = e === 'P' ? faltantes(m, plan, estados) : [];
  const n = estados[m.codigo]?.n ?? [];
  const antes = e === 'C' ? n : n.slice(0, -1);
  return html`<li class="materia e${e}" data-m="${m.codigo}"><div class="mt">${dibujoMateria(m.nombre)}<button class="enlace" data-click="editar" data-c="${m.codigo}">${m.nombre}</button>
    <small class="suave" data-r="m-${m.codigo}"><span class="mono">${m.codigo}</span> · ${m.creditos} cr${falta.length ? html` · Falta: ${falta.join(', ')}` : e === 'P' && !m.nota ? ' · Puedes inscribirla' : ''}${m.nota && e !== 'A' ? html`<br>${m.nota}` : ''}${antes.length ? html`<br>Notas anteriores: ${antes.map((x) => x.toFixed(1)).join(', ')}` : ''}</small></div>
    <label class="nota">Nota <input data-change="nota" data-c="${m.codigo}" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="0.0" value="${e !== 'C' && n.length ? n.at(-1).toFixed(1) : ''}" aria-label="Nota de ${m.nombre}"></label>
    <div class="seg" role="group" aria-label="Estado de ${m.nombre}">${Object.entries(ESTADOS).map(([k, t]) => html`<button data-click="marcar" data-c="${m.codigo}" data-e="${k}" aria-pressed="${String(e === k)}">${t}</button>`)}</div></li>`;
}

const encabezado = () => cabecera('pensum', 'Pensum', 'Notas, próximo semestre y horarios.');
const pestanas = () => html`<div class="pestanas">${SECCIONES.map(([v, t]) => html`<button data-click="seccion" data-v="${v}" aria-pressed="${String(seccion === v)}">${t}</button>`)}</div>`;

function dibujar() {
  if (seccion === 'pensum') return pintar(raiz, contenido());
  pintar(raiz, html`${encabezado()}${pestanas()}<div id="sem"></div>`);
  semestre.montar(raiz.querySelector('#sem'), seccion, planActual(), doc().estados);
}

// Actualiza textos y botones sin recrear los campos, para no perder el foco ni el toque al pasar de una nota a otra.
function refrescar() {
  const n = pintar(document.createElement('div'), contenido());
  for (const x of raiz.querySelectorAll('[data-r]')) { const y = n.querySelector(`[data-r="${CSS.escape(x.dataset.r)}"]`); if (y) x.innerHTML = y.innerHTML; }
  for (const li of raiz.querySelectorAll('[data-m]')) {
    const y = n.querySelector(`[data-m="${CSS.escape(li.dataset.m)}"]`);
    if (!y) continue;
    li.className = y.className;
    li.querySelectorAll('.seg button').forEach((b, i) => b.setAttribute('aria-pressed', y.querySelectorAll('.seg button')[i].getAttribute('aria-pressed')));
    const c = li.querySelector('input');
    if (c !== document.activeElement) c.value = y.querySelector('input').value;
  }
}

function contenido() {
  const { estados } = doc();
  const plan = planActual();
  const r = resumen(plan, estados);
  const p = promedios(plan, estados);
  const ver = plan.materias.filter((m) => !filtro || (estados[m.codigo]?.e ?? 'P') === filtro);
  const grupos = vista === 'semestre'
    ? [...new Set(plan.materias.map((m) => m.semestre))].sort((a, b) => (a || 99) - (b || 99)).map((s) => [s ? `Semestre ${s}` : 'Nivelación y sin semestre', (m) => m.semestre === s])
    : plan.componentes.map((c) => [c.nombre, (m) => m.componente === c.id]);
  return html`${encabezado()}${pestanas()}<p class="suave">${plan.programa}</p>
    <section class="tarjeta avance" data-r="historia"><h2>Historia académica</h2>
      <dl class="promedios"><div><dt>P.A.P.A.</dt><dd class="gigante">${prom(p.papa)}</dd></div><div><dt>Promedio académico</dt><dd class="gigante">${prom(p.academico)}</dd></div><div><dt>Avance</dt><dd class="gigante">${num(r.avance)}%</dd></div></dl>${barra(r.avance, 'Avance total')}
      <p class="suave">${p.creditos ? `Calculado con ${num(p.creditos)} créditos calificados. El P.A.P.A. cuenta también las materias perdidas y repetidas.` : 'Escribe las notas de tus materias para calcular los promedios.'}</p>
      <dl class="cifras"><div><dt>Aprobados</dt><dd>${num(r.aprobados)}</dd></div><div><dt>Pendientes</dt><dd>${num(r.pendientes)}</dd></div><div><dt>Cursando</dt><dd>${num(r.cursando)}</dd></div><div><dt>Total</dt><dd>${num(r.total)}</dd></div></dl>
      ${r.comps.map((c) => html`<div class="comp"><span>${c.nombre}</span><b>${num(c.aprobados)} / ${num(c.meta)}</b>${barra(pct(c.aprobados, c.meta), c.nombre)}</div>`)}</section>
    <div class="pestanas"><button data-click="vista" data-v="semestre" aria-pressed="${String(vista === 'semestre')}">Por semestre</button><button data-click="vista" data-v="componente" aria-pressed="${String(vista === 'componente')}">Por componente</button></div>
    <div class="fila" role="group" aria-label="Filtrar por estado">${[['', 'Todas'], ...Object.entries(ESTADOS)].map(([k, t]) => html`<button class="chip" data-click="filtro" data-v="${k}" aria-pressed="${String(filtro === k)}">${t}</button>`)}</div>
    ${ver.length ? grupos.map(([t, f]) => {
    const ms = ver.filter(f);
    if (!ms.length) return '';
    const todas = plan.materias.filter(f), cr = todas.reduce((a, m) => a + m.creditos, 0);
    const ap = todas.filter((m) => estados[m.codigo]?.e === 'A').reduce((a, m) => a + m.creditos, 0);
    return html`<section class="grupo"><div class="fila entre"><h2>${t}</h2><span class="suave" data-r="g-${t}">${num(ap)} / ${num(cr)} créditos</span></div><div data-r="b-${t}">${barra(pct(ap, cr), t)}</div><ul>${ms.map((m) => materia(m, plan, estados))}</ul></section>`;
  }) : html`<p class="vacio">${dibujo('libro')}No tienes materias en ese estado.</p>`}
    <section class="tarjeta"><h2>Editar el pensum</h2><p class="suave">Toca el nombre de una materia para cambiarla. Las notas y los estados se conservan al cargar un JSON con los mismos códigos.</p>
      <div class="fila"><button class="btn" data-click="nueva">Agregar materia</button><label class="btn archivo">Cargar JSON<input type="file" accept=".json,application/json,text/plain" data-change="archivo"></label>
      <button class="btn" data-click="pegar">Pegar JSON</button><button class="btn" data-click="exportar">Exportar JSON</button>
      ${doc().plan ? html`<button class="btn" data-click="restaurar">Restaurar malla original</button>` : ''}</div></section>`;
}

const guardarPlan = (plan) => { store.guardar('estado', { ...doc(), plan, planT: Date.now() }); dibujar(); };

function importar(texto) {
  let o;
  try { o = JSON.parse(texto); } catch (e) { return [`El archivo no es JSON válido: ${e.message}`]; }
  const { plan, errores } = validarPlan(o);
  if (errores.length) return errores;
  guardarPlan(plan);
  aviso(`Pensum cargado: ${plan.materias.length} materias`);
  return [];
}
const mostrarErrores = (l) => dialogo(html`<h2>No se cargó el pensum</h2><p>Corrige esto y vuelve a intentarlo. Tu pensum actual sigue igual.</p><ul class="lista">${l.slice(0, 12).map((e) => html`<li>${e}</li>`)}</ul>${l.length > 12 ? html`<p>Y ${l.length - 12} más.</p>` : ''}<div class="fila fin"><button class="btn pri" data-cerrar>Entendido</button></div>`);

function formMateria(m) {
  const plan = planActual();
  const d = dialogo(html`<h2>${m ? 'Editar materia' : 'Agregar materia'}</h2><form data-submit="ok">
    <label>Nombre <input name="nombre" value="${m?.nombre}" required maxlength="120"></label>
    <div class="dosCol"><label>Código <input name="codigo" value="${m?.codigo}" required maxlength="20"></label>
    <label>Créditos <input name="creditos" type="number" min="0" max="30" value="${m?.creditos ?? 3}" required></label></div>
    <div class="dosCol"><label>Semestre <input name="semestre" type="number" min="0" max="20" value="${m?.semestre ?? 1}"></label>
    <label>Componente <select name="componente">${plan.componentes.map((c) => html`<option value="${c.id}" ${m?.componente === c.id ? html`selected` : ''}>${c.nombre}</option>`)}</select></label></div>
    <label>Prerrequisitos <input name="prereq" value="${m?.prereq.join(', ')}" placeholder="Códigos separados por coma"></label>
    <label>Observación <input name="nota" value="${m?.nota}" maxlength="200"></label>
    ${m ? html`<label>Todas las notas, en orden <input name="notas" value="${(doc().estados[m.codigo]?.n ?? []).map((x) => x.toFixed(1)).join('; ')}" placeholder="Ej. 2.4; 3.8 si la repetiste"></label>` : ''}
    <p class="cuidado" id="err" hidden></p>
    <div class="fila fin">${m ? html`<button type="button" class="btn peligro" data-click="quitar">Quitar</button>` : ''}<button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Guardar</button></div></form>`,
  {
    click: { quitar: () => { d.close(); guardarPlan({ ...plan, materias: plan.materias.filter((x) => x !== m) }); } },
    submit: { ok: (f) => {
      const { notas = '', ...v } = Object.fromEntries(new FormData(f));
      const mal = (t) => { const e = d.querySelector('#err'); e.hidden = false; e.textContent = t; };
      const n = notas.split(';').filter((x) => x.trim()).map(leerNota);
      if (n.includes(null)) return mal('Las notas van de 0.0 a 5.0, separadas por punto y coma.');
      const nueva = { ...m, ...v, prereq: v.prereq.split(',').map((x) => x.trim()).filter(Boolean) };
      const materias = m ? plan.materias.map((x) => (x === m ? nueva : x)) : [...plan.materias, nueva];
      // Si cambia el código, los prerrequisitos y el estado marcado siguen a la materia.
      const cambia = m && nueva.codigo.trim() !== m.codigo;
      if (cambia) materias.forEach((x, i) => { materias[i] = { ...x, prereq: x.prereq.map((c) => (c === m.codigo ? nueva.codigo.trim() : c)) }; });
      const r = validarPlan({ ...plan, materias });
      if (r.errores.length) return mal(r.errores[0]);
      const p = doc();
      const previo = m && p.estados[m.codigo];
      const otras = String(n) !== String(previo?.n ?? []);
      if (m && (otras || (cambia && previo))) {
        const e = otras && n.length && previo?.e !== 'C' ? (n.at(-1) >= 3 ? 'A' : 'P') : previo?.e ?? 'P';
        p.estados[nueva.codigo.trim()] = { ...previo, e, n, t: Date.now() };
      }
      store.guardar('estado', { ...p, plan: r.plan, planT: Date.now() });
      d.close(); dibujar();
    } },
  });
}

export default {
  titulo: 'Pensum',
  async montar(el) {
    raiz = el;
    await cargarBase();
    dibujar();
    delegar(el, {
      click: {
        marcar: (b) => {
          const p = doc();
          p.estados[b.dataset.c] = { ...p.estados[b.dataset.c], e: b.dataset.e, t: Date.now() };
          store.guardar('estado', p);
          refrescar();
        },
        seccion: (b) => { seccion = b.dataset.v; dibujar(); },
        vista: (b) => { vista = b.dataset.v; dibujar(); },
        filtro: (b) => { filtro = b.dataset.v; dibujar(); },
        editar: (b) => formMateria(planActual().materias.find((m) => m.codigo === b.dataset.c)),
        nueva: () => formMateria(null),
        pegar: () => {
          const d = dialogo(html`<h2>Pegar JSON del pensum</h2><form data-submit="ok"><textarea name="j" class="mono" rows="12" required aria-label="JSON del pensum" placeholder='{ "materias": [ { "codigo": "1000004", "nombre": "Cálculo Diferencial", "creditos": 4, "semestre": 1, "componente": "CF" } ] }'></textarea>
            <div class="fila fin"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Cargar</button></div></form>`,
          { submit: { ok: (f) => { const e = importar(f.j.value); if (e.length) mostrarErrores(e); else d.close(); } } });
        },
        exportar: () => {
          const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(planActual(), null, 2)], { type: 'application/json' })), download: 'pensum.json' });
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        },
        restaurar: async () => { if (await preguntar('¿Restaurar la malla original?', 'Se pierden las materias que editaste o agregaste. Los estados marcados se conservan.', [{ t: 'Restaurar', v: 'si', clase: 'peligro' }])) guardarPlan(null); },
      },
      change: {
        nota: (i) => {
          const n = leerNota(i.value);
          if (n === null && i.value.trim()) { aviso('La nota va de 0.0 a 5.0', 'mal'); i.value = ''; refrescar(); return; }
          const p = doc();
          p.estados[i.dataset.c] = ponerNota(p.estados[i.dataset.c], n);
          store.guardar('estado', p);
          if (n !== null) i.value = n.toFixed(1);
          refrescar();
        },
        archivo: async (i) => { const t = await i.files[0].text(); i.value = ''; const e = importar(t); if (e.length) mostrarErrores(e); },
      },
    });
  },
};
