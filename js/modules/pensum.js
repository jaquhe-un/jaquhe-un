import { html, pintar, delegar, aviso, dialogo, preguntar, barra, pct } from '../lib/ui.js';
import * as store from '../lib/store.js';
import { ESTADOS, validarPlan, resumen, faltantes } from '../lib/pensum.js';

let base = null, vista = 'semestre', filtro = '';
let raiz;
const doc = () => store.uno('estado', 'pensum') ?? { id: 'pensum', estados: {}, plan: null, planT: 0 };
const planActual = () => doc().plan ?? base;

export async function cargarBase() {
  base ??= await fetch('js/data/pensum-unal.json').then((r) => r.json()).then((j) => validarPlan(j).plan);
  return { plan: planActual(), estados: doc().estados };
}

const num = (n) => n.toLocaleString('es-CO');

function materia(m, plan, estados) {
  const e = estados[m.codigo]?.e ?? 'P';
  const falta = e === 'P' ? faltantes(m, plan, estados) : [];
  return html`<li class="materia e${e}"><div class="mt"><button class="enlace" data-click="editar" data-c="${m.codigo}">${m.nombre}</button>
    <small class="suave"><span class="mono">${m.codigo}</span> · ${m.creditos} cr${falta.length ? html` · Falta: ${falta.join(', ')}` : e === 'P' && !m.nota ? ' · Puedes inscribirla' : ''}${m.nota && e !== 'A' ? html`<br>${m.nota}` : ''}</small></div>
    <div class="seg" role="group" aria-label="Estado de ${m.nombre}">${Object.entries(ESTADOS).map(([k, t]) => html`<button data-click="marcar" data-c="${m.codigo}" data-e="${k}" aria-pressed="${String(e === k)}">${t}</button>`)}</div></li>`;
}

function dibujar() {
  const { estados } = doc();
  const plan = planActual();
  const r = resumen(plan, estados);
  const ver = plan.materias.filter((m) => !filtro || (estados[m.codigo]?.e ?? 'P') === filtro);
  const grupos = vista === 'semestre'
    ? [...new Set(plan.materias.map((m) => m.semestre))].sort((a, b) => (a || 99) - (b || 99)).map((s) => [s ? `Semestre ${s}` : 'Nivelación y sin semestre', (m) => m.semestre === s])
    : plan.componentes.map((c) => [c.nombre, (m) => m.componente === c.id]);
  pintar(raiz, html`<h1>Pensum</h1><p class="suave">${plan.programa}</p>
    <section class="tarjeta avance"><p class="gigante">${num(r.avance)}%</p>${barra(r.avance, 'Avance total')}
      <dl class="cifras"><div><dt>Aprobados</dt><dd>${num(r.aprobados)}</dd></div><div><dt>Pendientes</dt><dd>${num(r.pendientes)}</dd></div><div><dt>Cursando</dt><dd>${num(r.cursando)}</dd></div><div><dt>Total</dt><dd>${num(r.total)}</dd></div></dl>
      ${r.comps.map((c) => html`<div class="comp"><span>${c.nombre}</span><b>${num(c.aprobados)} / ${num(c.meta)}</b>${barra(pct(c.aprobados, c.meta), c.nombre)}</div>`)}</section>
    <div class="pestanas"><button data-click="vista" data-v="semestre" aria-pressed="${String(vista === 'semestre')}">Por semestre</button><button data-click="vista" data-v="componente" aria-pressed="${String(vista === 'componente')}">Por componente</button></div>
    <div class="fila" role="group" aria-label="Filtrar por estado">${[['', 'Todas'], ...Object.entries(ESTADOS)].map(([k, t]) => html`<button class="chip" data-click="filtro" data-v="${k}" aria-pressed="${String(filtro === k)}">${t}</button>`)}</div>
    ${ver.length ? grupos.map(([t, f]) => {
    const ms = ver.filter(f);
    if (!ms.length) return '';
    const todas = plan.materias.filter(f), cr = todas.reduce((a, m) => a + m.creditos, 0);
    const ap = todas.filter((m) => estados[m.codigo]?.e === 'A').reduce((a, m) => a + m.creditos, 0);
    return html`<section class="grupo"><div class="fila entre"><h2>${t}</h2><span class="suave">${num(ap)} / ${num(cr)} créditos</span></div>${barra(pct(ap, cr), t)}<ul>${ms.map((m) => materia(m, plan, estados))}</ul></section>`;
  }) : html`<p class="vacio">No tienes materias en ese estado.</p>`}
    <section class="tarjeta"><h2>Editar el pensum</h2><p class="suave">Toca el nombre de una materia para cambiarla. Los estados que marcaste se conservan al cargar un JSON con los mismos códigos.</p>
      <div class="fila"><button class="btn" data-click="nueva">Agregar materia</button><label class="btn archivo">Cargar JSON<input type="file" accept=".json,application/json,text/plain" data-change="archivo"></label>
      <button class="btn" data-click="pegar">Pegar JSON</button><button class="btn" data-click="exportar">Exportar JSON</button>
      ${doc().plan ? html`<button class="btn" data-click="restaurar">Restaurar malla original</button>` : ''}</div></section>`);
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
    <label>Nota <input name="nota" value="${m?.nota}" maxlength="200"></label>
    <p class="cuidado" id="err" hidden></p>
    <div class="fila fin">${m ? html`<button type="button" class="btn peligro" data-click="quitar">Quitar</button>` : ''}<button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Guardar</button></div></form>`,
  {
    click: { quitar: () => { d.close(); guardarPlan({ ...plan, materias: plan.materias.filter((x) => x !== m) }); } },
    submit: { ok: (f) => {
      const v = Object.fromEntries(new FormData(f));
      const nueva = { ...m, ...v, prereq: v.prereq.split(',').map((x) => x.trim()).filter(Boolean) };
      const materias = m ? plan.materias.map((x) => (x === m ? nueva : x)) : [...plan.materias, nueva];
      // Si cambia el código, los prerrequisitos y el estado marcado siguen a la materia.
      const cambia = m && nueva.codigo.trim() !== m.codigo;
      if (cambia) materias.forEach((x, i) => { materias[i] = { ...x, prereq: x.prereq.map((c) => (c === m.codigo ? nueva.codigo.trim() : c)) }; });
      const r = validarPlan({ ...plan, materias });
      if (r.errores.length) { const e = d.querySelector('#err'); e.hidden = false; e.textContent = r.errores[0]; return; }
      const p = doc();
      if (cambia && p.estados[m.codigo]) p.estados[nueva.codigo.trim()] = { e: p.estados[m.codigo].e, t: Date.now() };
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
          p.estados[b.dataset.c] = { e: b.dataset.e, t: Date.now() };
          store.guardar('estado', p);
          dibujar();
          // Se redibuja todo, así que se devuelve el foco al mismo botón.
          el.querySelector(`[data-c="${CSS.escape(b.dataset.c)}"][data-e="${b.dataset.e}"]`)?.focus({ preventScroll: true });
        },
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
      change: { archivo: async (i) => { const t = await i.files[0].text(); i.value = ''; const e = importar(t); if (e.length) mostrarErrores(e); } },
    });
  },
};
