import { html, pintar, delegar } from '../lib/ui.js';
import { cabecera, dibujo } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import { leer, mostrar } from '../lib/eng.js';
import * as K from '../lib/calc.js';
import { esquema, limites } from '../lib/esquemas.js';
import { CALCULADORAS, leerPuntos, recta } from '../data/calculadoras.js';
import { PINOUTS } from '../data/pinouts.js';
import { RECURSOS } from '../data/recursos.js';

// Las cinco primeras tienen formulario propio en este archivo; las demás se describen en js/data/calculadoras.js.
const PROPIAS = [
  { id: 'colores', s: 'Código de componentes', t: 'Código de colores de resistencias' }, { id: 'ohm', s: 'Circuitos básicos', t: 'Ley de Ohm' }, { id: 'divisor', s: 'Circuitos básicos', t: 'Divisor de voltaje' },
  { id: 'impedancia', s: 'Circuitos básicos', t: 'Reactancia e impedancia' }, { id: 'filtros', s: 'Circuitos básicos', t: 'Filtros RC y RL' },
];
const GRUPOS = { calculadoras: ['Calculadoras', [...PROPIAS, ...CALCULADORAS]], pines: ['Pines', PINOUTS], recursos: ['Recursos', RECURSOS] };
// Color de muestra para las columnas de color.
const MUESTRA = { negro: '#1b1b1b', café: '#7a4a21', rojo: '#c8281e', naranja: '#e8761a', amarillo: '#ecc91c', verde: '#2f8f3a', azul: '#2458c5', violeta: '#7b3fa8', gris: '#8a8f96', blanco: '#f2f2f2', rosado: '#f29bb7', aguamarina: '#3fd0c9', beige: '#d2b48c', 'verde limón': '#9be22d', 'verde azulado': '#1f8a80' };
let grupo = 'calculadoras', filtro = '', tab, def, raiz;
// Los valores escritos se conservan mientras la app esté abierta.
const V = {
  n: 4, bandas: [4, 7, 2, 10], ohmios: '4.7k',
  vin: '12', r1: '10k', r2: '4.7k', rl: '', vobj: '',
  ov: '12', oi: '', or: '1k', op: '',
  f: '60', zr: '10', zl: '10m', zc: '', con: 'serie',
  red: 'RC', tipo: 'bajo', fr: '1k', fx: '100n', fobj: '', ff: '',
};
// Los valores de cada calculadora nueva quedan en este dispositivo, para no perder una tabla de mediciones al cerrar la app.
const G = store.ajuste('calculos', {});
const inicial = (d) => Object.fromEntries((d.op ?? []).map(([k, o]) => [k, o[0][0]]).reverse());

const campo = (k, t, u, ej) => html`<label>${t} <span class="unidad"><input data-input="v" name="${k}" value="${V[k]}" placeholder="${ej ?? ''}" autocomplete="off" autocapitalize="off" spellcheck="false"><i>${u}</i></span></label>`;
const elegir = (k, ops) => html`<div class="pestanas">${ops.map(([v, t]) => html`<button data-click="op" data-k="${k}" data-v="${v}" aria-pressed="${String(V[k] === v)}">${t}</button>`)}</div>`;
const fila = (t, v, clave) => html`<div class="${clave ? 'clave' : ''}"><dt>${t}</dt><dd>${v}</dd></div>`;
const falta = (t) => html`<p class="suave">${t}</p>`;
const mal = (ks) => ks.filter((k) => V[k].trim() && !Number.isFinite(leer(V[k])));
const NOENT = 'Hay un valor que no se entiende. Usa por ejemplo 4.7k, 100n o 10m.';

const calc = {
  colores() {
    const r = K.resistenciaDeColores(V.bandas);
    const inv = K.coloresDeResistencia(leer(V.ohmios), V.n);
    return html`<dl class="res">${fila('Valor', `${mostrar(r.ohm, 'Ω')} ±${r.tol}%`, true)}${fila('Rango', `${mostrar(r.min, 'Ω')} a ${mostrar(r.max, 'Ω')}`)}</dl>
      <hr>${campo('ohmios', 'Tengo el valor y busco los colores', 'Ω')}
      <p id="inv">${colInv(inv)}</p>`;
  },
  divisor() {
    const [vin, r1, r2] = ['vin', 'r1', 'r2'].map((k) => leer(V[k]));
    if (mal(['vin', 'r1', 'r2', 'rl', 'vobj']).length) return falta(NOENT);
    const out = [];
    if (vin > 0 && r1 > 0 && r2 > 0) {
      const rl = V.rl.trim() ? leer(V.rl) : Infinity;
      if (!(rl > 0)) return falta('La carga debe ser mayor que 0 Ω.');
      const d = K.divisor({ vin, r1, r2, rl });
      out.push(fila(rl === Infinity ? 'Vout sin carga' : 'Vout con carga', mostrar(d.vout, 'V'), true), fila('Corriente por R1', mostrar(d.i, 'A')), fila('Potencia en R1', mostrar(d.p1, 'W')), fila('Potencia en R2', mostrar(d.p2, 'W')));
    }
    if (V.vobj.trim()) {
      const x = K.divisorR2({ vin, r1, vout: leer(V.vobj) });
      out.push(fila('R2 para el Vout que buscas', Number.isFinite(x) ? mostrar(x, 'Ω') : 'Vout debe ser menor que Vin'));
    }
    return out.length ? html`<dl class="res">${out}</dl>` : falta('Escribe Vin, R1 y R2 con valores mayores que 0.');
  },
  ohm() {
    const ks = { ov: 'v', oi: 'i', or: 'r', op: 'p' };
    if (mal(Object.keys(ks)).length) return falta(NOENT);
    const llenos = Object.keys(ks).filter((k) => V[k].trim());
    if (llenos.length !== 2) return falta(`Escribe exactamente dos valores y deja vacíos los otros dos. Ahora hay ${llenos.length}.`);
    if (llenos.some((k) => !(leer(V[k]) > 0))) return falta('Usa valores mayores que 0.');
    const o = K.ohm(Object.fromEntries(llenos.map((k) => [ks[k], leer(V[k])])));
    return html`<dl class="res">${[['v', 'Voltaje', 'V'], ['i', 'Corriente', 'A'], ['r', 'Resistencia', 'Ω'], ['p', 'Potencia', 'W']].map(([k, t, u]) => fila(t, mostrar(o[k], u), !llenos.some((l) => ks[l] === k)))}</dl>
      <p class="suave">Elige una resistencia de al menos ${mostrar(o.p * 2, 'W')} para trabajar al 50% de su potencia.</p>`;
  },
  impedancia() {
    if (mal(['f', 'zr', 'zl', 'zc']).length) return falta(NOENT);
    const f = leer(V.f), r = leer(V.zr), l = leer(V.zl), c = leer(V.zc);
    if (!(f > 0)) return falta('Escribe una frecuencia mayor que 0.');
    if (!(l > 0) && !(c > 0) && !(r > 0)) return falta('Escribe al menos R, L o C.');
    const z = K.impedancia({ f, r: r > 0 ? r : 0, l: l > 0 ? l : NaN, c: c > 0 ? c : NaN, paralelo: V.con === 'paralelo' });
    return html`<dl class="res">${fila('|Z|', mostrar(z.z, 'Ω'), true)}${fila('Ángulo', `${z.fase.toFixed(1)}°`, true)}
      ${Number.isFinite(z.re) ? fila('Forma rectangular', `${mostrar(z.re, '')} ${z.im < 0 ? '−' : '+'} j ${mostrar(Math.abs(z.im), '')} Ω`) : ''}
      ${l > 0 ? fila('XL', mostrar(z.xl, 'Ω')) : ''}${c > 0 ? fila('XC', mostrar(z.xc, 'Ω')) : ''}${l > 0 && c > 0 ? fila('Resonancia', mostrar(z.f0, 'Hz')) : ''}</dl>
      <p class="suave">${Math.abs(z.fase) < 0.05 ? 'Comportamiento resistivo.' : z.fase > 0 ? 'Comportamiento inductivo: la corriente se atrasa.' : 'Comportamiento capacitivo: la corriente se adelanta.'}</p>`;
  },
  filtros() {
    if (mal(['fr', 'fx', 'fobj', 'ff']).length) return falta(NOENT);
    const r = leer(V.fr), x = leer(V.fx), u = V.red === 'RC' ? 'F' : 'H';
    if (!(r > 0) || !(x > 0)) return falta(`Escribe R y ${V.red === 'RC' ? 'C' : 'L'} con valores mayores que 0.`);
    const fc = V.red === 'RC' ? K.fcRC(r, x) : K.fcRL(r, x);
    const ff = leer(V.ff), fo = leer(V.fobj);
    const g = ff > 0 ? K.respuesta(ff, fc, V.tipo) : null;
    return html`<dl class="res">${fila('Frecuencia de corte (−3 dB)', mostrar(fc, 'Hz'), true)}${fila('Constante de tiempo', mostrar(V.red === 'RC' ? r * x : x / r, 's'))}
      ${g ? html`${fila(`Ganancia a ${mostrar(ff, 'Hz')}`, `${g.db.toFixed(1)} dB (${(g.mag * 100).toFixed(1)}%)`)}${fila('Desfase', `${g.fase.toFixed(1)}°`)}` : ''}
      ${fo > 0 ? fila(`${V.red === 'RC' ? 'C' : 'L'} para cortar en ${mostrar(fo, 'Hz')}`, mostrar(K.componenteFiltro(V.red, fo, r), u)) : ''}</dl>
      ${curva(fc, ff)}<p class="suave">${{ RCbajo: 'R en serie y C a GND. Salida en C.', RCalto: 'C en serie y R a GND. Salida en R.', RLbajo: 'L en serie y R a GND. Salida en R.', RLalto: 'R en serie y L a GND. Salida en L.' }[V.red + V.tipo]}</p>`;
  },
};

const colInv = (inv) => (!inv ? 'Escribe un valor entre 0.1 Ω y 99 GΩ.' : `${inv.bandas.map((i) => K.COLORES[i].nombre).join(', ')}${inv.exacto ? '' : `. Es el valor más cercano con ${V.n} bandas: ${mostrar(K.resistenciaDeColores(inv.bandas).ohm, 'Ω')}`}`);

// Ganancia en dB desde fc/100 hasta fc·100.
function curva(fc, ff) {
  const W = 340, H = 150, X = (f) => 34 + ((Math.log10(f / fc) + 2) / 4) * (W - 44), Y = (db) => 10 + (-Math.max(db, -40) / 40) * (H - 34);
  const pts = Array.from({ length: 81 }, (_, i) => { const f = fc * 10 ** (-2 + i / 20); return `${X(f).toFixed(1)},${Y(K.respuesta(f, fc, V.tipo).db).toFixed(1)}`; }).join(' ');
  const dentro = ff >= fc / 100 && ff <= fc * 100;
  return html`<svg class="curva" viewBox="0 0 ${W} ${H}" role="img" aria-label="Respuesta en frecuencia, corte en ${mostrar(fc, 'Hz')}">
    ${[0, -20, -40].map((d) => html`<line class="eje" x1="34" x2="${W - 10}" y1="${Y(d)}" y2="${Y(d)}"/><text x="30" y="${Y(d) + 4}" text-anchor="end">${d}</text>`)}
    ${[0.01, 1, 100].map((k, i) => html`<text x="${X(fc * k)}" y="${H - 6}" text-anchor="${['start', 'middle', 'end'][i]}">${mostrar(fc * k, 'Hz')}</text>`)}
    <line class="corte" x1="${X(fc)}" x2="${X(fc)}" y1="10" y2="${H - 24}"/><polyline points="${pts}"/>
    ${dentro ? html`<circle r="4" cx="${X(ff)}" cy="${Y(K.respuesta(ff, fc, V.tipo).db)}"/>` : ''}</svg><p class="suave">Ganancia (dB) según la frecuencia</p>`;
}

const formularios = {
  colores: () => html`<div class="pestanas"><button data-click="nb" data-v="4" aria-pressed="${String(V.n === 4)}">4 bandas</button><button data-click="nb" data-v="5" aria-pressed="${String(V.n === 5)}">5 bandas</button></div>
    <div class="resistor" aria-hidden="true"><i></i><div>${V.bandas.map((b) => html`<b style="background:${K.COLORES[b].css}"></b>`)}</div><i></i></div>
    <div class="bandas">${V.bandas.map((b, i) => {
    const nd = V.n - 2;
    const ok = (c) => (i < nd ? c.digito != null : i === nd ? true : c.tol != null);
    return html`<label>${i < nd ? `Dígito ${i + 1}` : i === nd ? 'Multiplicador' : 'Tolerancia'}<select data-change="banda" data-i="${i}">${K.COLORES.map((c, j) => (ok(c) ? html`<option value="${j}" ${j === b ? html`selected` : ''}>${c.nombre}${i < nd ? ` (${c.digito})` : i === nd ? ` (×10^${c.exp})` : ` (±${c.tol}%)`}</option>` : ''))}</select></label>`;
  })}</div>`,
  divisor: () => html`${campo('vin', 'Voltaje de entrada', 'V')}${campo('r1', 'R1 (arriba)', 'Ω')}${campo('r2', 'R2 (a GND)', 'Ω')}${campo('rl', 'Carga en paralelo con R2', 'Ω', 'Opcional')}${campo('vobj', 'Vout que buscas', 'V', 'Opcional')}`,
  ohm: () => html`${campo('ov', 'Voltaje', 'V')}${campo('oi', 'Corriente', 'A')}${campo('or', 'Resistencia', 'Ω')}${campo('op', 'Potencia', 'W')}<button class="btn chico" data-click="limpiarOhm">Vaciar los cuatro</button>`,
  impedancia: () => html`${elegir('con', [['serie', 'En serie'], ['paralelo', 'En paralelo']])}${campo('f', 'Frecuencia', 'Hz')}${campo('zr', 'Resistencia', 'Ω', 'Vacío si no hay')}${campo('zl', 'Inductancia', 'H', 'Vacío si no hay')}${campo('zc', 'Capacitancia', 'F', 'Vacío si no hay')}`,
  filtros: () => html`${elegir('red', [['RC', 'RC'], ['RL', 'RL']])}${elegir('tipo', [['bajo', 'Pasa bajos'], ['alto', 'Pasa altos']])}${campo('fr', 'Resistencia', 'Ω')}${campo('fx', V.red === 'RC' ? 'Capacitancia' : 'Inductancia', V.red === 'RC' ? 'F' : 'H')}${campo('fobj', 'Frecuencia de corte que buscas', 'Hz', 'Opcional')}${campo('ff', 'Evaluar en la frecuencia', 'Hz', 'Opcional')}`,
};

// ---------- Calculadoras declarativas ----------
const estado = () => (G[tab] ??= inicial(def));
const campos = () => { const e = estado(); return (typeof def.c === 'function' ? def.c(e) : def.c).map(([k, t, u, v, o = '']) => ({ k, t, u, o, v: e[k] ?? v })); };

function campoNuevo({ k, t, u, o, v }) {
  if (Array.isArray(u)) return html`<label>${t} <select data-change="dsel" name="${k}">${u.map(([x, n]) => html`<option value="${x}" ${x === v ? html`selected` : ''}>${n}</option>`)}</select></label>`;
  if (o === 'p') return html`<label>${t} <textarea class="mono" data-input="d" name="${k}" rows="6" spellcheck="false" autocapitalize="off">${v}</textarea></label>`;
  return html`<label>${t} <span class="unidad"><input data-input="d" name="${k}" value="${v}" placeholder="${o === 'o' ? 'Opcional' : ''}" autocomplete="off" autocapitalize="off" spellcheck="false"><i>${u}</i></span></label>`;
}

let ultimo = {};
function calcular() {
  const v = { ...estado() };
  ultimo = { v, r: {} };
  const e = leerCampos(v);
  if (e) return e;
  const r = def.f(v);
  if (r.error) return html`<p class="cuidado">${r.error}</p>`;
  ultimo.r = Object.fromEntries(r.r);
  return html`<dl class="res">${r.r.map(([t, x, c]) => fila(t, x, c))}</dl>${r.g ? dispersion(r.g) : ''}${r.n ? html`<p class="suave">${r.n}</p>` : ''}`;
}
// Convierte los campos a números dentro de v. Devuelve el aviso del primer valor que falta o no sirve.
function leerCampos(v) {
  for (const { k, t, u, o, v: x } of campos()) {
    if (Array.isArray(u) || o === 't') { v[k] = x; continue; }
    if (o === 'p') { v[k] = leerPuntos(x); continue; }
    if (o === 'l') { v[k] = x.trim().split(/\s+/).map(leer); if (v[k].some((n) => !(n > 0))) return falta('Escribe valores mayores que 0, separados por espacio. Por ejemplo: 1k 2.2k 4.7k.'); continue; }
    v[k] = leer(x);
    if (!x.trim()) { if (o === 'o') continue; return falta(`Escribe ${t}.`); }
    if (!Number.isFinite(v[k])) return falta(`No se entiende el valor de ${t}. Usa por ejemplo 4.7k, 100n o 10m.`);
    if (o !== 's' && !(v[k] > 0)) return falta(`${t}: usa un valor mayor que 0.`);
  }
}

// ---------- Esquema interactivo ----------
const UNIDADES = { vin: 'V', r1: 'Ω', r2: 'Ω', rl: 'Ω', ov: 'V', oi: 'A', or: 'Ω', op: 'W', f: 'Hz', zr: 'Ω', zl: 'H', zc: 'F', fr: 'Ω' };
const PREFIJO = ['V', 'A', 'Ω', 'F', 'H', 'W', 'Hz', 's', 'A/V²'];
const conUnidad = (x, u) => (!Number.isFinite(x) ? '' : PREFIJO.includes(u) ? mostrar(x, u) : `${Number(x.toPrecision(4))}${u === '%' ? '' : ' '}${u}`.trim());
let foco = null;
function datos() {
  const { v, r } = calc[tab] ? { v: { ...V }, r: {} } : ultimo, t = {};
  if (calc[tab]) for (const k of [...Object.keys(UNIDADES), 'fx']) { v[k] = leer(V[k]); t[k] = conUnidad(v[k], UNIDADES[k] ?? (V.red === 'RC' ? 'F' : 'H')); }
  else for (const { k, u } of campos()) if (typeof v[k] === 'number') t[k] = conUnidad(v[k], u);
  return { v, t, r, m: v.m };
}
// El esquema se redibuja con cada cambio; la barra solo al tocar otra pieza, para no soltarla mientras se arrastra.
function verEsquema() {
  const c = raiz.querySelector('#esq'); if (!c) return;
  const s = esquema(tab, datos(), foco);
  c.classList.toggle('viejo', !s);
  if (s) pintar(c, s);
  c.parentElement.hidden = !c.firstChild;
}
const resultado = () => { pintar(raiz.querySelector('#sal'), calc[tab] ? calc[tab]() : calcular()); verEsquema(); };
const entrada = () => { const [k, i] = foco.split(':'); return { el: raiz.querySelector(`#datos [name="${k}"]`), i }; };
const PISTA = 'Toca una pieza o un valor para cambiarlo.';
function verBarra() {
  const { el, i } = entrada(), partes = i ? el.value.trim().split(/\s+/) : [el.value], x = leer(partes[i ?? 0]);
  if (el.tagName !== 'INPUT' || !Number.isFinite(x)) { foco = null; pintar(raiz.querySelector('#barraEsq'), PISTA); el.focus(); return; }
  const c = calc[tab] ? null : campos().find((f) => f.k === el.name), l = limites(tab, el.name, datos().v, x, c?.o === 's');
  const nombre = i ? `Componente ${Number(i) + 1}` : el.closest('label').firstChild.textContent.trim();
  pintar(raiz.querySelector('#barraEsq'), html`<label>${nombre} <input type="range" data-input="barra" min="${l.min}" max="${l.max}" step="${l.paso}" value="${l.log ? Math.log10(x) : x}" data-log="${l.log ? 1 : ''}"></label><button class="btn chico" data-click="escribir">Escribir el valor</button>`);
}
function moverBarra(b) {
  const { el, i } = entrada(), x = b.dataset.log ? Number((10 ** b.value).toPrecision(2)) : Number(Number(b.value).toPrecision(3));
  const u = el.nextElementSibling.textContent, txt = PREFIJO.includes(u) ? mostrar(x).replace(' ', '').replace('µ', 'u') : String(x);
  el.value = i ? el.value.trim().split(/\s+/).map((y, j) => (j === Number(i) ? txt : y)).join(' ') : txt;
  b.setAttribute('aria-valuetext', `${txt} ${u}`);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

// Puntos medidos y la recta que mejor se ajusta.
function dispersion({ ps, x, y }) {
  const W = 340, H = 190, xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]), { m, b } = recta(ps);
  const lim = (a) => { const i = Math.min(...a), j = Math.max(...a), d = (j - i || Math.abs(j) || 1) * 0.12; return [i - d, j + d]; };
  const [x0, x1] = lim(xs), [y0, y1] = lim([...ys, m * Math.min(...xs) + b, m * Math.max(...xs) + b]);
  const X = (v) => 44 + ((v - x0) / (x1 - x0)) * (W - 54), Y = (v) => 10 + ((y1 - v) / (y1 - y0)) * (H - 52), c = (v) => Number(v.toPrecision(3));
  return html`<svg class="curva" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mediciones de ${y} según ${x} y recta de ajuste">
    ${[Math.min(...ys), Math.max(...ys)].map((v) => html`<line class="eje" x1="44" x2="${W - 10}" y1="${Y(v)}" y2="${Y(v)}"/><text x="40" y="${Y(v) + 4}" text-anchor="end">${c(v)}</text>`)}
    ${[Math.min(...xs), Math.max(...xs)].map((v) => html`<text x="${X(v)}" y="${H - 28}" text-anchor="middle">${c(v)}</text>`)}
    <polyline points="${X(x0)},${Y(m * x0 + b)} ${X(x1)},${Y(m * x1 + b)}"/>${ps.map(([p, q]) => html`<circle r="4" cx="${X(p)}" cy="${Y(q)}"/>`)}
    <text x="${W / 2 + 17}" y="${H - 8}" text-anchor="middle">${y} según ${x}</text></svg>`;
}

// Circuito de prueba en emisor o fuente común.
const circuito = (t) => {
  const q = t === 'bjt', L = q ? ['VBB', 'RB', 'VCC', 'RC', 'C', 'B', 'E'] : ['VGG', 'RG', 'VDD', 'RD', 'D', 'G', 'S'];
  return html`<svg class="esquema" viewBox="0 0 320 190" role="img" aria-label="Circuito de prueba: ${L[0]} alimenta ${q ? 'la base' : 'la compuerta'} por ${L[1]}, ${L[2]} alimenta ${q ? 'el colector' : 'el drenador'} por ${L[3]}, y ${q ? 'el emisor' : 'la fuente'} va a GND">
    <path d="M40 90v-6m0 6h28M68 90l3-7 6 14 6-14 6 14 6-14 6 14 3-7h36M190 20v16l-7 3 14 6-14 6 14 6-14 6 14 6-7 3v${q ? 1 : 4}M190 20h80v40M270 90v80H40V120M40 90v10M190 130v40"/>
    ${q ? html`<path d="M140 90h20M160 74v32M160 83l30-10v-0M160 97l30 14v19M181 111l9 0-5-8"/>` : html`<path d="M140 90v14h14M154 74v32M162 72v9M162 86v9M162 99v9M162 76h28M162 103h28v27M162 90h28v13M172 85l-9 5 9 5"/>`}
    <circle cx="40" cy="110" r="12"/><circle cx="270" cy="75" r="15"/><path d="M180 170h20M184 175h12M188 180h4"/>
    <text x="22" y="82">${L[0]}</text><text x="78" y="78">${L[1]}</text><text x="256" y="50" text-anchor="end">${L[2]}</text><text x="204" y="50">${L[3]}</text><text x="196" y="82">${L[4]}</text><text x="146" y="70" text-anchor="end">${L[5]}</text><text x="196" y="126">${L[6]}</text>
    <text x="40" y="114" text-anchor="middle">+</text><text x="270" y="79" text-anchor="middle">+</text></svg>`;
};
const guia = () => {
  const e = estado();
  return html`<details class="tarjeta" ${e.m === 'pines' ? html`open` : ''}><summary>Cómo medirlo</summary><ol class="pasos">${def.guia[e.m].map((p) => html`<li>${p}</li>`)}</ol>
    ${e.m === 'pines' ? '' : html`${circuito(def.circuito)}<p class="suave">Circuito para ${def.circuito === 'bjt' ? 'NPN' : 'canal N'}. En ${def.circuito === 'bjt' ? 'PNP' : 'canal P'}, invierte las dos fuentes. No pases de los límites de voltaje, corriente y potencia de la hoja de datos.</p>`}</details>`;
};
const forma = () => html`<h2>${campos().length ? 'Datos' : 'Qué quieres medir'}</h2>
  ${(def.op ?? []).map(([k, ops]) => html`<div class="pestanas">${ops.map(([v, t]) => html`<button data-click="dop" data-k="${k}" data-v="${v}" aria-pressed="${String(estado()[k] === v)}">${t}</button>`)}</div>`)}
  ${campos().map(campoNuevo)}${campos().length ? html`<div class="fila entre"><p class="suave">Prefijos: p, n, u, m, k, M.</p><button class="btn chico" data-click="ejemplo">Volver al ejemplo</button></div>` : ''}`;

// ---------- Pines y recursos ----------
const muestras = (x) => x.split('/').map((c) => MUESTRA[c.trim().toLowerCase()]).filter(Boolean).map((c) => html`<i class="muestra" style="background:${c}"></i>`);
const verTabla = (t) => html`<section class="tarjeta"><h2>${t.t}</h2><div class="desliza" tabindex="0" role="region" aria-label="${t.t}"><table><thead><tr>${t.cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
  <tbody>${t.filas.map((f) => html`<tr>${f.map((x, i) => html`<td>${/^Color/.test(t.cols[i]) ? muestras(x) : ''}${x}</td>`)}</tr>`)}</tbody></table></div></section>`;
const verVista = (t) => html`<section class="tarjeta"><h2>${t.t}</h2><div class="desliza" tabindex="0" role="region" aria-label="${t.t}"><div class="vista">${t.vista.map((f) => html`<div>${f.map((p) => html`<span>${p}</span>`)}</div>`)}</div></div></section>`;
const verDip = (t) => {
  const n = t.dip.length, h = n / 2, nombre = (p) => p.replaceAll('_', ' ');
  return html`<section class="tarjeta"><h2>${t.t}</h2><table class="dip"><tbody>${Array.from({ length: h }, (_, i) => html`<tr><td>${nombre(t.dip[i])}</td><td>${i + 1}</td><td>${n - i}</td><td>${nombre(t.dip[n - 1 - i])}</td></tr>`)}</tbody></table></section>`;
};
const verFicha = () => html`${def.n ? html`<p class="nota2">${def.n}</p>` : ''}
  ${def.simbolos ? html`<section class="tarjeta"><ul class="simbolos">${def.simbolos.map(([t, d]) => html`<li><svg viewBox="-2 -2 64 44" aria-hidden="true"><path d="${d}"/></svg>${t}</li>`)}</ul></section>` : ''}
  <div class="fichas">${(def.tablas ?? []).map((t) => (t.dip ? verDip(t) : t.vista ? verVista(t) : verTabla(t)))}</div>`;

// ---------- Navegación ----------
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Busca también dentro de las tablas: así "LM358" o "BC547" llevan a su ficha.
const indice = Object.entries(GRUPOS).flatMap(([g, [, l]]) => l.map((d) => ({ d, g, busca: plano(`${d.t} ${d.s} ${(d.tablas ?? []).map((t) => `${t.t} ${(t.filas ?? []).map((f) => f[0]).join(' ')}`).join(' ')}`) })));
const enlaces = (l) => html`<ul class="indice">${l.map((d) => html`<li><a href="#/herramientas?v=${d.id}"><span class="lamina">${dibujo(d.id)}</span><span>${d.t}</span></a></li>`)}</ul>`;
function lista() {
  const q = plano(filtro.trim());
  if (q) {
    const l = indice.filter((x) => q.split(/\s+/).every((p) => x.busca.includes(p)));
    return l.length ? enlaces(l.map((x) => x.d)) : html`<p class="vacio">${dibujo('revisar')}No hay resultados para "${filtro}". Prueba con el nombre de la parte o del conector.</p>`;
  }
  const l = GRUPOS[grupo][1];
  return html`${[...new Set(l.map((d) => d.s))].map((s) => html`<section class="grupo"><h2>${s}</h2>${enlaces(l.filter((d) => d.s === s))}</section>`)}`;
}

function dibujar() {
  if (!def) {
    pintar(raiz, html`${cabecera('herramientas', 'Cálculos', 'Calculadoras, pines y tablas de consulta.')}<input type="search" data-input="filtro" value="${filtro}" placeholder="Buscar: LM358, HDMI, MOSFET" aria-label="Buscar en Cálculos" autocomplete="off">
      <div class="pestanas">${Object.entries(GRUPOS).map(([k, [t]]) => html`<button data-click="grupo" data-v="${k}" aria-pressed="${String(grupo === k)}">${t}</button>`)}</div><div id="lista">${lista()}</div>`);
    return;
  }
  const volver = html`<a class="volver" href="#/herramientas">Volver a ${GRUPOS[grupo][0]}</a>`, titulo = html`<div class="tituloFicha"><span class="lamina">${dibujo(def.id)}</span><h1>${def.t}</h1></div>`;
  if (!calc[tab] && !def.f) { pintar(raiz, html`${volver}${titulo}${verFicha()}`); return; }
  foco = null;
  pintar(raiz, html`${volver}${titulo}<div class="dosCol calc"><section class="tarjeta" id="cajaEsq" hidden><div id="esq"></div><div id="barraEsq" class="suave">${PISTA}</div></section>${calc[tab]
    ? html`<section class="tarjeta" id="datos"><h2>Datos</h2>${formularios[tab]()}${tab === 'colores' ? '' : html`<p class="suave">Prefijos: p, n, u, m, k, M. También sirve 4k7.</p>`}</section><section class="tarjeta" id="sal" aria-live="polite">${calc[tab]()}</section>`
    : html`<section class="tarjeta" id="datos">${forma()}</section><div><section class="tarjeta" id="sal" aria-live="polite">${calcular()}</section>${def.guia ? guia() : ''}</div>`}</div>`);
  verEsquema();
  const b = raiz.querySelector('#barraEsq'); b.hidden = !raiz.querySelector('#esq [data-k]');
}

export default {
  titulo: 'Cálculos',
  montar(el, params) {
    raiz = el;
    const x = indice.find((i) => i.d.id === params?.get('v'));
    def = x?.d; tab = def?.id;
    if (x) grupo = x.g;
    dibujar();
    delegar(el, {
      input: { v: (i) => {
        V[i.name] = i.value;
        // El campo del código de colores inverso está dentro del resultado: se actualiza solo su texto.
        if (i.name === 'ohmios') el.querySelector('#inv').textContent = colInv(K.coloresDeResistencia(leer(V.ohmios), V.n));
        else resultado();
      },
      d: (i) => { estado()[i.name] = i.value; store.guardarAjuste('calculos', G); resultado(); },
      barra: moverBarra,
      filtro: (i) => { filtro = i.value; pintar(el.querySelector('#lista'), lista()); } },
      change: {
        dsel: (s) => { estado()[s.name] = s.value; store.guardarAjuste('calculos', G); dibujar(); el.querySelector(`select[name="${s.name}"]`).focus(); },
        banda: (s) => { V.bandas[s.dataset.i] = Number(s.value); const i = s.dataset.i; dibujar(); el.querySelector(`select[data-i="${i}"]`).focus(); } },
      click: {
        foco: (g) => { foco = g.dataset.k; verBarra(); verEsquema(); },
        escribir: () => { const { el: c } = entrada(); c.focus(); c.select(); },
        grupo: (b) => { grupo = b.dataset.v; filtro = ''; dibujar(); el.querySelector(`[data-click=grupo][data-v=${grupo}]`).focus(); },
        dop: (b) => { estado()[b.dataset.k] = b.dataset.v; store.guardarAjuste('calculos', G); dibujar(); el.querySelector(`[data-click=dop][data-v="${b.dataset.v}"]`).focus(); },
        ejemplo: () => { const e = estado(); G[tab] = Object.fromEntries((def.op ?? []).map(([k]) => [k, e[k]])); store.guardarAjuste('calculos', G); dibujar(); },
        nb: (b) => { const n = Number(b.dataset.v); if (n === V.n) return; V.n = n; V.bandas = n === 5 ? [4, 7, 0, 1, 1] : [4, 7, 2, 10]; dibujar(); },
        op: (b) => { V[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'red') V.fx = b.dataset.v === 'RC' ? '100n' : '10m'; dibujar(); },
        limpiarOhm: () => { V.ov = V.oi = V.or = V.op = ''; dibujar(); el.querySelector('[name=ov]').focus(); },
      },
    });
  },
};
