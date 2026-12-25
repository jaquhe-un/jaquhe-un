import { html, pintar, delegar } from '../lib/ui.js';
import { leer, mostrar } from '../lib/eng.js';
import * as K from '../lib/calc.js';

const TABS = { colores: 'Código de colores', divisor: 'Divisor de voltaje', ohm: 'Ley de Ohm', impedancia: 'Reactancia e impedancia', filtros: 'Filtros RC y RL' };
let tab = 'colores', raiz;
// Los valores escritos se conservan mientras la app esté abierta.
const V = {
  n: 4, bandas: [4, 7, 2, 10], ohmios: '4.7k',
  vin: '12', r1: '10k', r2: '4.7k', rl: '', vobj: '',
  ov: '12', oi: '', or: '1k', op: '',
  f: '60', zr: '10', zl: '10m', zc: '', con: 'serie',
  red: 'RC', tipo: 'bajo', fr: '1k', fx: '100n', fobj: '', ff: '',
};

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

function dibujar() {
  pintar(raiz, html`<h1>Herramientas</h1>
    <div class="fila" role="group" aria-label="Calculadora">${Object.entries(TABS).map(([k, t]) => html`<button class="chip" data-click="tab" data-v="${k}" aria-pressed="${String(tab === k)}">${t}</button>`)}</div>
    <div class="dosCol calc"><section class="tarjeta"><h2>${TABS[tab]}</h2>${formularios[tab]()}${tab === 'colores' ? '' : html`<p class="suave">Prefijos: p, n, u, m, k, M. También sirve 4k7.</p>`}</section>
    <section class="tarjeta" id="sal" aria-live="polite">${calc[tab]()}</section></div>`);
}

export default {
  titulo: 'Herramientas',
  montar(el) {
    raiz = el;
    dibujar();
    delegar(el, {
      input: { v: (i) => {
        V[i.name] = i.value;
        // El campo del código de colores inverso está dentro del resultado: se actualiza solo su texto.
        if (i.name === 'ohmios') el.querySelector('#inv').textContent = colInv(K.coloresDeResistencia(leer(V.ohmios), V.n));
        else pintar(el.querySelector('#sal'), calc[tab]());
      } },
      change: { banda: (s) => { V.bandas[s.dataset.i] = Number(s.value); const i = s.dataset.i; dibujar(); el.querySelector(`select[data-i="${i}"]`).focus(); } },
      click: {
        tab: (b) => { tab = b.dataset.v; dibujar(); },
        nb: (b) => { const n = Number(b.dataset.v); if (n === V.n) return; V.n = n; V.bandas = n === 5 ? [4, 7, 0, 1, 1] : [4, 7, 2, 10]; dibujar(); },
        op: (b) => { V[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'red') V.fx = b.dataset.v === 'RC' ? '100n' : '10m'; dibujar(); },
        limpiarOhm: () => { V.ov = V.oi = V.or = V.op = ''; dibujar(); el.querySelector('[name=ov]').focus(); },
      },
    });
  },
};
