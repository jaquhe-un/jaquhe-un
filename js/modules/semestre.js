// Pestañas "Próximo semestre" y "Horarios" del Pensum. Cada materia tentativa es un registro 'sem-<código>' y cada horario guardado un 'hor-<id>' en la colección estado.
import { html, pintar, delegar, aviso, dialogo, preguntar, mostrarPrompt } from '../lib/ui.js';
import { dibujo, dibujoMateria } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import { faltantes } from '../lib/pensum.js';
import { DIAS, hora, importar, validarMateria, chocan, generar } from '../lib/horario.js';

const MIN_CREDITOS = 10; // Acuerdo 008 de 2008, art. 10.
const filtros = { libres: [], desde: 0, hasta: 1440 };
let sel = {}, plan, estados, redibujar;

const idDe = (codigo) => `sem-${encodeURIComponent(codigo)}`;
const tentativas = () => store.todos('estado').filter((r) => r.id.startsWith('sem-')).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const guardados = () => store.todos('estado').filter((r) => r.id.startsWith('hor-')).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const guardar = (m) => store.guardar('estado', { ...m, id: idDe(m.codigo) });
const suma = (ms) => ms.reduce((a, m) => a + m.creditos, 0);
const cuando = (g) => g.horarios.map((h) => `${DIAS[h.dia].slice(0, 3)} ${hora(h.inicio)}-${hora(h.fin)}`).join(', ') || 'sin hora fija';
const grupos = (n) => `${n} ${n === 1 ? 'grupo' : 'grupos'}`;

// ---------- Próximo semestre ----------
function verTentativas() {
  const ms = tentativas(), van = ms.filter((m) => m.incluir), cr = suma(van);
  const ya = new Set(ms.map((m) => m.codigo));
  // Lo que cursas ahora se da por aprobado: la lista es para el semestre siguiente.
  const luego = Object.fromEntries(Object.entries(estados).map(([c, x]) => [c, x.e === 'C' ? { ...x, e: 'A' } : x]));
  const libres = plan.materias.filter((m) => !ya.has(m.codigo) && (estados[m.codigo]?.e ?? 'P') === 'P');
  const opcion = (m) => html`<option value="${m.codigo}">${m.nombre} (${m.creditos} cr)</option>`;
  const si = libres.filter((m) => !faltantes(m, plan, luego).length), no = libres.filter((m) => faltantes(m, plan, luego).length);
  return html`<section class="tarjeta"><div class="fila entre"><h2>Materias tentativas</h2><b>${cr} créditos</b></div>
      ${van.length && cr < MIN_CREDITOS ? html`<p class="cuidado">Con estas materias no llegas a los ${MIN_CREDITOS} créditos mínimos por semestre.</p>` : ''}
      ${ms.length ? html`<ul>${ms.map((m) => html`<li class="tentativa"><input type="checkbox" data-change="sIncluir" data-c="${m.codigo}" ${m.incluir ? html`checked` : ''} aria-label="Incluir ${m.nombre} en el horario">
        <div class="conMini">${dibujoMateria(m.nombre)}<div class="mt"><button class="enlace" data-click="sEditar" data-c="${m.codigo}">${m.nombre}</button><small class="suave"><span class="mono">${m.codigo}</span> · ${m.creditos} cr · ${m.grupos.length ? grupos(m.grupos.length) : 'Sin horarios todavía'}</small></div></div>
        <button class="btn chico" data-click="sEditar" data-c="${m.codigo}" aria-label="${m.grupos.length ? 'Editar' : 'Agregar horarios de'} ${m.nombre}">${m.grupos.length ? 'Editar' : 'Agregar horarios'}</button></li>`)}</ul>
        <p class="suave">Las que desmarques se quedan en la lista, pero no entran en los horarios.</p>`
    : html`<p class="vacio">${dibujo('libro')}Elige abajo las materias que quieres ver el otro semestre.</p>`}
    </section>
    <section class="tarjeta"><h2>Agregar materia</h2>
      <form class="fila" data-submit="sAgregar"><select name="codigo" required aria-label="Materia del pensum"><option value="">Elige una del pensum</option>
        ${si.length ? html`<optgroup label="Puedes inscribirlas">${si.map(opcion)}</optgroup>` : ''}${no.length ? html`<optgroup label="Con prerrequisitos pendientes">${no.map(opcion)}</optgroup>` : ''}</select>
        <button class="btn pri">Agregar</button><button type="button" class="btn" data-click="sNueva">Otra materia</button></form>
      <p class="suave">Las materias que estás cursando cuentan como aprobadas para esta lista.</p></section>
    <section class="tarjeta"><h2>Cargar horarios</h2><p class="suave">Sube un archivo .txt o .json, o copia el texto de los grupos en el buscador de cursos del SIA y pégalo aquí. Si solo tienes un PDF o una captura, usa el prompt para que una IA lo convierta.</p>
      <div class="fila"><label class="btn archivo">Subir archivo<input type="file" accept=".json,.txt,application/json,text/plain" data-change="sArchivo"></label>
      <button class="btn" data-click="sPegar">Pegar texto</button><button class="btn" data-click="sPrompt">Prompt para PDF o captura</button></div></section>`;
}

function cargar(texto) {
  const { materias, errores } = importar(texto);
  if (errores.length) {
    dialogo(html`<h2>No se cargaron los horarios</h2><p>Corrige esto y vuelve a intentarlo. Tus materias siguen igual.</p><ul class="lista">${errores.slice(0, 12).map((e) => html`<li>${e}</li>`)}</ul>
      <div class="fila fin"><button class="btn pri" data-cerrar>Entendido</button></div>`);
    return false;
  }
  const nuevas = materias.map((m) => {
    const antes = store.uno('estado', idDe(m.codigo)), p = plan.materias.find((x) => x.codigo === m.codigo);
    return { incluir: true, ...antes, codigo: m.codigo, nombre: antes?.nombre || p?.nombre || m.nombre || m.codigo, creditos: antes?.creditos || p?.creditos || m.creditos, grupos: m.grupos.length ? m.grupos : antes?.grupos ?? [] };
  });
  const d = dialogo(html`<h2>Revisa lo que se leyó</h2><p class="suave">Al guardar, estos grupos reemplazan los que ya tenía cada materia.</p>
    ${nuevas.map((m) => html`<div><h3>${m.nombre}</h3><ul class="lista">${m.grupos.map((g) => html`<li>Grupo ${g.grupo}: ${cuando(g)}${g.profesor ? `. ${g.profesor}` : ''}</li>`)}</ul></div>`)}
    <div class="fila fin"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" data-click="ok">Guardar</button></div>`,
  { click: { ok: () => { nuevas.forEach(guardar); d.close(); redibujar(); aviso(`Materias cargadas: ${nuevas.length}`); } } });
  return true;
}

function promptConversion() {
  const ms = tentativas();
  return `Te adjunto un PDF o una captura con los horarios de mis materias de la Universidad Nacional (SIA). Conviértelos a JSON.

${ms.length ? `Incluye solo estas materias:\n${ms.map((m) => `- ${m.codigo} ${m.nombre}`).join('\n')}` : 'Incluye todas las materias que aparezcan.'}

Responde únicamente con el JSON, con esta forma exacta:
{ "materias": [ { "codigo": "1000004", "nombre": "Cálculo Diferencial", "creditos": 4, "grupos": [
  { "grupo": "1", "profesor": "Nombre", "cupos": 20, "horarios": [ { "dia": "Lunes", "inicio": "07:00", "fin": "09:00", "aula": "404-201" } ] }
] } ] }

Reglas: horas en formato de 24 horas; un elemento en "horarios" por cada día; incluye todos los grupos; si un dato no se lee, déjalo vacío y no lo inventes; no incluyas mi nombre ni mi documento.`;
}

// ---------- Editor de una materia y sus grupos ----------
function editor(m) {
  let b = structuredClone(m ?? { codigo: '', nombre: '', creditos: 3, grupos: [], incluir: true });
  const forma = () => html`<h2>${m ? 'Editar materia' : 'Otra materia'}</h2>
    <label>Nombre <input name="nombre" value="${b.nombre}" required maxlength="120"></label>
    <div class="dosCol"><label>Código <input name="codigo" value="${b.codigo}" required maxlength="20"></label><label>Créditos <input name="creditos" type="number" min="0" max="30" value="${b.creditos}" required></label></div>
    ${b.grupos.map((g, i) => html`<fieldset class="grupoE sep"><legend>Grupo ${g.grupo}</legend>
      <div class="dosCol"><label>Número <input data-k="grupo" value="${g.grupo}" required maxlength="40"></label><label>Cupos <input data-k="cupos" type="number" min="0" value="${g.cupos}"></label></div>
      <label>Profesor <input data-k="profesor" value="${g.profesor}" maxlength="150"></label>
      ${g.horarios.map((h, j) => html`<div class="sesion"><label>Día <select data-k="dia">${DIAS.map((t, k) => html`<option value="${k}" ${k === h.dia ? html`selected` : ''}>${t}</option>`)}</select></label>
        <label>Salón <input data-k="aula" value="${h.aula}" maxlength="80"></label>
        <label>Empieza <input data-k="inicio" type="time" value="${typeof h.inicio === 'number' ? hora(h.inicio) : h.inicio}" required></label><label>Termina <input data-k="fin" type="time" value="${typeof h.fin === 'number' ? hora(h.fin) : h.fin}" required></label>
        <button type="button" class="btn chico" data-click="menosClase" data-i="${i}" data-j="${j}">Quitar clase</button></div>`)}
      <div class="fila"><button type="button" class="btn chico" data-click="masClase" data-i="${i}">Agregar clase</button><button type="button" class="btn chico peligro" data-click="menosGrupo" data-i="${i}">Quitar grupo</button></div></fieldset>`)}
    <button type="button" class="btn" data-click="masGrupo">Agregar grupo</button>
    <p class="cuidado" id="err" role="alert" hidden></p>
    <div class="fila fin">${m ? html`<button type="button" class="btn peligro" data-click="quitar">Quitar materia</button>` : ''}<button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Guardar</button></div>`;
  // Antes de redibujar se recoge lo escrito, para no perderlo.
  const recoger = () => {
    const v = (x, k) => x.querySelector(`[data-k=${k}]`).value;
    const f = d.querySelector('form');
    b = { ...b, nombre: f.nombre.value, codigo: f.codigo.value, creditos: f.creditos.value, grupos: [...f.querySelectorAll('.grupoE')].map((g) => ({
      grupo: v(g, 'grupo'), cupos: v(g, 'cupos'), profesor: v(g, 'profesor'),
      horarios: [...g.querySelectorAll('.sesion')].map((s) => ({ dia: Number(v(s, 'dia')), aula: v(s, 'aula'), inicio: v(s, 'inicio'), fin: v(s, 'fin') })) })) };
  };
  const cambiar = (fn, foco) => { recoger(); fn(); pintar(d.querySelector('form'), forma()); (foco && d.querySelector(foco) || d.querySelector('[data-click=masGrupo]')).focus(); };
  const clase = (g) => { const u = g.horarios.at(-1); return u ? { ...u, dia: (u.dia + 2) % 7 } : { dia: 0, inicio: '07:00', fin: '09:00', aula: '' }; };
  const d = dialogo(html`<form data-submit="ok">${forma()}</form>`, {
    click: {
      masGrupo: () => { cambiar(() => { const n = Math.max(0, ...b.grupos.map((g) => parseInt(g.grupo, 10) || 0)) + 1; b.grupos.push({ grupo: String(n), profesor: '', cupos: null, horarios: [clase({ horarios: [] })] }); }, '.grupoE:last-of-type [data-k=profesor]'); },
      menosGrupo: (x) => cambiar(() => b.grupos.splice(x.dataset.i, 1)),
      masClase: (x) => cambiar(() => { const g = b.grupos[x.dataset.i]; g.horarios.push(clase(g)); }, `[data-click=masClase][data-i="${x.dataset.i}"]`),
      menosClase: (x) => cambiar(() => b.grupos[x.dataset.i].horarios.splice(x.dataset.j, 1), `[data-click=masClase][data-i="${x.dataset.i}"]`),
      quitar: async () => { if (await preguntar(`¿Quitar ${m.nombre}?`, 'Se borran también sus grupos y horarios.', [{ t: 'Quitar', v: 'si', clase: 'peligro' }])) { store.borrar('estado', m.id); d.close(); redibujar(); } },
    },
    submit: { ok: () => {
      recoger();
      const errores = [], limpia = validarMateria(b, errores);
      if (limpia.codigo !== m?.codigo && store.uno('estado', idDe(limpia.codigo))) errores.push('Ya tienes una materia con ese código.');
      if (errores.length) { const e = d.querySelector('#err'); e.hidden = false; e.textContent = errores[0]; return; }
      if (m && limpia.codigo !== m.codigo) store.borrar('estado', m.id);
      guardar({ ...limpia, incluir: b.incluir });
      d.close(); redibujar();
    } },
  });
}

// ---------- Horarios ----------
const clave = (s) => Object.keys(s).sort().map((c) => `${c}:${s[c]}`).join('|');
let res = { horarios: [] };

function calcular(reiniciar) {
  const ms = tentativas().filter((m) => m.incluir && m.grupos.length);
  res = generar(ms, filtros);
  const vale = Object.entries(sel).every(([c, g]) => ms.find((m) => m.codigo === c)?.grupos.some((x) => x.grupo === g)) && ms.every((m) => m.codigo in sel);
  if (res.horarios.length ? reiniciar || !vale : !vale) sel = { ...(res.horarios[0]?.sel ?? Object.fromEntries(ms.map((m) => [m.codigo, '']))) };
}

const calendario = (elegidas) => {
  const bloques = elegidas.flatMap(({ m, g, color }) => g.horarios.map((h) => ({ ...h, m, g, color })));
  if (!bloques.length) return '';
  const de = Math.floor(Math.min(...bloques.map((b) => b.inicio)) / 60), a = Math.ceil(Math.max(...bloques.map((b) => b.fin)) / 60);
  const dias = DIAS.slice(0, Math.max(5, ...bloques.map((b) => b.dia + 1)));
  const horas = Array.from({ length: a - de }, (_, i) => de + i);
  return html`<div class="calendario" style="--n:${dias.length};--filas:${horas.length}"><span></span>${dias.map((d) => html`<b><abbr title="${d}">${d.slice(0, 3)}</abbr></b>`)}
    <div class="horas" aria-hidden="true">${horas.map((h) => html`<span>${h}</span>`)}</div>
    ${dias.map((_, d) => {
    const hoy = bloques.filter((b) => b.dia === d).sort((x, y) => x.inicio - y.inicio);
    return html`<div class="dia">${hoy.map((b, i) => {
      const cruces = hoy.filter((x) => x !== b && x.inicio < b.fin && b.inicio < x.fin), ancho = 100 / (cruces.length + 1), puesto = cruces.filter((x) => hoy.indexOf(x) < i).length;
      return html`<button class="bloque ${cruces.length ? 'cruza' : ''}" data-click="sEditar" data-c="${b.m.codigo}" style="--y:${(b.inicio / 60 - de).toFixed(3)};--d:${((b.fin - b.inicio) / 60).toFixed(3)};left:${puesto * ancho}%;width:${ancho}%;background:var(--m${b.color})" aria-label="${b.m.nombre}, ${DIAS[d]} de ${hora(b.inicio)} a ${hora(b.fin)}${b.aula ? `, ${b.aula}` : ''}. Editar">${b.m.nombre}<small>${b.aula}</small></button>`;
    })}</div>`;
  })}</div>`;
};

function verHorarios() {
  const todas = tentativas().filter((m) => m.incluir), ms = todas.filter((m) => m.grupos.length), sin = todas.filter((m) => !m.grupos.length);
  const lista = guardados();
  const abiertos = lista.length ? html`<section class="tarjeta"><h2>Horarios guardados</h2><ul>${lista.map((h) => html`<li class="fila entre guardado"><span>${h.nombre}</span><span class="fila"><button class="btn chico" data-click="sAbrir" data-id="${h.id}" aria-label="Abrir ${h.nombre}">Abrir</button><button class="btn chico peligro" data-click="sBorrar" data-id="${h.id}" aria-label="Borrar ${h.nombre}">Borrar</button></span></li>`)}</ul></section>` : '';
  if (!ms.length) return html`<p class="vacio">${dibujo('calendario')}${todas.length ? 'Tus materias tentativas aún no tienen grupos con horario.' : 'Aún no hay materias para armar el horario.'} Agrégalos en la pestaña Próximo semestre.</p>${abiertos}`;
  const filas = ms.map((m, i) => ({ m, color: (i % 8) + 1, g: m.grupos.find((g) => g.grupo === sel[m.codigo]) }));
  const elegidas = filas.filter((f) => f.g);
  const cruces = (g, m) => elegidas.filter((f) => f.m !== m && chocan(f.g, g)).map((f) => f.m.nombre);
  const pos = res.horarios.findIndex((h) => clave(h.sel) === clave(sel));
  const actual = res.horarios[pos], total = `${res.horarios.length.toLocaleString('es-CO')}${res.tope ? ' o más' : ''}`;
  const horasSel = (k, t, lista2, libre) => html`<label>${t} <select data-change="sFiltro" data-k="${k}"><option value="${libre}">Sin límite</option>${lista2.map((h) => html`<option value="${h * 60}" ${filtros[k] === h * 60 ? html`selected` : ''}>${hora(h * 60)}</option>`)}</select></label>`;
  return html`<section class="tarjeta"><h2>Condiciones</h2>
      <div class="fila" role="group" aria-label="Días libres"><span class="suave">Días libres</span>${DIAS.slice(0, 6).map((d, i) => html`<button class="chip" data-click="sLibre" data-v="${i}" aria-pressed="${String(filtros.libres.includes(i))}">${d}</button>`)}</div>
      <div class="dosCol">${horasSel('desde', 'No empezar antes de', [7, 8, 9, 10, 11, 12, 14], 0)}${horasSel('hasta', 'No terminar después de', [12, 14, 16, 18, 20], 1440)}</div></section>
    ${sin.length ? html`<p class="cuidado">No aparecen porque les faltan horarios: ${sin.map((m) => m.nombre).join(', ')}.</p>` : ''}
    ${res.motivo ? html`<p class="cuidado">No hay un horario sin cruces. ${res.motivo} Puedes elegir los grupos a mano más abajo.</p>` : ''}
    <section class="tarjeta"><div class="fila entre"><div aria-live="polite"><h2>${actual ? `Horario ${(pos + 1).toLocaleString('es-CO')} de ${total}` : 'Horario a tu gusto'}</h2>
      <p class="suave">${suma(elegidas.map((f) => f.m))} créditos${actual ? ` · ${actual.dias} días de clase · ${(actual.huecos / 60).toLocaleString('es-CO', { maximumFractionDigits: 1 })} h de huecos` : ''}</p></div>
      <div class="fila">${res.horarios.length ? html`<button class="btn" data-click="sMover" data-v="-1" ${pos === 0 ? html`disabled` : ''}>Anterior</button><button class="btn" data-click="sMover" data-v="1" ${pos === res.horarios.length - 1 ? html`disabled` : ''}>${pos < 0 ? 'Ver generados' : 'Siguiente'}</button>` : ''}<button class="btn pri" data-click="sGuardar" ${elegidas.length ? '' : html`disabled`}>Guardar</button></div></div>
      ${calendario(elegidas)}
      <ul>${filas.map(({ m, g, color }) => {
    const c = g ? cruces(g, m) : [];
    return html`<li class="eleccion"><i style="background:var(--m${color})"></i><button class="enlace" data-click="sEditar" data-c="${m.codigo}">${m.nombre}</button>
        <select data-change="sGrupo" data-c="${m.codigo}" aria-label="Grupo de ${m.nombre}"><option value="">Sin elegir</option>${m.grupos.map((x) => html`<option value="${x.grupo}" ${x === g ? html`selected` : ''}>Grupo ${x.grupo}: ${cuando(x)}${x !== g && cruces(x, m).length ? ' (se cruza)' : ''}</option>`)}</select>
        ${g ? html`<small class="suave">${[cuando(g), g.profesor, g.cupos !== null && `${g.cupos} cupos`, [...new Set(g.horarios.map((h) => h.aula).filter(Boolean))].join(', ')].filter(Boolean).join(' · ')}</small>` : ''}
        ${c.length ? html`<small class="error">Se cruza con ${c.join(' y ')}.</small>` : ''}</li>`;
  })}</ul></section>${abiertos}`;
}

// Los nombres de las acciones llevan "s" para no chocar con las de pensum.js, que escucha en el contenedor de afuera.
export function montar(el, seccion, planActual, estadosActuales) {
  plan = planActual; estados = estadosActuales;
  const ver = () => {
    const f = el.contains(document.activeElement) ? document.activeElement : null;
    const q = f && ['click', 'change'].filter((t) => f.dataset[t]).map((t) => `[data-${t}="${f.dataset[t]}"]${['c', 'v', 'k', 'id'].filter((k) => f.dataset[k]).map((k) => `[data-${k}="${CSS.escape(f.dataset[k])}"]`).join('')}`)[0];
    pintar(el, seccion === 'horario' ? verHorarios() : verTentativas());
    if (q) el.querySelector(q)?.focus({ preventScroll: true });
  };
  redibujar = () => { if (seccion === 'horario') calcular(); ver(); };
  redibujar();
  const regenerar = () => { calcular(true); ver(); };
  delegar(el, {
    click: {
      sEditar: (b) => editor(store.uno('estado', idDe(b.dataset.c))),
      sNueva: () => editor(null),
      sPegar: () => {
        const d = dialogo(html`<h2>Pegar horarios</h2><form data-submit="ok"><textarea name="t" class="mono" rows="12" required aria-label="Texto de los horarios" placeholder="1000004 Cálculo Diferencial&#10;Grupo 1&#10;Profesor: Nombre&#10;Lunes y miércoles 07:00 a 09:00 404-201"></textarea>
          <div class="fila fin"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Leer</button></div></form>`,
        { submit: { ok: (f) => { if (cargar(f.t.value)) d.close(); } } });
      },
      sPrompt: () => mostrarPrompt('Convertir PDF o captura', promptConversion()),
      sLibre: (b) => { const n = Number(b.dataset.v); filtros.libres = filtros.libres.includes(n) ? filtros.libres.filter((x) => x !== n) : [...filtros.libres, n]; regenerar(); },
      sMover: (b) => {
        const pos = res.horarios.findIndex((h) => clave(h.sel) === clave(sel));
        sel = { ...res.horarios[Math.max(0, pos + Number(b.dataset.v))].sel }; ver();
      },
      sGuardar: () => {
        const d = dialogo(html`<h2>Guardar horario</h2><form data-submit="ok"><label>Nombre <input name="nombre" required maxlength="60" value="Opción ${guardados().length + 1}"></label>
          <div class="fila fin"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Guardar</button></div></form>`,
        { submit: { ok: (f) => { store.guardar('estado', { id: `hor-${store.nuevoId()}`, nombre: f.nombre.value.trim() || 'Horario', sel }); d.close(); ver(); aviso('Horario guardado'); } } });
      },
      sAbrir: (b) => {
        const h = store.uno('estado', b.dataset.id), ms = tentativas().filter((m) => m.incluir && m.grupos.length);
        const esta = (c, g) => ms.find((m) => m.codigo === c)?.grupos.some((x) => x.grupo === g);
        sel = Object.fromEntries(ms.map((m) => [m.codigo, esta(m.codigo, h.sel[m.codigo]) ? h.sel[m.codigo] : '']));
        ver(); el.scrollIntoView();
        if (Object.entries(h.sel).some(([c, g]) => g && !esta(c, g))) aviso('Algunas materias o grupos de este horario ya no están en tu lista', 'mal');
      },
      sBorrar: async (b) => { const h = store.uno('estado', b.dataset.id); if (await preguntar(`¿Borrar ${h.nombre}?`, 'Tus materias y grupos se conservan.', [{ t: 'Borrar', v: 'si', clase: 'peligro' }])) { store.borrar('estado', h.id); ver(); } },
    },
    change: {
      sIncluir: (i) => { guardar({ ...store.uno('estado', idDe(i.dataset.c)), incluir: i.checked }); ver(); },
      sArchivo: async (i) => { const t = await i.files[0].text(); i.value = ''; cargar(t); },
      sFiltro: (s) => { filtros[s.dataset.k] = Number(s.value); regenerar(); },
      sGrupo: (s) => { sel = { ...sel, [s.dataset.c]: s.value }; ver(); },
    },
    submit: { sAgregar: (f) => {
      const { codigo, nombre, creditos } = plan.materias.find((m) => m.codigo === f.codigo.value);
      guardar({ codigo, nombre, creditos, grupos: [], incluir: true }); ver();
    } },
  });
}
