// Esquemas interactivos de las calculadoras: muestran los valores escritos y los resultados mientras cambian.
// Cada uno recibe { v: valores numéricos, t: los mismos con su unidad, r: resultados por nombre, m: modo } y devuelve [alto, descripción, dibujo] en un lienzo de 340 de ancho.
// Las piezas con clave (k) se pueden tocar para mover ese valor con la barra.
import { html } from './ui.js';
import { mostrar } from './eng.js';
import * as K from './calc.js';
import { recta } from '../data/calculadoras.js';

// ---------- Trazos ----------
const FIN = '?';
let activo;
const P = (d, c = '') => html`<path class="${c}" d="${d}"/>`;
const X = (x, y, s, a = 'middle', c = '') => html`<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
const nodo = (x, y) => html`<circle class="nodo" cx="${x}" cy="${y}" r="3"/>`;
const gnd = (x, y) => P(`M${x} ${y}v6M${x - 10} ${y + 6}h20M${x - 6} ${y + 11}h12M${x - 2} ${y + 16}h4`);
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const entre = (x, a, b) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));
// Zona que se puede tocar: k es el nombre del campo.
const Z = (k, x, y, w, h, dentro) => { const a = Math.max(1, x), b = Math.min(339, x + w); return html`<g data-click="foco" data-k="${k}" class="toca ${k === activo ? 'sel' : ''}"><rect class="zona" x="${a}" y="${y}" width="${b - a}" height="${h}" rx="6"/>${dentro}</g>`; };
const dato = (k, x, y, s, a = 'middle') => { const w = Math.max(44, String(s).length * 7.4 + 10); return Z(k, a === 'middle' ? x - w / 2 : a === 'end' ? x - w + 4 : x - 4, y - 20, w, 30, X(x, y, s, a, 'val')); };

// Símbolos de 60 de largo, en horizontal.
const SIM = {
  R: 'M0 0h9l3-8 7 16 7-16 7 16 7-16 7 16 3-8h10', C: 'M0 0h26M26-12v24M34-12v24M34 0h26', L: 'M0 0h10a5 6 0 0 1 10 0a5 6 0 0 1 10 0a5 6 0 0 1 10 0a5 6 0 0 1 10 0h10',
  D: 'M0 0h20M20-10v20l20-10zM40-10v20M40 0h20', Z: 'M0 0h20M20-10v20l20-10zM36-14l4 4v20l4 4M40 0h20', V: 'M0 0h16M44 0h16M44 0a14 14 0 1 1-28 0a14 14 0 1 1 28 0M23-4v8M19 0h8M37-4v8', I: 'M0 0h16M44 0h16M44 0a14 14 0 1 1-28 0a14 14 0 1 1 28 0M22 0h16m-6-5 6 5-6 5', B: 'M0 0h10M10-9h40v18H10zM50 0h10',
};
// Componente entre dos puntos, con cables hasta los extremos. txt = [nombre, valor]; pos corre la etiqueta.
function S(tipo, x1, y1, x2, y2, k, txt = [], { pos, clase = '', relleno = 0 } = {}) {
  const l = Math.hypot(x2 - x1, y2 - y1), a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, e = Math.min(1, l / 60), s = (l - 60 * e) / 2, h = Math.abs(y2 - y1) < 1;
  const [px, py, anc] = pos ?? (h ? [(x1 + x2) / 2, y1 - 15, 'middle'] : [Math.max(x1, x2) + 15, (y1 + y2) / 2 - 3, 'start']);
  const letras = h && !pos ? X(px, py, html`<tspan class="nom">${txt[0]}</tspan> <tspan class="val">${txt[1]}</tspan>`, anc) : html`${X(px, py, txt[0], anc, 'nom')}${X(px, py + 16, txt[1], anc, 'val')}`;
  const cuerpo = html`<g transform="translate(${x1} ${y1}) rotate(${a})">${relleno ? html`<path class="luz" style="opacity:${relleno}" d="M${s + 20 * e}-10v20l20-10z"/>` : ''}<path d="M0 0h${s}M${s + 60 * e} 0H${l}"/><path transform="translate(${s} 0) scale(${e})" d="${SIM[tipo]}"/></g>`;
  if (!k) return html`<g class="${clase}">${cuerpo}${txt.length ? letras : ''}</g>`;
  const izq = anc === 'end' ? 70 : 14, der = anc === 'start' ? 76 : 14;
  return h ? Z(k, x1, y1 - 30, x2 - x1, 46, html`${cuerpo}${letras}`) : pos && Math.abs(x2 - x1) > 1 ? Z(k, px - (anc === 'end' ? 62 : anc === 'middle' ? 31 : 4), py - 16, 66, 38, html`${cuerpo}${letras}`) : Z(k, x1 - izq, Math.min(y1, y2) + 2, izq + der, Math.abs(y2 - y1) - 4, html`${cuerpo}${letras}`);
}
const pone = (x) => (x === 0 ? '0' : x || FIN);
const flecha = (x, y, s) => html`${P(`M${x} ${y}h22m-6-5 6 5-6 5`, 'cor')}${X(x + 11, y - 8, s, 'middle', 'res')}`;
// Curva a partir de una función de 0 a 1 que devuelve de −1 a 1.
const onda = (f, x, y, w, h, c = 'cur', n = 240) => html`<polyline class="${c}" points="${rep(n + 1, (i) => `${(x + (w * i) / n).toFixed(1)},${(y - h * f(i / n)).toFixed(1)}`).join(' ')}"/>`;

// ---------- Transistores ----------
// Corte de un MOSFET canal N de enriquecimiento. El canal se dibuja según VOV = VGS − VTH y VDS.
function canal({ vgs, vds, vth, g, d, id = '', kg, kd, kt, pie }) {
  const ov = vgs - vth, hay = ov > 0, sat = hay && vds >= ov, y = 96, x1 = 112, x2 = 228;
  const alto = hay ? entre(7 + (ov / Math.max(vth, 0.5)) * 16, 7, 26) : 0, fin = sat ? x2 - entre(8 + (vds - ov) * 4, 8, 52) : x2, bajo = sat ? 0 : alto * (1 - vds / ov);
  const agota = entre(8 + vds * 1.6, 8, 30), region = !hay ? 'Corte: no hay canal' : sat ? 'Saturación: canal estrangulado cerca de D' : 'Triodo: el canal llega completo de S a D';
  return [262, `Corte de un MOSFET canal N. ${region}.`, html`
    <rect x="20" y="${y}" width="300" height="104" rx="4" class="sus"/>
    <g class="ago"><rect x="40" y="${y}" width="80" height="42" rx="8"/><rect x="${x1 - 6}" y="${y}" width="${x2 - x1 + 12}" height="${hay ? alto + 9 : 9}"/><rect x="${x2 - agota}" y="${y}" width="${72 + agota}" height="${34 + agota}" rx="8"/></g>
    <path class="imp" d="M50 ${y}h${x1 - 50}v26q0 8-8 8H58q-8 0-8-8zM${x2} ${y}h62v26q0 8-8 8h-46q-8 0-8-8z"/>
    ${hay ? html`<path class="canal" d="M${x1} ${y}H${fin}v${bajo}L${x1} ${y + alto}z"/>${rep(sat ? 5 : 7, (i) => { const f = ((i + 0.5) / (sat ? 5 : 7)) * (sat ? 0.8 : 1); return html`<circle class="ele" r="2" cx="${x1 + (fin - x1) * f}" cy="${y + 1.5 + (alto + (bajo - alto) * f) / 2.4}"/>`; })}` : ''}
    <rect x="${x1 - 4}" y="${y - 10}" width="${x2 - x1 + 8}" height="10" class="oxi"/><rect x="${x1 - 4}" y="${y - 26}" width="${x2 - x1 + 8}" height="16" class="pue"/>
    <rect x="64" y="${y - 6}" width="30" height="6" class="pue"/><rect x="246" y="${y - 6}" width="30" height="6" class="pue"/>${P(`M79 ${y - 6}V44M170 ${y - 26}V44M261 ${y - 6}V44`)}
    ${X(79, 18, 'S', 'middle', 'nom')}${X(79, 36, '0 V', 'middle', 'val')}
    ${kg ? Z(kg, 126, 2, 88, 66, html`${X(170, 18, 'G', 'middle', 'nom')}${X(170, 36, g, 'middle', 'val')}`) : html`${X(170, 18, 'G', 'middle', 'nom')}${X(170, 36, g, 'middle', 'val')}`}
    ${kd ? Z(kd, 222, 2, 80, 84, html`${X(261, 18, 'D', 'middle', 'nom')}${X(261, 36, d, 'middle', 'val')}`) : html`${X(261, 18, 'D', 'middle', 'nom')}${X(261, 36, d, 'middle', 'val')}`}
    ${X(79, y + 22, 'n+', 'middle', 'sob')}${X(261, y + 22, 'n+', 'middle', 'sob')}${X(170, y - 14, 'Compuerta', 'middle', 'osc')}${X(34, y + 92, 'Sustrato p', 'start', 'sob')}${X(306, y - 14, 'óxido', 'end', 'nom')}${P(`M272 ${y - 14}L${x2 + 2} ${y - 5}`, 'fin')}
    ${kt ? dato(kt, 170, y + 78, `VTH = ${mostrar(vth, 'V')}`) : ''}
    ${id ? X(170, y + 56, `ID = ${id}`, 'middle', 'res') : ''}
    ${X(170, 222, region, 'middle', 'val')}${X(170, 244, pie ?? (hay ? 'Los puntos son los electrones que forman el canal.' : 'Hace falta que VGS supere VTH.'), 'middle', 'nom')}`];
}

// ---------- Un esquema por calculadora ----------
const red = (tipo, v, u, total) => {
  const l = (v.v ?? []).filter((x) => x > 0), n = Math.min(l.length, 5), w = 300 / Math.max(n, 3), x0 = 170 - (n * w) / 2, ps = l.slice(0, n), mas = l.length > n ? ` (se dibujan ${n} de ${l.length})` : '';
  const nom = (i) => `${tipo}${i + 1}`, ancho = n > 4 ? 56 : 68, q = 170 - ((n - 1) * ancho) / 2 - 14;
  return [270, `${l.length} componentes en serie y en paralelo`, html`${X(170, 18, `En serie${mas}`, 'middle', 'nom')}
    ${ps.map((x, i) => Z(`v:${i}`, x0 + i * w, 28, w, 58, html`${S(tipo, x0 + i * w, 56, x0 + (i + 1) * w, 56)}${X(x0 + (i + 0.5) * w, 40, nom(i), 'middle', 'nom')}${X(x0 + (i + 0.5) * w, 82, mostrar(x, u), 'middle', 'val')}`))}
    ${nodo(x0, 56)}${nodo(x0 + n * w, 56)}${X(170, 108, `Total: ${pone(total.serie)}`, 'middle', 'res')}
    ${X(170, 138, 'En paralelo', 'middle', 'nom')}${P(`M${q - 24} 150H${q + (n - 1) * ancho}M${q - 24} 234H${q + (n - 1) * ancho}`)}${nodo(q - 24, 150)}${nodo(q - 24, 234)}
    ${ps.map((x, i) => Z(`v:${i}`, q + i * ancho - 12, 152, ancho - 2, 80, html`${S(tipo, q + i * ancho, 150, q + i * ancho, 234)}${X(q + i * ancho + 12, 172, nom(i), 'start', 'nom')}${X(q + i * ancho + 12, 218, mostrar(x, u).replace(' ', '\u2009'), 'start', 'val chi')}`))}
    ${X(170, 260, `Total: ${pone(total.paralelo)}`, 'middle', 'res')}`];
};
const total = (r) => ({ serie: r['En serie'], paralelo: r['En paralelo'] });
const caja = (x, y, w, h, s) => html`<rect class="caja" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>${X(x + w / 2, y + h / 2 + 4, s, 'middle', 'val')}`;

const ESQ = {
  // Componentes: se ve la pieza con lo que se escribe
  smd: ({ v, r }) => [130, 'Resistencia SMD con el código escrito', html`<rect x="80" y="26" width="180" height="70" rx="4" class="pue"/><rect x="104" y="20" width="132" height="82" rx="5" class="neg"/>${X(170, 74, v.x.toUpperCase().slice(0, 6), 'middle', 'cod')}${X(170, 122, pone(r.Resistencia), 'middle', 'res')}`],
  condensador: ({ v, r }) => [178, 'Condensador cerámico con el código escrito', html`${P('M150 110l-6 40M190 110l6 40', 'pat')}<circle cx="170" cy="66" r="54" class="cer"/>${X(170, 74, v.x.toUpperCase().slice(0, 7), 'middle', 'cod osc')}${X(170, 170, pone(r.Capacitancia), 'middle', 'res')}`],
  inductor: ({ v, r }) => [130, 'Bobina con las bandas elegidas', html`${P('M20 56h60M260 56h60', 'pat')}<rect x="74" y="26" width="192" height="60" rx="26" class="bob"/>${['a', 'b', 'm', 'z'].map((k, i) => html`<g data-click="foco" data-k="${k}" class="toca"><rect class="zona" x="${[96, 130, 164, 222][i]}" y="20" width="34" height="72" rx="6"/><rect x="${[104, 138, 172, 230][i]}" y="26" width="18" height="60" style="fill:${K.COLORES[+v[k]].css}"/></g>`)}${X(170, 118, pone(r.Inductancia), 'middle', 'res')}`],

  ohm: ({ v }) => {
    const h = Object.fromEntries([['v', 'ov'], ['i', 'oi'], ['r', 'or'], ['p', 'op']].filter(([, k]) => v[k] > 0).map(([a, k]) => [a, v[k]])), o = Object.keys(h).length === 2 ? K.ohm(h) : h;
    const s = (x, u) => (x > 0 ? mostrar(x, u) : FIN);
    return [184, 'Fuente conectada a una resistencia', html`${P('M80 34h150M80 154h150')}${S('V', 80, 34, 80, 154, 'ov', ['Voltaje', s(o.v, 'V')], { pos: [60, 90, 'end'] })}${S('R', 230, 34, 230, 154, 'or', ['Resistencia', s(o.r, 'Ω')])}
      ${Z('oi', 116, 6, 78, 42, flecha(144, 34, s(o.i, 'A')))}${dato('op', 155, 100, `P = ${s(o.p, 'W')}`)}`];
  },
  divisor: ({ v, t }) => {
    const hay = v.vin > 0 && v.r1 > 0 && v.r2 > 0, rl = v.rl > 0 ? v.rl : Infinity, d = hay ? K.divisor({ vin: v.vin, r1: v.r1, r2: v.r2, rl }) : {};
    return [236, 'Divisor de voltaje', html`${P('M70 24h90M70 24v40M70 134v70h90M160 104h150M160 204h120')}${S('V', 70, 64, 70, 134, 'vin', ['Vin', pone(t.vin)], { pos: [50, 96, 'end'] })}
      ${S('R', 160, 24, 160, 104, 'r1', ['R1', pone(t.r1)])}${S('R', 160, 104, 160, 204, 'r2', ['R2', pone(t.r2)])}${v.rl > 0 ? S('R', 252, 104, 252, 204, 'rl', ['Carga', t.rl]) : ''}
      ${nodo(160, 104)}${nodo(310, 104)}${X(310, 92, `Vout = ${mostrar(d.vout, 'V')}`, 'end', 'res')}${gnd(160, 204)}`];
  },
  impedancia: ({ v, t }) => {
    const l = [['R', 'zr', 'R'], ['L', 'zl', 'L'], ['C', 'zc', 'C']].filter(([, k]) => v[k] > 0), par = v.con === 'paralelo', z = v.f > 0 && l.length ? K.impedancia({ f: v.f, r: v.zr > 0 ? v.zr : 0, l: v.zl > 0 ? v.zl : NaN, c: v.zc > 0 ? v.zc : NaN, paralelo: par }) : null;
    const a = z && Number.isFinite(z.z) ? (z.fase * Math.PI) / 180 : null, x = 110 + 90 * Math.cos(a), y = 224 - 72 * Math.sin(a);
    return [312, `Circuito ${par ? 'en paralelo' : 'en serie'} y diagrama fasorial`, html`${S('V', 60, 30, 60, 120, 'f', ['f', pone(t.f)], { pos: [42, 72, 'end'] })}
      ${par ? html`${P(`M60 30H${110 + (l.length - 1) * 76}M60 120H${110 + (l.length - 1) * 76}`)}${l.map(([s, k, n], i) => S(s, 110 + i * 76, 30, 110 + i * 76, 120, k, [n, t[k]]))}`
    : html`${P(`M60 30h20M${80 + l.length * 80} 30h20v90H60`)}${l.map(([s, k, n], i) => S(s, 80 + i * 80, 30, 160 + i * 80, 30, k, [n, t[k]]))}`}
      ${P('M110 224h120M110 146v156', 'fin')}${X(234, 228, 'R', 'start', 'nom')}${X(100, 154, '+jX', 'end', 'nom')}${X(100, 300, '−jX', 'end', 'nom')}
      ${a === null ? '' : html`${P(`M110 224L${x} 224L${x} ${y}`, 'pun')}${P(`M110 224L${x} ${y}`, 'fas')}<circle class="nodo2" cx="${x}" cy="${y}" r="4"/>${X(240, 176, `|Z| = ${mostrar(z.z, 'Ω')}`, 'start', 'res')}${X(240, 196, `${z.fase.toFixed(1)}°`, 'start', 'val')}`}`];
  },
  filtros: ({ v, t }) => {
    const [a, b] = { RCbajo: ['R', 'C'], RCalto: ['C', 'R'], RLbajo: ['L', 'R'], RLalto: ['R', 'L'] }[v.red + v.tipo], k = (s) => (s === 'R' ? 'fr' : 'fx');
    const hay = v.fr > 0 && v.fx > 0, fc = hay ? (v.red === 'RC' ? K.fcRC : K.fcRL)(v.fr, v.fx) : NaN;
    return [190, `Filtro ${v.red} pasa ${v.tipo}s`, html`${X(30, 54, 'Vin', 'start', 'nom')}${P('M60 50h40M190 50h100M60 150h230')}${S(a, 100, 50, 190, 50, k(a), [a, pone(t[k(a)])])}${S(b, 200, 50, 200, 150, k(b), [b, pone(t[k(b)])])}
      ${nodo(60, 50)}${nodo(200, 50)}${nodo(290, 50)}${nodo(60, 150)}${nodo(290, 150)}${X(298, 54, 'Vout', 'start', 'nom')}${gnd(200, 150)}${X(60, 104, `fc = ${mostrar(fc, 'Hz')}`, 'start', 'res')}`];
  },
  rsp: ({ v, r }) => red('R', v, 'Ω', total(r)), csp: ({ v, r }) => red('C', v, 'F', total(r)),
  razon: ({ t, r }) => { const [p = '', e = ''] = Object.entries(r)[0] ?? [], [a, b] = p.split(', ').map((x) => x.split(' = ')[1]); return [130, 'Mejor par de resistencias comerciales', html`${S('R', 30, 60, 160, 60, null, ['R1', pone(a)])}${S('R', 180, 60, 310, 60, 'r', ['R2', pone(b)])}${P('M160 60h20')}${nodo(170, 60)}${dato('q', 170, 100, `R1 / R2 = ${pone(t.q)}`)}${X(170, 122, e ? `Error ${e}` : '', 'middle', 'res')}`]; },
  carga: ({ v, t, r, m }) => {
    const T = v.r * v.c, q = m === 'carga', f = (x) => (q ? 1 - Math.exp(-x) : Math.exp(-x)), hasta = Math.max(5, Math.min(12, (v.t / T) || 0)), px = (x) => 70 + (x / hasta) * 240, py = (y) => 262 - y * 110, i = v.t > 0 ? v.t / T : NaN;
    return [300, `Circuito RC y curva de ${m}`, html`${q ? html`${S('V', 60, 34, 60, 114, 'v', ['V', pone(t.v)], { pos: [42, 70, 'end'] })}${P('M60 34h50')}` : html`${P('M60 34v80M60 34h50')}${dato('v', 66, 80, `Vo = ${pone(t.v)}`, 'start')}`}${S('R', 110, 34, 210, 34, 'r', ['R', pone(t.r)])}${P('M210 34h40M60 114h190')}${S('C', 250, 34, 250, 114, 'c', ['C', pone(t.c)])}
      ${P('M70 146v116h244', 'fin')}${T > 0 ? html`${onda((x) => f(x * hasta), 70, 262, 240, 110)}${P(`M${px(1)} 262V${py(f(1))}H70`, 'pun')}<circle class="nodo2" cx="${px(1)}" cy="${py(f(1))}" r="4"/>${X(px(1), 278, 'τ', 'middle', 'val')}${X(px(1) + 10, py(f(1)) + (q ? 16 : -6), q ? '63%' : '37%', 'start', 'nom')}
      ${i <= hasta ? html`<circle class="nodo3" cx="${px(i)}" cy="${py(f(i))}" r="5"/>${X(Math.min(px(i), 270), py(f(i)) + (q ? 22 : -12), `${t.t}: ${mostrar(v.v * f(i), 'V')}`, 'middle', 'res')}` : ''}${X(310, 278, mostrar(hasta * T, 's'), 'end', 'nom')}` : ''}${X(64, py(1) + 4, pone(t.v), 'end', 'nom')}${X(170, 296, `τ = ${pone(r['Constante de tiempo τ'])}`, 'middle', 'res')}`];
  },
  yd: ({ t, r, m }) => {
    const dy = m === 'dy', D = dy ? [t.a, t.b, t.c] : [r.Rab, r.Rbc, r.Rca], Y = dy ? [r.Ra, r.Rb, r.Rc] : [t.a, t.b, t.c], kd = (k) => (dy ? k : null), ky = (k) => (dy ? null : k), cd = dy ? '' : 'sale', cy = dy ? 'sale' : '';
    return [390, 'Conexión en delta y su equivalente en estrella', html`${X(24, 22, 'Δ', 'start', 'gra')}${S('R', 170, 26, 70, 164, kd('a'), ['Rab', pone(D[0])], { pos: [100, 86, 'end'], clase: cd })}${S('R', 70, 164, 270, 164, kd('b'), ['Rbc', pone(D[1])], { clase: cd })}${S('R', 270, 164, 170, 26, kd('c'), ['Rca', pone(D[2])], { pos: [240, 86, 'start'], clase: cd })}
      ${nodo(170, 26)}${nodo(70, 164)}${nodo(270, 164)}${X(170, 16, 'A')}${X(56, 170, 'B')}${X(284, 170, 'C')}
      ${P('M20 190h300', 'fin')}${X(24, 216, 'Y', 'start', 'gra')}${S('R', 170, 218, 170, 300, ky('a'), ['Ra', pone(Y[0])], { clase: cy })}${S('R', 170, 300, 70, 366, ky('b'), ['Rb', pone(Y[1])], { pos: [108, 308, 'end'], clase: cy })}${S('R', 170, 300, 270, 366, ky('c'), ['Rc', pone(Y[2])], { pos: [232, 308, 'start'], clase: cy })}
      ${nodo(170, 218)}${nodo(170, 300)}${nodo(70, 366)}${nodo(270, 366)}${X(170, 210, 'A')}${X(56, 372, 'B')}${X(284, 372, 'C')}`];
  },
  rms: ({ v, r, m }) => {
    const d = entre(v.d, 1, 100) / 100, s = (x) => Math.sin(x * 4 * Math.PI), F = { sen: s, cua: (x) => ((x * 2) % 1 < 0.5 ? 1 : -1), tri: (x) => 1 - 4 * Math.abs(((x * 2 + 0.75) % 1) - 0.5), oc: (x) => Math.abs(s(x)), mo: (x) => Math.max(0, s(x)), pwm: (x) => ((x * 2) % 1 < d ? 1 : 0) }[v.w];
    const kr = { sen: Math.SQRT1_2, cua: 1, tri: 1 / Math.sqrt(3), oc: Math.SQRT1_2, mo: 0.5, pwm: Math.sqrt(d) }[v.w];
    return [200, 'Forma de onda con sus valores pico y RMS', html`${P('M20 110h300', 'fin')}${onda(F, 20, 110, 300, 64)}${P(`M20 ${110 - 64 * kr}h300`, 'rms')}
      ${m === 'pico' ? html`${Z('x', 14, 4, 140, 34, X(20, 26, `Pico = ${pone(r.Pico)}`, 'start', 'val'))}${X(320, 26, `RMS = ${pone(r.RMS)}`, 'end', 'nar')}` : html`${X(20, 26, `Pico = ${pone(r.Pico)}`, 'start', 'res')}${Z('x', 186, 4, 140, 34, X(320, 26, `RMS = ${pone(r.RMS)}`, 'end', 'nar'))}`}${v.w === 'pwm' ? dato('d', 170, 192, `Ciclo útil ${pone(v.d)}%`) : ''}`];
  },
  potencia: ({ v, t, r }) => {
    const p = entre(v.p, 0.02, 1), L = 170, x = 40 + L * p, y = 214 - L * Math.sin(Math.acos(p)), q = v.q > v.p && v.q <= 1 ? 214 - L * p * Math.tan(Math.acos(v.q)) : null;
    const f = (n, c, a, k) => html`${P(`M214 ${n}h12`, c)}${X(232, n + 4, a, 'start', k)}`;
    return [258, 'Triángulo de potencias a escala', html`${dato('v', 40, 24, pone(t.v), 'start')}${dato('i', 120, 24, pone(t.i), 'start')}${P(`M40 214L${x} ${y}V214z`, 'tri')}${P(`M40 214H${x}`, 'lp')}${P(`M${x} 214V${y}`, 'lq')}${P(`M40 214L${x} ${y}`, 'ls')}
      ${q === null ? '' : P(`M40 214L${x} ${q}`, 'rms')}${f(70, 'ls', `S ${pone(r['Potencia aparente S'])}`, 'val')}${f(94, 'lp', `P ${pone(r['Potencia activa P'])}`, 'val')}${f(118, 'lq', `Q ${pone(r['Potencia reactiva Q'])}`, 'val')}${q === null ? '' : html`${P('M214 142h12', 'rms')}${dato('q', 232, 146, `FP ${v.q}`, 'start')}`}
      ${dato('p', 130, 244, `Factor de potencia ${pone(v.p)} · ${pone(r['Ángulo'])}`)}`];
  },

  // Fuentes, diodos e integrados
  led: ({ v, t, r }) => {
    const n = Math.min(4, Math.max(1, Math.round(v.n) || 1)), w = Math.min(60, 160 / n), luz = entre(v.i / 0.02, 0.12, 1);
    return [196, 'Fuente, resistencia y LED en serie', html`${S('V', 60, 46, 60, 150, 'v', ['Fuente', pone(t.v)], { pos: [42, 92, 'end'] })}${P('M60 46h14')}${S('R', 74, 46, 152, 46, null, ['R', pone(r['Valor comercial E24'])], { clase: 'sale' })}
      ${Z('f', 152, 12, n * w, 58, html`${rep(n, (i) => html`${S('D', 152 + i * w, 46, 152 + (i + 1) * w, 46, null, [], { relleno: luz })}${P(`M${152 + (i + 0.62) * w} 34l7-9m-5 1 5-1v5M${152 + (i + 0.8) * w} 36l7-9m-5 1 5-1v5`, 'ray')}`)}`)}
      ${P(`M${152 + n * w} 46H320V150H60`)}${dato('f', 152 + (n * w) / 2, 86, `${pone(t.f)} cada uno`)}${dato('n', 230, 118, `${pone(v.n)} LED${v.n > 4 ? ' (se dibujan 4)' : ' en serie'}`)}${Z('i', 130, 128, 80, 58, html`${P('M182 150h-22m6-5-6 5 6 5', 'cor')}${X(170, 174, r['Corriente real'] ?? pone(t.i), 'middle', 'res')}`)}`];
  },
  zener: ({ t, r }) => [210, 'Regulador con diodo Zener y carga', html`${S('V', 70, 40, 70, 160)}${X(48, 58, 'mín.', 'end', 'nom')}${dato('a', 52, 78, pone(t.a), 'end')}${X(48, 122, 'máx.', 'end', 'nom')}${dato('b', 52, 142, pone(t.b), 'end')}
      ${P('M70 40h20')}${S('R', 90, 40, 170, 40, null, ['R', pone(r['Valor comercial E24'])], { clase: 'sale' })}${P('M170 40h90M70 160h190')}${S('Z', 180, 160, 180, 40, 'z', ['Zener', pone(t.z)])}${S('B', 260, 40, 260, 160, 'l', ['Carga', pone(t.l)])}${nodo(180, 40)}${gnd(180, 160)}${X(262, 26, `Vout = ${pone(t.z)}`, 'middle', 'res')}`],
  lm317: ({ t, r, m }) => (m === 'v' ? [256, 'LM317 como regulador de voltaje', html`${P('M20 46h70M190 46h130M140 66v64h70')}${caja(90, 24, 100, 42, 'LM317')}${dato('e', 20, 32, pone(t.e), 'start')}${X(94, 80, 'IN', 'start', 'nom')}${X(188, 80, 'OUT', 'end', 'nom')}${X(134, 94, 'ADJ', 'end', 'nom')}
      ${S('R', 210, 46, 210, 130, 'r', ['R1', pone(t.r)])}${S('R', 210, 130, 210, 216, null, ['R2', pone(r['R2 calculada'])], { clase: 'sale' })}${nodo(210, 46)}${nodo(210, 130)}${gnd(210, 216)}${dato('o', 318, 32, `Vout ${pone(t.o)}`, 'end')}${dato('i', 24, 190, `Carga ${pone(t.i)}`, 'start')}`]
    : [232, 'LM317 como fuente de corriente', html`${P('M20 46h70M190 46h10M280 46v64H140V66')}${caja(90, 24, 100, 42, 'LM317')}${X(20, 34, 'Vin', 'start', 'nom')}${X(134, 94, 'ADJ', 'end', 'nom')}${S('R', 200, 46, 280, 46, null, ['R', pone(r.Resistencia)], { clase: 'sale' })}${nodo(280, 110)}${S('B', 280, 110, 280, 196, 'i', ['Carga', pone(t.i)], { pos: [262, 150, 'end'] })}${gnd(280, 196)}`]),
  opamp: ({ t, r, m }) => {
    const inv = m === 'inv', no = m === 'no', dif = m === 'dif', sum = m === 'sum', a = pone(t.a), b = pone(t.b);
    return [220, `Amplificador ${{ inv: 'inversor', no: 'no inversor', dif: 'diferencial', sum: 'sumador' }[m]}`, html`${P('M190 60v80l70-40z', 'amp')}${P('M198 80h9M198 120h9M202.500 115.500v9')}${P('M160 80h30M160 80V30h12M252 30h30v70M260 100h60')}${S('R', 172, 30, 252, 30, 'f', ['Rf', pone(t.f)])}${nodo(160, 80)}${nodo(282, 100)}${X(322, 128, pone(r['Voltaje de salida']), 'end', 'res')}${X(322, 144, 'Vout', 'end', 'nom')}
      ${inv || dif ? html`${P('M60 80h10M150 80h10')}${S('R', 70, 80, 150, 80, 'r', ['R1', pone(t.r)])}${dato('a', 56, 84, a, 'end')}` : ''}
      ${inv ? html`${P('M190 120h-24v14')}${gnd(166, 134)}` : ''}
      ${no ? html`${P('M50 80h20M150 80h10M50 80v10M190 120H70')}${gnd(50, 90)}${S('R', 70, 80, 150, 80, 'r', ['R1', pone(t.r)])}${dato('a', 66, 138, `Vin ${a}`, 'start')}${nodo(70, 120)}` : ''}
      ${dif ? html`${P('M60 120h10M150 120h40')}${S('R', 70, 120, 150, 120, 'r', ['R3', pone(t.r)])}${dato('b', 56, 124, b, 'end')}${S('R', 160, 120, 160, 190, 'f', ['R4', pone(t.f)])}${nodo(160, 120)}${gnd(160, 190)}` : ''}
      ${sum ? html`${P('M60 60h10M140 60h20M60 110h10M140 110h20M160 60v50M190 120h-14v24')}${gnd(176, 144)}${S('R', 70, 60, 140, 60, 'r', ['R1', pone(t.r)])}${S('R', 70, 110, 140, 110, 'q', ['R2', pone(t.q)])}${dato('a', 56, 64, a, 'end')}${dato('b', 56, 114, b, 'end')}` : ''}
      ${dato('c', 268, 198, `Alimentación ±${pone(t.c)}`)}`];
  },
  ne555: ({ v, t, r, m }) => {
    const as = m === 'a', h = as ? (v.a + v.b) / (v.a + 2 * v.b) : 0.6, x0 = 150, w = 170, p = w / 2;
    const d = as ? `M${x0} 130V70h${p * h}v60h${p * (1 - h)}V70h${p * h}v60h${p * (1 - h)}` : `M${x0} 130h30V70h${w * 0.6}v60h${w - 30 - w * 0.6}`;
    return [246, as ? 'Red de tiempo y salida del NE555 astable' : 'Red de tiempo y pulso del NE555 monoestable', html`${X(50, 16, 'VCC', 'middle', 'nom')}${P('M42 22h16')}${as ? html`${S('R', 50, 22, 50, 88, 'a', ['R1', pone(t.a)])}${S('R', 50, 88, 50, 154, 'b', ['R2', pone(t.b)])}${nodo(50, 88)}${X(38, 92, '7', 'end', 'nom')}` : S('R', 50, 22, 50, 154, 'a', ['R', pone(t.a)])}
      ${S('C', 50, 154, 50, 220, 'c', ['C', pone(t.c)])}${nodo(50, 154)}${X(38, 158, as ? '2, 6' : '6, 7', 'end', 'nom')}${gnd(50, 220)}${X(x0, 52, 'Salida, pin 3', 'start', 'nom')}
      ${Number.isFinite(h) ? P(d, 'cur') : ''}${as ? html`${X(x0, 156, `Alto ${pone(r['Tiempo en alto'])}`, 'start', 'val')}${X(x0, 176, `Bajo ${pone(r['Tiempo en bajo'])}`, 'start', 'val')}${X(x0, 204, pone(r.Frecuencia), 'start', 'res')}` : X(x0 + 82, 156, pone(r['Duración del pulso']), 'middle', 'res')}`];
  },
  disipacion: ({ v, t, r }) => {
    const T = [v.j, v.j - v.p * v.c, v.j - v.p * (v.c + v.s), v.a], n = ['Unión', 'Cápsula', 'Disipador', 'Ambiente'], xs = [36, 124, 212, 304], g = (x) => (Number.isFinite(x) ? `${Math.round(x)} °C` : FIN);
    return [176, 'Camino del calor desde la unión hasta el ambiente', html`${dato('p', 36, 26, pone(t.p))}${P('M36 34v22m-5-6 5 6 5-6', 'cor')}
      ${S('R', 36, 76, 124, 76, 'c', ['', pone(v.c)])}${S('R', 124, 76, 212, 76, 's', ['', pone(v.s)])}${S('R', 212, 76, 304, 76, null, ['', pone(r['Rth máxima del disipador'])?.replace('°C/W', '').replace('No es posible', '✕')], { clase: 'sale' })}
      ${xs.map((x, i) => { const c = html`<circle cx="${x}" cy="76" r="8" style="fill:color-mix(in srgb, var(--d-rojo) ${entre(((T[i] - 20) / 110) * 100, 0, 100)}%, var(--d-azul))"/>${X(x, 112, g(T[i]), 'middle', 'val')}${X(x, 130, n[i], 'middle', 'nom')}`; return i === 0 ? Z('j', x - 30, 92, 60, 44, c) : i === 3 ? Z('a', x - 32, 92, 64, 44, c) : c; })}${X(170, 162, 'Resistencias térmicas en °C/W', 'middle', 'nom')}`];
  },

  bjt: ({ v, t, r, m }) => {
    if (m === 'pines') return [220, 'Un BJT NPN visto como dos diodos', html`${P('M40 110h120')}${nodo(160, 110)}${X(28, 115, 'B', 'middle', 'val')}${S('D', 160, 110, 160, 24, null, ['Base-colector', r['Base-colector']])}${S('D', 160, 110, 160, 196, null, ['Base-emisor', r['Base-emisor']])}${X(146, 30, 'C', 'end', 'val')}${X(146, 200, 'E', 'end', 'val')}${X(60, 160, 'En un PNP van', 'middle', 'nom')}${X(60, 176, 'al revés', 'middle', 'nom')}`];
    if (m === 'beta') return [256, 'Circuito para medir β', html`${P('M50 116V100M50 176v44h240M290 24h-90M290 176v44M200 176v44')}${S('V', 50, 116, 50, 176, 'bb', ['VBB', pone(t.bb)])}${S('R', 50, 100, 134, 100, 'rb', ['RB', pone(t.rb)])}${P('M134 100h28M162 80v40M162 90l38-20M162 110l38 20v50M190 130l10 0-6-8')}
      ${S('R', 200, 24, 200, 70, 'rc', ['RC', pone(t.rc)], { pos: [186, 40, 'end'] })}${S('V', 290, 24, 290, 176, 'cc', ['VCC', pone(t.cc)], { pos: [270, 60, 'end'] })}${dato('ce', 212, 104, `VCE ${pone(t.ce)}`, 'start')}${dato('be', 150, 146, `VBE ${pone(t.be)}`)}${X(212, 156, `IC ${pone(r.IC)}`, 'start', 'res')}${X(125, 200, `IB ${pone(r.IB)}`, 'middle', 'res')}${gnd(200, 220)}`];
    if (m === 'hib') return [196, 'Modelo híbrido π', html`${P('M30 36h40M70 150h186M160 36h160')}${X(20, 40, 'B', 'middle', 'val')}${X(330, 40, 'C', 'middle', 'val')}${S('R', 70, 36, 70, 150, 'bt', ['rπ', pone(r['rπ'])], { clase: 'sale' })}${S('I', 160, 36, 160, 150, 'ic', ['gm·vπ', pone(r.gm)])}${S('R', 256, 36, 256, 150, v.va > 0 ? 'va' : null, ['ro', pone(r.ro)])}${gnd(160, 150)}${X(176, 172, 'E', 'start', 'val')}`];
    return null;
  },
  mosfet: ({ v, t, r, m }) => {
    if (m === 'pines') return canal({ vgs: 0, vds: 0, vth: 2, g: 'Sin conectar', d: '', pie: 'Entre D y S solo conduce el diodo interno.' });
    if (m === 'punto') return canal({ vgs: v.vg, vds: v.vs, vth: v.vt, g: pone(t.vg), d: pone(t.vs), id: r.ID, kg: 'vg', kd: 'vs', kt: 'vt' });
    if (m === 'rds') return canal({ vgs: 5, vds: 0.1, vth: 2, g: 'Encendido', d: pone(t.vd), id: pone(t.id), kd: 'vd', pie: `RDS(on) es la resistencia de este canal: ${pone(r['RDS(on)'])}` });
    const ps = (m === 'vth' ? v.pv : v.pl)?.filter(([a, b]) => a > 0 && b > 0) ?? [], u = ps.at(-1);
    if (!u) return canal({ vgs: 0, vds: 0, vth: 2, g: FIN, d: FIN });
    if (m === 'lambda') return canal({ vgs: 3, vds: Math.max(u[0], 1), vth: 2, g: 'VGS fijo', d: mostrar(u[0], 'V'), id: mostrar(u[1], 'A'), pie: 'Al subir VDS el canal se acorta: ese efecto es λ.' });
    const q = ps.length > 1 ? recta(ps.map(([a, b]) => [a, Math.sqrt(b)])) : null, vth = q?.m > 0 ? -q.b / q.m : 2;
    return canal({ vgs: u[0], vds: 10, vth, g: mostrar(u[0], 'V'), d: 'VDS alto', id: mostrar(u[1], 'A'), pie: `El canal aparece desde VTH = ${pone(r['Voltaje de umbral VTH'])}` });
  },

  // Instalaciones y diseño
  caida: ({ v, t, r, m }) => {
    const c = r['Caída de voltaje']?.match(/\(([\d.]+)%/), p = c ? +c[1] : NaN;
    return [190, 'Tablero, cable y carga', html`${caja(14, 44, 70, 74, '')}${X(49, 40, 'Tablero', 'middle', 'nom')}${dato('v', 49, 86, pone(t.v))}${caja(256, 44, 72, 74, '')}${X(292, 40, 'Carga', 'middle', 'nom')}${X(292, 86, pone(r['Voltaje en la carga']), 'middle', 'res')}
      <g data-click="foco" data-k="a" class="toca"><rect class="zona" x="88" y="50" width="164" height="72" rx="6"/>${P(m === 'tri' ? 'M84 62h172M84 80h172M84 98h172' : 'M84 66h172M84 96h172', p > 5 ? 'cab mal' : p > 3 ? 'cab ojo' : 'cab')}${X(170, 117, `${v.a} AWG`, 'middle', 'val')}</g>${P('M92 136h156M92 130v12M248 130v12', 'fin')}${dato('l', 170, 156, pone(t.l))}${dato('i', 170, 40, pone(t.i))}${X(170, 184, `Se pierden ${pone(r['Caída de voltaje'])}`, 'middle', p > 5 ? 'mal' : p > 3 ? 'nar' : 'res')}`];
  },
  pcb: ({ t, v, r }) => {
    const w = (s) => parseFloat(r[s]) || 0, m = Math.max(w('Pista externa'), w('Pista interna'), 0.1), e = Math.min(60, 220 / m), a = Math.max(3, w('Pista externa') * e), b = Math.max(3, w('Pista interna') * e), g = entre(5 * v.o, 3, 16);
    return [200, 'Corte de la tarjeta con las dos pistas a escala entre sí', html`<rect x="30" y="80" width="280" height="80" rx="3" class="pcb"/><rect class="cob" x="${170 - a / 2}" y="${80 - g}" width="${a}" height="${g}"/><rect class="cob" x="${170 - b / 2}" y="${124 - g / 2}" width="${b}" height="${g}"/>${X(170, 52, `Externa ${pone(r['Pista externa'])}`, 'middle', 'res')}${X(170, 152, `Interna ${pone(r['Pista interna'])}`, 'middle', 'sob')}${dato('i', 30, 24, pone(t.i), 'start')}${dato('o', 170, 24, `Cobre ${pone(t.o)}`)}${dato('t', 310, 24, `+${pone(t.t)}`, 'end')}${X(170, 184, 'El ancho cambia con la corriente y el calor.', 'middle', 'nom')}`];
  },
  bobina: ({ v, t, r, m }) => {
    const n = parseFloat(r.Vueltas) || 0, k = entre(Math.round(n), 1, 40);
    if (m === 'al') return [220, 'Bobina en un núcleo toroidal', html`<circle cx="170" cy="96" r="60" class="nuc"/>${rep(k, (i) => { const a = (i / 40) * 5.6 + 1.9, x = Math.cos(a), y = Math.sin(a); return P(`M${170 + 38 * x} ${96 + 38 * y}L${170 + 82 * x} ${96 + 82 * y}`, 'alm'); })}${X(170, 100, `${pone(r.Vueltas)} v`, 'middle', 'res')}${dato('l', 20, 210, `L = ${pone(t.l)}`, 'start')}${dato('a', 320, 210, `AL = ${pone(v.a)}`, 'end')}`];
    const e = Math.min(220 / (v.h || 1), 90 / (v.d || 1)), w = (v.h || 1) * e, h = (v.d || 1) * e, x = 170 - w / 2;
    return [210, 'Bobina de núcleo de aire, a escala', html`${rep(k, (i) => { const p = x + (w * (i + 0.5)) / k; return P(`M${p} ${80 - h / 2}q${Math.min(6, w / k)} ${h / 2} 0 ${h}`, 'alm'); })}${P(`M${x} ${92 + h / 2}h${w}M${x + w + 14} ${80 - h / 2}v${h}`, 'fin')}${dato('h', 170, 112 + h / 2, pone(t.h))}${dato('d', Math.min(x + w + 20, 288), 84, pone(t.d), 'start')}${X(170, 22, `${pone(r.Vueltas)} vueltas${n > 40 ? ' (se dibujan 40)' : ''}`, 'middle', 'res')}${dato('l', 170, 200, `L = ${pone(t.l)}`)}`];
  },
  bateria: ({ v, t, r }) => {
    const u = entre(v.u, 0, 100) / 100, d = entre(v.d, 0, 100) / 100, M = Math.max(v.i, v.s, 1e-9), y = (x) => 118 - 56 * entre(x / M, 0, 1);
    return [190, 'Batería y consumo en el tiempo', html`<rect class="caja" x="20" y="46" width="100" height="72" rx="6"/><rect class="caja" x="120" y="68" width="8" height="28" rx="2"/><rect class="car" x="24" y="${50 + 64 * (1 - u)}" width="92" height="${64 * u}" rx="3"/>${dato('c', 70, 34, pone(t.c))}${dato('u', 70, 138, `${pone(v.u)}% útil`)}
      ${P('M156 46v72h170', 'fin')}${P(`M156 ${y(v.s)}${d === 1 ? `V${y(v.i)}` : rep(2, (i) => `H${156 + 82 * i}V${y(v.i)}h${82 * d}V${y(v.s)}`).join('')}H320`, 'cur')}${dato('i', 160, 34, `Activo ${pone(t.i)}`, 'start')}${dato('d', 160, 140, `${pone(v.d)}% del tiempo`, 'start')}${dato('s', 160, 164, `Reposo ${pone(t.s)}`, 'start')}${X(70, 162, 'Dura', 'middle', 'nom')}${X(70, 180, pone(r['Duración']), 'middle', 'res')}`];
  },

  // Medición y conversión
  rtd: ({ v, t, r, m }) => {
    const T = m === 't' ? v.t : parseFloat(r.Temperatura), x = 40 + ((entre(T, -200, 850) + 200) / 1050) * 260;
    return [150, 'Sensor en la escala de temperatura', html`<rect x="30" y="58" width="280" height="16" rx="8" class="caja"/><rect x="34" y="61" width="${x - 34}" height="10" rx="5" class="cal"/><circle class="nodo2" cx="${x}" cy="66" r="7"/>${[-200, 0, 200, 400, 600, 850].map((g) => X(40 + ((g + 200) / 1050) * 260, 94, g, 'middle', 'nom'))}
      ${m === 't' ? html`${dato('t', entre(x, 50, 290), 42, pone(t.t))}${X(170, 134, `Sensor: ${pone(r.Resistencia)}`, 'middle', 'res')}` : html`${X(entre(x, 50, 290), 42, pone(r.Temperatura), 'middle', 'res')}${dato('r', 170, 134, `Sensor: ${pone(t.r)}`)}`}`];
  },
  db: ({ t, r, m }) => {
    if (m === 'w' || m === 'b') return [170, 'Señal entregada a una carga', html`${P('M80 40h160M80 130h160')}${S('V', 80, 40, 80, 130)}${S('R', 240, 40, 240, 130, 'z', ['Z', pone(t.z)])}${m === 'w' ? dato('a', 160, 72, pone(t.a)) : dato('x', 160, 72, pone(t.x))}${X(160, 96, pone(m === 'w' ? r.Nivel : r.Potencia), 'middle', 'res')}${X(160, 118, pone(r['Voltaje RMS']), 'middle', 'val')}`];
    const vp = m === 'v' || m === 'p';
    return [140, 'Entrada, ganancia y salida', html`${P('M30 66h90M210 66h100')}${P('M120 20v92l90-46z', 'amp')}${vp ? html`${dato('b', 74, 52, pone(t.b))}${dato('a', 264, 52, pone(t.a))}${X(125, 70, pone(r.Ganancia), 'start', 'res')}` : html`${X(74, 52, '1', 'middle', 'val')}${dato('x', 150, 70, pone(t.x))}${X(262, 40, `V × ${pone(r['Razón de voltaje'])}`, 'middle', 'res')}${X(262, 56, `P × ${pone(r['Razón de potencia'])}`, 'middle', 'res')}`}${X(74, 86, 'Entrada', 'middle', 'nom')}${X(264, 86, 'Salida', 'middle', 'nom')}`];
  },
  rango: ({ v, r }) => {
    const p = (v.x - v.a) / (v.b - v.a), x = 40 + 260 * entre(p, 0, 1);
    return [170, 'Rango de entrada y rango de salida', html`<rect x="40" y="48" width="260" height="10" rx="5" class="caja"/><rect x="40" y="108" width="260" height="10" rx="5" class="caja"/><rect x="40" y="48" width="${x - 40}" height="10" rx="5" class="car"/><rect x="40" y="108" width="${x - 40}" height="10" rx="5" class="car"/>${P(`M${x} 53V113`, 'pun')}<circle class="nodo2" cx="${x}" cy="53" r="6"/><circle class="nodo2" cx="${x}" cy="113" r="6"/>
      ${dato('x', entre(x, 40, 300), 34, pone(v.x))}${dato('a', 40, 80, pone(v.a))}${dato('b', 300, 80, pone(v.b))}${dato('c', 40, 144, pone(v.c))}${dato('d', 300, 144, pone(v.d))}${X(entre(x, 90, 250), 164, pone(r.Salida), 'middle', 'res')}`];
  },
  frecuencia: ({ r, m }) => [180, 'Un periodo de la señal', html`${P('M20 86h300', 'fin')}${onda((x) => Math.sin(x * 4 * Math.PI), 20, 86, 300, 46)}${P('M20 146h150M20 140v12M170 140v12', 'fin')}${Z({ f: 'x', t: 'y', l: 'z' }[m], 180, 128, 156, 50, html`${X(190, 146, pone(r.Frecuencia), 'start', m === 'f' ? 'val' : 'res')}${X(190, 166, `λ ${pone(r['Longitud de onda en el vacío'])}`, 'start', m === 'l' ? 'val' : 'res')}`)}${X(95, 170, `T = ${pone(r.Periodo)}`, 'middle', m === 't' ? 'val' : 'res')}`],
  adc: ({ v, t, r, m }) => {
    const N = 2 ** v.b, c = m === 'v' ? Number(r['Código']) : v.n, hay = Number.isInteger(v.b) && v.b >= 1 && v.b <= 16 && c >= 0 && c < N, w = Math.min(22, 210 / (v.b || 1)), y = 30 + 110 * (1 - entre(c / N, 0, 1));
    return [170, 'Nivel de entrada y bits del código', html`<rect x="24" y="30" width="26" height="110" rx="4" class="caja"/>${Number.isFinite(c) ? html`<rect x="24" y="${y}" width="26" height="${140 - y}" rx="4" class="car"/>` : ''}${dato('r', 24, 22, pone(t.r), 'start')}${X(37, 160, '0 V', 'middle', 'nom')}
      ${m === 'v' ? dato('v', 58, 92, pone(t.v), 'start') : X(58, 92, pone(r.Voltaje), 'start', 'res')}${dato('b', 330, 44, `${pone(v.b)} bits`, 'end')}
      ${hay ? c.toString(2).padStart(v.b, '0').split('').map((b, i) => html`<rect class="${b === '1' ? 'uno' : 'caja'}" x="${330 - (v.b - i) * w + 1}" y="66" width="${w - 2}" height="26" rx="2"/>${w > 12 ? X(330 - (v.b - i - 0.5) * w, 84, b, 'middle', b === '1' ? 'osc' : 'nom') : ''}`) : ''}
      ${m === 'n' ? dato('n', 330, 124, `Código ${pone(v.n)}`, 'end') : X(330, 124, `Código ${pone(r['Código'])}`, 'end', 'res')}${X(330, 146, pone(r.Hexadecimal), 'end', 'nom')}`];
  },
};

// Límites de la barra para los valores que no admiten cualquier número: [mínimo, máximo, paso]. Pueden depender de los otros valores.
const LIMITES = {
  potencia: { p: [0.05, 1, 0.01], q: [0.05, 1, 0.01] }, rms: { d: [1, 100, 1] }, bateria: { d: [1, 100, 1], u: [1, 100, 1], s: [0, 100, 1] }, led: { n: [1, 10, 1] }, rtd: { t: [-200, 850, 5] },
  adc: { b: [1, 16, 1], v: (v) => [0, v.r, v.r / 200], n: (v) => [0, 2 ** v.b - 1, 1] }, rango: { x: (v) => [Math.min(v.a, v.b), Math.max(v.a, v.b), Math.abs(v.b - v.a) / 100] },
  disipacion: { a: [-20, 80, 1], j: [50, 200, 5], s: [0, 5, 0.1] }, db: { x: [-60, 60, 1] }, mosfet: { vg: [0.1, 10, 0.1], vs: [0.1, 20, 0.1], vt: [0.5, 5, 0.1] }, bjt: { be: [0.5, 0.9, 0.01] },
};
// Sin límites propios: escala logarítmica de una década a cada lado, o lineal si el valor admite 0 y negativos.
export function limites(id, k, v, x, signo) {
  const l = LIMITES[id]?.[k], [a, b, p] = (typeof l === 'function' ? l(v) : l) ?? [];
  if (Number.isFinite(p) && b > a) return { min: Math.min(a, x), max: Math.max(b, x), paso: p, log: false };
  if (signo || !(x > 0)) { const m = Number(((Math.abs(x) || 5) * 2).toPrecision(2)); return { min: -m, max: m, paso: m / 100, log: false }; }
  const c = Math.log10(x); return { min: c - 1, max: c + 1, paso: 0.01, log: true };
}
// Con datos incompletos devuelve vacío, para que la pantalla conserve el último esquema válido.
export function esquema(id, datos, foco) {
  activo = foco;
  const e = ESQ[id]?.(datos);
  if (!e) return '';
  const s = html`<svg class="esq" viewBox="0 0 340 ${e[0]}" role="img" aria-label="${e[1]}">${e[2]}</svg>`;
  return /NaN|undefined|Infinity/.test(s) ? '' : s;
}
