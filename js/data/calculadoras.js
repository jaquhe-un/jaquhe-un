// Calculadoras declarativas: cada una describe sus campos y una función pura que devuelve filas de resultado.
// Campo: [clave, texto, unidad, valor inicial, opciones]. opciones: o = opcional, s = acepta 0 y negativos, t = texto, l = lista, p = tabla de puntos.
// Si la unidad es una lista [[valor, texto]], el campo es un desplegable.
import { mostrar, leer } from '../lib/eng.js';
import { COLORES, resistenciaDeColores } from '../lib/calc.js';

// ---------- Series, regresión y ayudas (se prueban en tests/logica.test.mjs) ----------
export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
export const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
export const E96 = Array.from({ length: 96 }, (_, i) => Math.round(100 * 10 ** (i / 96)) / 10);
export function comercial(x, modo = 'cerca', serie = E24) {
  const d = 10 ** Math.floor(Math.log10(x));
  const v = [...serie, 100, serie.at(-1) / 10].map((s) => Number(((s * d) / 10).toPrecision(4)));
  if (modo === 'arriba') return Math.min(...v.filter((y) => y >= x * 0.999999));
  if (modo === 'abajo') return Math.max(...v.filter((y) => y <= x * 1.000001));
  return v.reduce((a, y) => (Math.abs(y - x) < Math.abs(a - x) ? y : a));
}
export function recta(ps) {
  const n = ps.length, mx = ps.reduce((a, p) => a + p[0], 0) / n, my = ps.reduce((a, p) => a + p[1], 0) / n;
  const sxx = ps.reduce((a, p) => a + (p[0] - mx) ** 2, 0), sxy = ps.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), syy = ps.reduce((a, p) => a + (p[1] - my) ** 2, 0);
  const m = sxy / sxx;
  return { m, b: my - m * mx, r2: syy ? sxy ** 2 / (sxx * syy) : 1 };
}
export const leerPuntos = (t) => t.split('\n').filter((l) => l.trim()).map((l) => l.trim().split(/\s*[;|]\s*|,?\s+/).map(leer));
export const termico = (c) => 8.617333e-5 * (c + 273.15);

const err = (e) => ({ error: e });
const num = (x, d = 3) => (Number.isFinite(x) ? String(Number(x.toPrecision(d))) : '—');
const DOSPI = 2 * Math.PI;
const COL = (f, t) => COLORES.map((c, i) => [String(i), c.nombre, f(c), t(c)]).filter((x) => x[2]).map(([i, n, , t2]) => [i, `${n} (${t2})`]);
export const AWG = ['4/0', '3/0', '2/0', '1/0', ...Array.from({ length: 40 }, (_, i) => String(i + 1))].map((t) => { const n = t.includes('/') ? 1 - Number(t[0]) : Number(t); const d = 0.127 * 92 ** ((36 - n) / 39); return { t, d, a: (Math.PI * d * d) / 4 }; });

// ---------- Fórmulas con más de un paso ----------
export function smd(c) {
  c = c.trim().toUpperCase();
  let m;
  if (/^0+$/.test(c)) return { ohm: 0, tipo: 'Puente de 0 Ω' };
  if ((m = c.match(/^(\d*)R(\d*)$/)) && m[1] + m[2]) return { ohm: Number(`${m[1] || 0}.${m[2] || 0}`), tipo: 'La R marca el punto decimal' };
  if ((m = c.match(/^(\d{2})([ZYRXSABHCDEF])$/)) && +m[1] >= 1 && +m[1] <= 96) {
    const k = { Z: -3, Y: -2, R: -2, X: -1, S: -1, A: 0, B: 1, H: 1, C: 2, D: 3, E: 4, F: 5 }[m[2]];
    return { ohm: Number((E96[m[1] - 1] * 10 * 10 ** k).toPrecision(4)), tipo: 'EIA-96, tolerancia de 1%' };
  }
  if ((m = c.match(/^(\d{2,3})(\d)$/))) return { ohm: m[1] * 10 ** m[2], tipo: c.length === 3 ? 'Tres dígitos, tolerancia usual de 5%' : 'Cuatro dígitos, tolerancia usual de 1%' };
  return null;
}
export function condensador(c) {
  const m = c.trim().toUpperCase().match(/^(?:(\d)([ACDEGHJKV]))?(\d*R\d+|\d{2,3})([A-Z])?$/) ?? c.trim().toUpperCase().match(/^()()(\d{1,3})([A-Z])?$/);
  if (!m) return null;
  const pf = m[3].includes('R') ? Number(m[3].replace('R', '.')) : m[3].length < 3 ? Number(m[3]) : Number(m[3].slice(0, 2)) * 10 ** ({ 8: -2, 9: -1 }[m[3][2]] ?? Number(m[3][2]));
  const tol = { B: '±0.1 pF', C: '±0.25 pF', D: '±0.5 pF', F: '±1%', G: '±2%', J: '±5%', K: '±10%', M: '±20%', Z: '+80% / −20%' }[m[4]];
  if (m[4] && !tol) return null;
  const base = { A: 1, C: 1.6, D: 2, E: 2.5, V: 3.5, G: 4, H: 5, J: 6.3, K: 8 }[m[2]];
  return { f: pf * 1e-12, tol: tol ?? 'Sin letra: no indicada', v: base ? base * 10 ** m[1] : null };
}
export const rtd = (t, r0) => r0 * (1 + 3.9083e-3 * t - 5.775e-7 * t * t - (t < 0 ? 4.183e-12 * (t - 100) * t ** 3 : 0));
export function rtdInversa(r, r0) {
  let t = (r / r0 - 1) / 3.9083e-3;
  for (let i = 0; i < 20; i++) t -= (rtd(t, r0) - r) / ((rtd(t + 0.01, r0) - rtd(t - 0.01, r0)) / 0.02);
  return t;
}
// Un transistor canal P o PNP se escribe con magnitudes positivas.
export function mosfet({ vgs, vds, vth, k, la = 0 }) {
  const ov = vgs - vth;
  if (ov <= 0) return { region: 'Corte', id: 0, gm: 0, ro: Infinity, ov };
  if (vds < ov) return { region: 'Triodo (óhmica)', id: k * (ov * vds - vds ** 2 / 2), gm: k * vds, ro: 1 / (k * (ov - vds)), ov };
  const sat = (k / 2) * ov ** 2;
  return { region: 'Saturación (activa)', id: sat * (1 + la * vds), gm: k * ov * (1 + la * vds), ro: la > 0 ? 1 / (la * sat) : Infinity, ov };
}

const asociar = (unidad, sumaEnSerie, ejemplo) => ({
  c: [['v', 'Valores separados por espacio', unidad, ejemplo, 'l']],
  f: ({ v }) => {
    const s = v.reduce((a, x) => a + x, 0), p = 1 / v.reduce((a, x) => a + 1 / x, 0);
    return { r: [['En serie', mostrar(sumaEnSerie ? s : p, unidad), 1], ['En paralelo', mostrar(sumaEnSerie ? p : s, unidad), 1]], n: `${v.length} componentes.` };
  },
});
const puntos = (ps, x, y) => (ps.length < 2 ? `Escribe al menos dos mediciones de ${x} y ${y}, una por línea.` : ps.some((p) => p.length !== 2 || p.some((v) => !(v > 0))) ? `Cada línea debe tener dos valores mayores que 0: ${x} y ${y}.` : new Set(ps.map((p) => p[0])).size < 2 ? `Usa al menos dos valores distintos de ${x}.` : '');
const ajuste = (r2) => `Ajuste R² = ${r2.toFixed(4)}.${r2 < 0.99 ? ' Es bajo: revisa si algún punto está fuera de la región indicada o si el transistor se calentó.' : ''}`;

const PASOS_BJT = {
  pines: ['Pon el multímetro en prueba de diodo y no conectes el transistor a nada más.', 'Busca la pata que conduce con las otras dos: esa es la base. Si conduce con la punta roja en la base, es NPN; si conduce con la negra en la base, es PNP.', 'Compara las dos lecturas. La unión base-emisor suele marcar unos milivoltios más que la base-colector.', 'Entre colector y emisor debe marcar abierto en ambos sentidos. Si marca un valor bajo, está en corto.', 'Confirma con la hoja de datos: el orden de patas cambia entre fabricantes.'],
  beta: ['Arma el circuito con RB entre 47 kΩ y 470 kΩ y RC entre 470 Ω y 1 kΩ.', 'Limita la corriente de la fuente a unos 50 mA antes de encender.', 'Mide VBE y VCE con el multímetro. Las corrientes se calculan con la caída en RB y RC, que es más preciso que abrir el circuito.', 'Verifica que VCE sea mayor que 1 V. Con menos, el transistor está cerca de saturación y β sale más bajo.', 'Repite con otros valores de VBB: β cambia con la corriente y la temperatura.'],
  is: ['Usa el mismo circuito y deja VCE fijo, por ejemplo en 5 V.', 'Sube VBB poco a poco y anota VBE e IC. Mide VBE directamente en las patas y con resolución de 1 mV.', 'Trabaja entre 10 µA y unos 5 mA, para que ni la resistencia interna ni el calor deformen la recta.', 'Anota la temperatura ambiente: el resultado depende de ella.'],
  early: ['Fija IB: ajusta VBB una vez y no lo vuelvas a mover.', 'Varía VCC para llevar VCE de 2 V a 12 V y anota IC en cada punto.', 'Mide rápido y deja enfriar entre puntos. Si IC sube sola, es calentamiento y no efecto Early.', 'Usa solo puntos con VCE mayor que 1 V.'],
  hib: ['Usa el β, el VA y el punto de operación que ya mediste.', 'Para comprobar gm, aplica una senoidal de 5 mV pico a 1 kHz por un condensador de acople.', 'Mide con el osciloscopio la señal en el colector. La ganancia sin carga en el emisor debe acercarse a −gm·(RC ∥ ro).'],
};
const PASOS_MOS = {
  pines: ['Descarga la estática de tus manos y une un momento las tres patas del MOSFET.', 'En prueba de diodo, busca el par que conduce en un solo sentido: es el diodo interno. En canal N conduce con la punta roja en la fuente y la negra en el drenador; en canal P, al revés.', 'La pata que no conduce con ninguna es la compuerta.', 'En canal N, deja la negra en la fuente y toca la compuerta con la roja. Si tu multímetro da suficiente voltaje, el canal queda encendido entre drenador y fuente.', 'Une compuerta y fuente: debe volver a apagarse. Si siempre conduce, está dañado.'],
  vth: ['Arma el circuito con RG de 10 kΩ y una RD pequeña, por ejemplo 100 Ω.', 'Limita la corriente de la fuente antes de encender. Mantén VDS mayor que VGS para asegurar saturación.', 'Sube VGG desde 0 V. Anota VGS e ID a partir del punto en que ID sea claramente medible. ID es la caída en RD dividida por RD.', 'Toma entre 4 y 8 puntos y mide rápido, porque el calor baja VTH.', 'La recta de √ID contra VGS corta el eje en VTH.'],
  lambda: ['Fija VGS en un valor por encima de VTH y no lo muevas.', 'Varía VDD y anota VDS e ID, siempre con VDS mayor que VGS − VTH.', 'Deja enfriar entre puntos, sobre todo en MOSFET de potencia.'],
  rds: ['Aplica el VGS con el que vas a usar el MOSFET, por ejemplo 10 V o 5 V si es de nivel lógico.', 'Haz pasar una corriente conocida con la fuente en modo de corriente constante.', 'Mide VDS justo en las patas, no en los cables: son milivoltios.'],
  punto: ['Usa el VTH, el k y el λ que ya obtuviste.', 'Compara la ID calculada con la medida. Diferencias de 10% a 20% son normales con este modelo.'],
};

export const CALCULADORAS = [
  // ---------- Componentes ----------
  { id: 'smd', s: 'Código de componentes', t: 'Código de resistencia SMD', c: [['x', 'Código impreso', '', '103', 't']],
    f: ({ x }) => { const r = smd(x); return r ? { r: [['Resistencia', r.ohm ? mostrar(r.ohm, 'Ω') : '0 Ω', 1], ['Tipo de código', r.tipo]] } : err('No reconozco ese código. Ejemplos: 103, 4702, 4R7, 01C.'); } },
  { id: 'inductor', s: 'Código de componentes', t: 'Código de colores de bobinas',
    c: [['a', 'Dígito 1', COL((c) => c.digito != null, (c) => c.digito), '1'], ['b', 'Dígito 2', COL((c) => c.digito != null, (c) => c.digito), '0'], ['m', 'Multiplicador', COL((c) => c.exp < 5, (c) => `×10^${c.exp}`), '1'], ['z', 'Tolerancia', [['0', 'Negro (±20%)'], ['11', 'Plateado (±10%)'], ['10', 'Dorado (±5%)']], '11']],
    f: ({ a, b, m, z }) => ({ r: [['Inductancia', mostrar(resistenciaDeColores([+a, +b, +m, 10]).ohm * 1e-6, 'H'), 1], ['Tolerancia', { 0: '±20%', 11: '±10%', 10: '±5%' }[z]]], n: 'El valor base está en microhenrios.' }) },
  { id: 'condensador', s: 'Código de componentes', t: 'Código de condensadores', c: [['x', 'Código impreso', '', '104K', 't']],
    f: ({ x }) => { const r = condensador(x); return r ? { r: [['Capacitancia', mostrar(r.f, 'F'), 1], ['Tolerancia', r.tol], ...(r.v ? [['Voltaje nominal', mostrar(r.v, 'V')]] : [])], n: 'Los dos primeros dígitos son el valor en pF y el tercero, la cantidad de ceros. En algunos cerámicos la letra indica el dieléctrico: confírmalo en la hoja de datos.' } : err('No reconozco ese código. Ejemplos: 104, 104K, 2A473J, 4R7C.'); } },

  // ---------- Circuitos básicos ----------
  { id: 'rsp', s: 'Circuitos básicos', t: 'Resistencias en serie y paralelo', ...asociar('Ω', true, '1k 2.2k 4.7k') },
  { id: 'csp', s: 'Circuitos básicos', t: 'Condensadores en serie y paralelo', ...asociar('F', false, '100n 220n') },
  { id: 'razon', s: 'Circuitos básicos', t: 'Razón de resistencias', c: [['q', 'Razón R1 / R2 que buscas', '', '2.7'], ['r', 'Valor aproximado de R2', 'Ω', '10k'], ['e', 'Serie comercial', [['12', 'E12 (10%)'], ['24', 'E24 (5%)'], ['96', 'E96 (1%)']], '24']],
    f: ({ q, r, e }) => {
      const S = { 12: E12, 24: E24, 96: E96 }[e], d = 10 ** Math.floor(Math.log10(r));
      const ps = S.map((s) => { const r2 = Number(((s * d) / 10).toPrecision(3)), r1 = comercial(r2 * q, 'cerca', S); return { r1, r2, e: (r1 / r2 / q - 1) * 100 }; }).sort((a, b) => Math.abs(a.e) - Math.abs(b.e)).slice(0, 5);
      return { r: ps.map((p, i) => [`R1 = ${mostrar(p.r1, 'Ω')}, R2 = ${mostrar(p.r2, 'Ω')}`, `${p.e >= 0 ? '+' : ''}${p.e.toFixed(2)}%`, !i]), n: 'El porcentaje es el error de la razón con valores nominales.' };
    } },
  { id: 'carga', s: 'Circuitos básicos', t: 'Carga de un condensador', op: [['m', [['carga', 'Carga'], ['descarga', 'Descarga']]]],
    c: [['v', 'Voltaje de la fuente o inicial', 'V', '12'], ['r', 'Resistencia', 'Ω', '10k'], ['c', 'Capacitancia', 'F', '100u'], ['t', 'Voltaje después de', 's', '', 'o'], ['x', 'Tiempo hasta llegar a', 'V', '', 'o']],
    f: ({ v, r, c, t, x, m }) => {
      const T = r * c, q = m === 'carga';
      if (x >= v) return err('El voltaje al que quieres llegar debe ser menor que el de la fuente o inicial.');
      return { r: [['Constante de tiempo τ', mostrar(T, 's'), 1], ['Tiempo hasta 99% (5τ)', mostrar(5 * T, 's')], ['Corriente inicial', mostrar(v / r, 'A')], ['Energía a plena carga', mostrar((c * v * v) / 2, 'J')],
        ...(t > 0 ? [[`Voltaje a los ${mostrar(t, 's')}`, mostrar(q ? v * (1 - Math.exp(-t / T)) : v * Math.exp(-t / T), 'V')]] : []), ...(x > 0 ? [[`Tiempo hasta ${mostrar(x, 'V')}`, mostrar(-T * Math.log(q ? 1 - x / v : x / v), 's')]] : [])] };
    } },
  { id: 'yd', s: 'Circuitos básicos', t: 'Transformación Y-Δ', op: [['m', [['dy', 'De Δ a Y'], ['yd', 'De Y a Δ']]]],
    c: (o) => (o.m === 'dy' ? [['a', 'Rab', 'Ω', '10k'], ['b', 'Rbc', 'Ω', '10k'], ['c', 'Rca', 'Ω', '10k']] : [['a', 'Ra', 'Ω', '10k'], ['b', 'Rb', 'Ω', '10k'], ['c', 'Rc', 'Ω', '10k']]),
    f: ({ a, b, c, m }) => { const s = a + b + c, p = a * b + b * c + c * a; return { r: m === 'dy' ? [['Ra', mostrar((a * c) / s, 'Ω'), 1], ['Rb', mostrar((a * b) / s, 'Ω'), 1], ['Rc', mostrar((b * c) / s, 'Ω'), 1]] : [['Rab', mostrar(p / c, 'Ω'), 1], ['Rbc', mostrar(p / a, 'Ω'), 1], ['Rca', mostrar(p / b, 'Ω'), 1]], n: 'Ra, Rb y Rc van de cada terminal al centro de la Y.' }; } },
  { id: 'rms', s: 'Circuitos básicos', t: 'Conversor RMS', op: [['m', [['pico', 'Tengo el pico'], ['rms', 'Tengo el RMS']]]],
    c: (o) => [['w', 'Forma de onda', [['sen', 'Senoidal'], ['cua', 'Cuadrada'], ['tri', 'Triangular'], ['oc', 'Rectificada de onda completa'], ['mo', 'Rectificada de media onda'], ['pwm', 'PWM desde 0 V']], 'sen'], ['x', 'Voltaje', 'V', '170'], ...(o.w === 'pwm' ? [['d', 'Ciclo útil', '%', '50']] : [])],
    f: ({ w, x, d, m }) => {
      if (d > 100) return err('El ciclo útil va hasta 100%.');
      const [kr, ka] = { sen: [Math.SQRT1_2, 2 / Math.PI], cua: [1, 1], tri: [1 / Math.sqrt(3), 0.5], oc: [Math.SQRT1_2, 2 / Math.PI], mo: [0.5, 1 / Math.PI], pwm: [Math.sqrt(d / 100), d / 100] }[w];
      const vp = m === 'pico' ? x : x / kr, uni = ['oc', 'mo', 'pwm'].includes(w);
      return { r: [['RMS', mostrar(vp * kr, 'V'), 1], ['Pico', mostrar(vp, 'V'), 1], ['Pico a pico', mostrar(uni ? vp : 2 * vp, 'V')], [uni ? 'Promedio' : 'Promedio rectificado', mostrar(vp * ka, 'V')], ['Factor de cresta', num(1 / kr, 4)]], n: 'Un multímetro que no sea True RMS solo acierta con senoidales.' };
    } },
  { id: 'potencia', s: 'Circuitos básicos', t: 'Potencia en corriente alterna', op: [['m', [['mono', 'Monofásica'], ['tri', 'Trifásica']]]],
    c: (o) => [['v', o.m === 'tri' ? 'Voltaje de línea' : 'Voltaje', 'V', '120'], ['i', 'Corriente de línea', 'A', '10'], ['p', 'Factor de potencia', '', '0.8'], ['q', 'Factor de potencia que buscas', '', '', 'o'], ['f', 'Frecuencia', 'Hz', '60']],
    f: ({ v, i, p, q, f, m }) => {
      if (p > 1 || q > 1) return err('El factor de potencia va de 0 a 1.');
      const k = m === 'tri' ? Math.sqrt(3) : 1, S = k * v * i, P = S * p, Q = Math.sqrt(S * S - P * P), Qc = Q - P * Math.tan(Math.acos(q));
      if (q <= p) return err('El factor de potencia que buscas debe ser mayor que el actual.');
      return { r: [['Potencia activa P', mostrar(P, 'W'), 1], ['Potencia reactiva Q', mostrar(Q, 'var')], ['Potencia aparente S', mostrar(S, 'VA')], ['Ángulo', `${((Math.acos(p) * 180) / Math.PI).toFixed(1)}°`],
        ...(q > 0 ? [['Compensación necesaria', mostrar(Qc, 'var')], [m === 'tri' ? 'Condensador por fase en Δ' : 'Condensador', mostrar(Qc / ((m === 'tri' ? 3 : 1) * DOSPI * f * v * v), 'F')], ['Corriente ya compensada', mostrar(P / (k * v * q), 'A')]] : [])], n: q > 0 ? 'Válido para cargas inductivas. Usa condensadores para corriente alterna con voltaje nominal suficiente.' : '' };
    } },

  // ---------- Fuentes, diodos y amplificadores ----------
  { id: 'led', s: 'Diodos, fuentes e integrados', t: 'Resistencia para LED', c: [['v', 'Voltaje de la fuente', 'V', '12'], ['f', 'Voltaje de cada LED', 'V', '2'], ['i', 'Corriente', 'A', '10m'], ['n', 'LED en serie', '', '1']],
    f: ({ v, f, i, n }) => {
      const c = v - f * n;
      if (c <= 0) return err(`${n} LED en serie necesitan más de ${mostrar(f * n, 'V')}. Sube la fuente o pon menos LED.`);
      const r = comercial(c / i, 'arriba');
      return { r: [['Resistencia calculada', mostrar(c / i, 'Ω'), 1], ['Valor comercial E24', mostrar(r, 'Ω'), 1], ['Corriente real', mostrar(c / r, 'A')], ['Potencia en la resistencia', mostrar((c * c) / r, 'W')]], n: 'Voltajes típicos: rojo 1.8 a 2.2 V, amarillo 2 a 2.2 V, verde 2 a 3.3 V, azul y blanco 3 a 3.4 V.' };
    } },
  { id: 'zener', s: 'Diodos, fuentes e integrados', t: 'Regulador con diodo Zener', c: [['a', 'Vin mínimo', 'V', '10'], ['b', 'Vin máximo', 'V', '14'], ['z', 'Voltaje Zener', 'V', '5.1'], ['l', 'Corriente máxima de la carga', 'A', '20m'], ['k', 'Corriente mínima del Zener', 'A', '5m']],
    f: ({ a, b, z, l, k }) => {
      if (a <= z || b < a) return err('Vin mínimo debe superar el voltaje Zener, y Vin máximo no puede ser menor que el mínimo.');
      const max = (a - z) / (l + k), r = comercial(max, 'abajo');
      return { r: [['Resistencia máxima', mostrar(max, 'Ω')], ['Valor comercial E24', mostrar(r, 'Ω'), 1], ['Potencia en la resistencia', mostrar((b - z) ** 2 / r, 'W')], ['Potencia en el Zener sin carga', mostrar((z * (b - z)) / r, 'W'), 1]], n: 'Elige componentes con al menos el doble de esas potencias.' };
    } },
  { id: 'lm317', s: 'Diodos, fuentes e integrados', t: 'Regulador ajustable LM317', op: [['m', [['v', 'Voltaje'], ['i', 'Corriente constante']]]],
    c: (o) => (o.m === 'v' ? [['o', 'Voltaje de salida', 'V', '9'], ['r', 'R1 (salida a ajuste)', 'Ω', '240'], ['e', 'Voltaje de entrada', 'V', '15'], ['i', 'Corriente de la carga', 'A', '500m']] : [['i', 'Corriente que buscas', 'A', '350m']]),
    f: ({ o, r, e, i, m }) => {
      if (m === 'i') return i > 1.5 ? err('El LM317 entrega hasta 1.5 A.') : { r: [['Resistencia', mostrar(1.25 / i, 'Ω'), 1], ['Potencia en la resistencia', mostrar(1.25 * i, 'W')]], n: 'La resistencia va entre salida y ajuste. La carga se conecta al pin de ajuste.' };
      if (o <= 1.25) return err('La salida mínima del LM317 es 1.25 V.');
      const x = (o - 1.25) / (1.25 / r + 50e-6), k = comercial(x), avisos = [e - o < 3 && 'Deja al menos 3 V entre entrada y salida para que regule bien.', e - o > 40 && 'La diferencia máxima entre entrada y salida es 40 V.', i > 1.5 && 'El LM317 entrega hasta 1.5 A.'].filter(Boolean);
      return { r: [['R2 calculada', mostrar(x, 'Ω'), 1], ['R2 comercial E24', mostrar(k, 'Ω')], ['Salida con R2 comercial', mostrar(1.25 * (1 + k / r) + 50e-6 * k, 'V')], ['Calor en el regulador', mostrar(Math.max(0, e - o) * i, 'W')]], n: avisos.join(' ') || 'Vout = 1.25 V · (1 + R2 / R1) + 50 µA · R2.' };
    } },
  { id: 'opamp', s: 'Diodos, fuentes e integrados', t: 'Amplificador operacional', op: [['m', [['inv', 'Inversor'], ['no', 'No inversor']]], ['m', [['dif', 'Diferencial'], ['sum', 'Sumador']]]],
    c: (o) => [...({ inv: [['a', 'Vin', 'V', '100m', 's'], ['r', 'R1 (entrada)', 'Ω', '1k'], ['f', 'Rf', 'Ω', '10k']], no: [['a', 'Vin', 'V', '100m', 's'], ['r', 'R1 (a GND)', 'Ω', '1k'], ['f', 'Rf', 'Ω', '10k']], dif: [['a', 'V1 (entrada −)', 'V', '1', 's'], ['b', 'V2 (entrada +)', 'V', '1.2', 's'], ['r', 'R1 y R3', 'Ω', '10k'], ['f', 'Rf y R4', 'Ω', '100k']], sum: [['a', 'V1', 'V', '100m', 's'], ['b', 'V2', 'V', '200m', 's'], ['r', 'R1', 'Ω', '10k'], ['q', 'R2', 'Ω', '10k'], ['f', 'Rf', 'Ω', '47k']] }[o.m]), ['c', 'Alimentación ±', 'V', '12'], ['g', 'Producto ganancia-ancho de banda', 'Hz', '1M', 'o']],
    f: ({ a, b, r, q, f, c, g, m }) => {
      const G = f / r, vo = { inv: -G * a, no: (1 + G) * a, dif: G * (b - a), sum: -(G * a + (f / q) * b) }[m], ruido = 1 + (m === 'sum' ? f / ((r * q) / (r + q)) : G);
      return { r: [['Voltaje de salida', mostrar(Math.sign(vo) * Math.min(Math.abs(vo), c), 'V'), 1], ...(m === 'sum' ? [] : [['Ganancia', `${num({ inv: -G, no: 1 + G, dif: G }[m], 4)} (${(20 * Math.log10(m === 'no' ? 1 + G : G)).toFixed(1)} dB)`]]), ...(g > 0 ? [['Ancho de banda aproximado', mostrar(g / ruido, 'Hz')]] : [])], n: Math.abs(vo) > c ? `Se satura: el ideal sería ${mostrar(vo, 'V')}.` : 'Un operacional común no llega hasta la alimentación: resta 1 a 2 V.' };
    } },
  { id: 'ne555', s: 'Diodos, fuentes e integrados', t: 'Temporizador NE555', op: [['m', [['a', 'Astable'], ['m', 'Monoestable']]]],
    c: (o) => (o.m === 'a' ? [['a', 'R1 (VCC a pin 7)', 'Ω', '1k'], ['b', 'R2 (pin 7 a pin 6)', 'Ω', '10k'], ['c', 'Condensador', 'F', '10u']] : [['a', 'Resistencia', 'Ω', '100k'], ['c', 'Condensador', 'F', '10u']]),
    f: ({ a, b, c, m }) => {
      if (m === 'm') return { r: [['Duración del pulso', mostrar(Math.log(3) * a * c, 's'), 1]], n: 'Se dispara cuando el pin 2 baja de un tercio de VCC.' };
      const h = Math.LN2 * (a + b) * c, l = Math.LN2 * b * c;
      return { r: [['Frecuencia', mostrar(1 / (h + l), 'Hz'), 1], ['Periodo', mostrar(h + l, 's')], ['Tiempo en alto', mostrar(h, 's')], ['Tiempo en bajo', mostrar(l, 's')], ['Ciclo útil', `${((h / (h + l)) * 100).toFixed(1)}%`]], n: 'Usa R1 de 1 kΩ o más. Con este circuito el ciclo útil siempre es mayor que 50%.' };
    } },
  { id: 'disipacion', s: 'Diodos, fuentes e integrados', t: 'Disipación de potencia', c: [['p', 'Potencia disipada', 'W', '5'], ['a', 'Temperatura ambiente', '°C', '25', 's'], ['j', 'Temperatura máxima de la unión', '°C', '125'], ['c', 'Rth unión-cápsula', '°C/W', '5'], ['s', 'Rth cápsula-disipador', '°C/W', '0.5', 's'], ['x', 'Rth unión-ambiente sin disipador', '°C/W', '65', 'o']],
    f: ({ p, a, j, c, s, x }) => {
      const r = (j - a) / p - c - s, sin = a + p * x;
      return { r: [['Rth máxima del disipador', r > 0 ? `${num(r)} °C/W` : 'No es posible', 1], ...(x > 0 ? [['Unión sin disipador', `${num(sin, 4)} °C`]] : [])], n: r <= 0 ? 'Ni un disipador ideal basta. Baja la potencia o reparte la carga.' : x > 0 && sin <= j ? 'No necesita disipador, aunque deja un margen de 20 °C o más.' : 'Elige un disipador con un número menor que ese.' };
    } },

  // ---------- Transistores ----------
  { id: 'bjt', s: 'Caracterizar transistores', t: 'Caracterizar un BJT', guia: PASOS_BJT, circuito: 'bjt',
    op: [['m', [['pines', 'Pines'], ['beta', 'β'], ['is', 'IS y n']]], ['m', [['early', 'Early'], ['hib', 'Pequeña señal']]]],
    c: (o) => ({ pines: [], beta: [['bb', 'VBB', 'V', '5'], ['rb', 'RB', 'Ω', '100k'], ['be', 'VBE medido', 'V', '0.66'], ['cc', 'VCC', 'V', '12'], ['rc', 'RC', 'Ω', '1k'], ['ce', 'VCE medido', 'V', '4']],
      is: [['pi', 'VBE e IC, una medición por línea', '', '0.60 0.139m\n0.62 0.303m\n0.64 0.659m\n0.66 1.44m\n0.68 3.13m', 'p'], ['tc', 'Temperatura', '°C', '25', 's']],
      early: [['pe', 'VCE e IC, una medición por línea', '', '2 2.05m\n5 2.125m\n8 2.2m\n11 2.275m', 'p']],
      hib: [['ic', 'IC', 'A', '2m'], ['bt', 'β', '', '200'], ['va', 'Voltaje de Early VA', 'V', '80', 'o'], ['ce', 'VCE', 'V', '4'], ['tc', 'Temperatura', '°C', '25', 's']] }[o.m]),
    f: ({ m, bb, rb, be, cc, rc, ce, pi, pe, tc, ic, bt, va }) => {
      if (m === 'pines') return { r: [['Base-emisor', '0.55 a 0.75 V'], ['Base-colector', '0.5 a 0.7 V'], ['Colector-emisor', 'Abierto']], n: 'Lecturas típicas del silicio en prueba de diodo. Los Darlington marcan cerca del doble entre base y emisor.' };
      if (m === 'beta') {
        const ib = (bb - be) / rb, i = (cc - ce) / rc;
        if (!(ib > 0) || !(i > 0)) return err('VBB debe ser mayor que VBE, y VCC mayor que VCE. En un PNP escribe los valores sin signo.');
        const sat = ce < 0.3;
        return { r: [[sat ? 'β forzado' : 'β (hFE)', num(i / ib), 1], ['IB', mostrar(ib, 'A')], ['IC', mostrar(i, 'A')], ['α', (i / (i + ib)).toFixed(4)], ['Región', sat ? 'Saturación' : 'Activa', 1], ['Potencia en el transistor', mostrar(ce * i + be * ib, 'W')]], n: sat ? 'Está saturado, así que ese no es su β real. Sube VCE por encima de 1 V bajando VBB o RC.' : 'En un PNP escribe todos los voltajes sin signo.' };
      }
      if (m === 'hib') {
        const VT = termico(tc), gm = ic / VT, ro = va > 0 ? (va + ce) / ic : Infinity;
        return { r: [['gm', mostrar(gm, 'S'), 1], ['rπ', mostrar(bt / gm, 'Ω'), 1], ['re', mostrar((bt / (bt + 1)) / gm, 'Ω')], ['ro', mostrar(ro, 'Ω')], ['Ganancia intrínseca gm·ro', va > 0 ? num(gm * ro, 4) : '∞'], ['VT', mostrar(VT, 'V')]], n: 'gm = IC / VT, rπ = β / gm, ro = (VA + VCE) / IC.' };
      }
      const ps = m === 'is' ? pi : pe, mal = puntos(ps, m === 'is' ? 'VBE' : 'VCE', 'IC');
      if (mal) return err(mal);
      if (m === 'is') {
        const r = recta(ps.map(([x, y]) => [x, Math.log(y)])), VT = termico(tc);
        if (!(r.m > 0)) return err('IC debe subir cuando sube VBE. Revisa los puntos.');
        return { r: [['Corriente de saturación IS', mostrarCientifico(Math.exp(r.b), 'A'), 1], ['Factor de idealidad n', num(1 / (r.m * VT)), 1], ['VT', mostrar(VT, 'V')]], n: `${ajuste(r.r2)} En la región activa, n debe quedar cerca de 1.`, g: { ps: ps.map(([x, y]) => [x, Math.log10(y)]), x: 'VBE (V)', y: 'log₁₀ IC' } };
      }
      const r = recta(ps);
      if (!(r.m > 0)) return err('IC debe subir un poco cuando sube VCE. Revisa los puntos.');
      return { r: [['Voltaje de Early VA', mostrar(r.b / r.m, 'V'), 1], ['Resistencia de salida ro', mostrar(1 / r.m, 'Ω'), 1]], n: `${ajuste(r.r2)} La recta corta el eje en −VA.`, g: { ps: ps.map(([x, y]) => [x, y * 1000]), x: 'VCE (V)', y: 'IC (mA)' } };
    } },
  { id: 'mosfet', s: 'Caracterizar transistores', t: 'Caracterizar un MOSFET', guia: PASOS_MOS, circuito: 'mosfet',
    op: [['m', [['pines', 'Pines'], ['vth', 'VTH y k'], ['lambda', 'λ y ro']]], ['m', [['rds', 'RDS(on)'], ['punto', 'Punto de operación']]]],
    c: (o) => ({ pines: [], vth: [['pv', 'VGS e ID, una medición por línea', '', '2.5 8m\n2.7 18m\n2.9 32m\n3.1 50m', 'p']], lambda: [['pl', 'VDS e ID, una medición por línea', '', '3 10.6m\n5 11m\n8 11.6m\n11 12.2m', 'p']],
      rds: [['vd', 'VDS medido', 'V', '44m'], ['id', 'Corriente de drenador', 'A', '1'], ['iu', 'Corriente a la que lo usarás', 'A', '5', 'o']],
      punto: [['vg', 'VGS', 'V', '2.9'], ['vs', 'VDS', 'V', '5'], ['vt', 'VTH', 'V', '2.1'], ['k', 'k (con el ½ aparte)', 'A/V²', '100m'], ['la', 'λ', '1/V', '0.02', 'o']] }[o.m]),
    f: ({ m, pv, pl, vd, id, iu, vg, vs, vt, k, la }) => {
      if (m === 'pines') return { r: [['Diodo interno', '0.4 a 0.7 V'], ['En el otro sentido', 'Abierto'], ['Compuerta con las otras dos', 'Abierto']], n: 'Lecturas típicas en prueba de diodo, con el canal apagado.' };
      if (m === 'rds') { const r = vd / id; return { r: [['RDS(on)', mostrar(r, 'Ω'), 1], ...(iu > 0 ? [[`Calor a ${mostrar(iu, 'A')}`, mostrar(iu * iu * r, 'W')]] : [])], n: 'En caliente puede subir entre 1.5 y 2 veces. Compara con la hoja de datos al mismo VGS.' }; }
      if (m === 'punto') { const r = mosfet({ vgs: vg, vds: vs, vth: vt, k, la: la || 0 }); return { r: [['Región', r.region, 1], ['ID', mostrar(r.id, 'A'), 1], ['VOV = VGS − VTH', mostrar(r.ov, 'V')], ['gm', mostrar(r.gm, 'S')], ['ro', mostrar(r.ro, 'Ω')], ['Potencia', mostrar(r.id * vs, 'W')]], n: 'En canal P escribe todos los voltajes sin signo.' }; }
      const ps = m === 'vth' ? pv : pl, mal = puntos(ps, m === 'vth' ? 'VGS' : 'VDS', 'ID');
      if (mal) return err(mal);
      if (m === 'vth') {
        const q = ps.map(([x, y]) => [x, Math.sqrt(y)]), r = recta(q);
        if (!(r.m > 0)) return err('ID debe subir cuando sube VGS. Revisa los puntos.');
        return { r: [['Voltaje de umbral VTH', mostrar(-r.b / r.m, 'V'), 1], ['k, con ID = (k/2)·(VGS − VTH)²', `${mostrar(2 * r.m ** 2, 'A')}/V²`, 1], ['K, con ID = K·(VGS − VTH)²', `${mostrar(r.m ** 2, 'A')}/V²`]], n: `${ajuste(r.r2)} Sedra usa la primera forma y Boylestad la segunda.`, g: { ps: q.map(([x, y]) => [x, y * Math.sqrt(1000)]), x: 'VGS (V)', y: '√ID (√mA)' } };
      }
      const r = recta(ps);
      if (!(r.m > 0) || !(r.b > 0)) return err('ID debe subir un poco cuando sube VDS. Si sube mucho, el MOSFET no está en saturación.');
      return { r: [['λ', `${num(r.m / r.b)} 1/V`, 1], ['Resistencia de salida ro', mostrar(1 / r.m, 'Ω'), 1], ['VA = 1/λ', mostrar(r.b / r.m, 'V')]], n: ajuste(r.r2), g: { ps: ps.map(([x, y]) => [x, y * 1000]), x: 'VDS (V)', y: 'ID (mA)' } };
    } },

  // ---------- Instalaciones y diseño ----------
  { id: 'caida', s: 'Instalaciones y diseño', t: 'Caída de voltaje', op: [['m', [['mono', 'Monofásica o DC'], ['tri', 'Trifásica']]]],
    c: [['v', 'Voltaje', 'V', '120'], ['i', 'Corriente', 'A', '15'], ['l', 'Longitud de ida', 'm', '20'], ['a', 'Calibre', AWG.slice(0, 26).filter((x) => x.t.includes('/') || x.t < 3 || x.t % 2 === 0).map((x) => [x.t, `${x.t} AWG (${num(x.a)} mm²)`]), '12'], ['z', 'Material', [['cu', 'Cobre'], ['al', 'Aluminio']], 'cu']],
    f: ({ v, i, l, a, z, m }) => {
      const s = AWG.find((x) => x.t === a).a, rho = z === 'cu' ? 0.017241 * (1 + 0.00393 * 55) : 0.028265 * (1 + 0.00403 * 55), k = m === 'tri' ? Math.sqrt(3) : 2;
      const d = (k * rho * l * i) / s, p = (d / v) * 100, g = AWG.filter((x) => x.a >= (k * rho * l * i) / (0.03 * v) && (x.t.includes('/') || x.t < 3 || x.t % 2 === 0)).at(-1);
      return { r: [['Caída de voltaje', `${mostrar(d, 'V')} (${p.toFixed(1)}%)`, 1], ['Voltaje en la carga', mostrar(v - d, 'V')], ['Pérdida en el cable', mostrar(((m === 'tri' ? 3 : 2) * rho * l * i * i) / s, 'W')], ['Calibre para bajar de 3%', g ? `${g.t} AWG` : 'Mayor que 4/0', 1]], n: 'Con el conductor a 75 °C y sin reactancia, que ya pesa en calibres de 1/0 en adelante. La referencia usual de la NTC 2050 es 3% en el ramal y 5% en total. Verifica también la ampacidad.' };
    } },
  { id: 'pcb', s: 'Instalaciones y diseño', t: 'Ancho de pista en PCB', c: [['i', 'Corriente', 'A', '2'], ['t', 'Aumento de temperatura', '°C', '10'], ['o', 'Espesor del cobre', 'oz', '1'], ['l', 'Longitud de la pista', 'mm', '50', 'o']],
    f: ({ i, t, o, l }) => {
      const w = (k) => ((i / (k * t ** 0.44)) ** (1 / 0.725) / (1.378 * o)) * 0.0254, e = w(0.048), r = (1.724e-8 * (1 + 0.00393 * (5 + t)) * (l / 1000)) / (e * o * 0.035 * 1e-6);
      return { r: [['Pista externa', `${num(e)} mm`, 1], ['Pista interna', `${num(w(0.024))} mm`, 1], ...(l > 0 ? [['Resistencia de la externa', mostrar(r, 'Ω')], ['Caída de voltaje', mostrar(r * i, 'V')]] : [])], n: `Según IPC-2221.${i > 35 ? ' La fórmula se obtuvo con corrientes de hasta 35 A.' : ''} Deja margen y respeta el mínimo de tu fabricante.` };
    } },
  { id: 'bobina', s: 'Instalaciones y diseño', t: 'Diseño de bobinas', op: [['m', [['aire', 'Núcleo de aire'], ['al', 'Núcleo con AL']]]],
    c: (o) => (o.m === 'aire' ? [['l', 'Inductancia que buscas', 'H', '10u'], ['d', 'Diámetro de la bobina', 'mm', '10'], ['h', 'Largo del bobinado', 'mm', '20']] : [['l', 'Inductancia que buscas', 'H', '100u'], ['a', 'AL del núcleo', 'nH/vuelta²', '1000']]),
    f: ({ l, d, h, a, m }) => {
      const n = m === 'al' ? Math.sqrt((l * 1e9) / a) : Math.sqrt((l * 1e6 * (18 * (d / 25.4) + 40 * (h / 25.4))) / (d / 25.4) ** 2);
      return { r: [['Vueltas', num(n, 3), 1], ...(m === 'aire' ? [['Diámetro máximo del alambre', `${num(h / n)} mm`], ['Largo del alambre', mostrar((n * Math.PI * d) / 1000, 'm')]] : [])], n: m === 'aire' ? `Fórmula de Wheeler para una sola capa.${h < 0.4 * d ? ' Es poco precisa en bobinas tan cortas.' : ''}` : 'Verifica que el núcleo no se sature con tu corriente.' };
    } },
  { id: 'bateria', s: 'Instalaciones y diseño', t: 'Duración de una batería', c: [['c', 'Capacidad', 'mAh', '2000'], ['i', 'Consumo activo', 'mA', '50'], ['d', 'Tiempo activo', '%', '100'], ['s', 'Consumo en reposo', 'mA', '0', 's'], ['u', 'Capacidad aprovechable', '%', '80']],
    f: ({ c, i, d, s, u }) => { if (d > 100 || u > 100 || s < 0) return err('Los porcentajes van hasta 100 y el consumo no puede ser negativo.'); const p = (i * d + s * (100 - d)) / 100, h = (c * u) / 100 / p; return { r: [['Duración', h >= 48 ? `${num(h / 24)} días` : `${num(h)} horas`, 1], ['Consumo promedio', `${num(p)} mA`]], n: 'Con descargas rápidas o frío, la capacidad real baja.' }; } },

  // ---------- Medición y conversión ----------
  { id: 'rtd', s: 'Medición y conversión', t: 'Sensor RTD (PT100)', op: [['m', [['t', 'De °C a Ω'], ['r', 'De Ω a °C']]]],
    c: (o) => [['z', 'Sensor', [['100', 'PT100'], ['500', 'PT500'], ['1000', 'PT1000']], '100'], o.m === 't' ? ['t', 'Temperatura', '°C', '25', 's'] : ['r', 'Resistencia', 'Ω', '109.73']],
    f: ({ z, t, r, m }) => { const T = m === 't' ? t : rtdInversa(r, +z); return T < -200 || T > 850 || !Number.isFinite(T) ? err('El sensor trabaja entre −200 °C y 850 °C.') : { r: [m === 't' ? ['Resistencia', `${rtd(t, +z).toFixed(2)} Ω`, 1] : ['Temperatura', `${T.toFixed(2)} °C`, 1]], n: 'Curva IEC 60751, α = 0.00385.' }; } },
  { id: 'db', s: 'Medición y conversión', t: 'Conversor de decibeles', op: [['m', [['v', 'Razón de voltaje'], ['p', 'Razón de potencia']]], ['m', [['d', 'Desde dB'], ['w', 'Vatios a dBm'], ['b', 'dBm a vatios']]]],
    c: (o) => ({ v: [['a', 'Salida', 'V', '10'], ['b', 'Entrada', 'V', '1']], p: [['a', 'Salida', 'W', '10'], ['b', 'Entrada', 'W', '1']], d: [['x', 'Decibeles', 'dB', '-3', 's']], w: [['a', 'Potencia', 'W', '100m'], ['z', 'Impedancia', 'Ω', '50']], b: [['x', 'Nivel', 'dBm', '20', 's'], ['z', 'Impedancia', 'Ω', '50']] }[o.m]),
    f: ({ a, b, x, z, m }) => {
      if (m === 'd') return { r: [['Razón de voltaje', num(10 ** (x / 20), 4), 1], ['Razón de potencia', num(10 ** (x / 10), 4), 1]] };
      if (m === 'v' || m === 'p') return { r: [['Ganancia', `${((m === 'v' ? 20 : 10) * Math.log10(a / b)).toFixed(2)} dB`, 1]] };
      const w = m === 'w' ? a : 10 ** (x / 10) / 1000;
      return { r: [['Nivel', `${(10 * Math.log10(w * 1000)).toFixed(2)} dBm`, 1], ['Potencia', mostrar(w, 'W'), 1], ['Voltaje RMS', mostrar(Math.sqrt(w * z), 'V')]] };
    } },
  { id: 'rango', s: 'Medición y conversión', t: 'Conversor de rango', c: [['x', 'Valor medido', '', '12', 's'], ['a', 'Entrada mínima', '', '4', 's'], ['b', 'Entrada máxima', '', '20', 's'], ['c', 'Salida mínima', '', '0', 's'], ['d', 'Salida máxima', '', '100', 's']],
    f: ({ x, a, b, c, d }) => (a === b ? err('La entrada mínima y la máxima deben ser distintas.') : { r: [['Salida', num(c + ((x - a) * (d - c)) / (b - a), 6), 1], ['Porcentaje del rango', `${num(((x - a) / (b - a)) * 100, 4)}%`]], n: (x - a) * (x - b) > 0 ? 'El valor medido está fuera del rango de entrada.' : 'El ejemplo pasa un lazo de 4 a 20 mA a un rango de 0 a 100.' }) },
  { id: 'frecuencia', s: 'Medición y conversión', t: 'Conversor de frecuencia', op: [['m', [['f', 'Frecuencia'], ['t', 'Periodo'], ['l', 'Longitud de onda']]]],
    c: (o) => [{ f: ['x', 'Frecuencia', 'Hz', '60'], t: ['y', 'Periodo', 's', '16.67m'], l: ['z', 'Longitud de onda', 'm', '3'] }[o.m]],
    f: ({ x, y, z, m }) => { const f = m === 'f' ? x : m === 't' ? 1 / y : 299792458 / z; return { r: [['Frecuencia', mostrar(f, 'Hz'), 1], ['Periodo', mostrar(1 / f, 's'), 1], ['Longitud de onda en el vacío', mostrar(299792458 / f, 'm')], ['Frecuencia angular', `${num(DOSPI * f, 4)} rad/s`], ['Revoluciones por minuto', num(f * 60, 5)]] }; } },
  { id: 'adc', s: 'Medición y conversión', t: 'Conversor analógico-digital', op: [['m', [['v', 'Voltaje a código'], ['n', 'Código a voltaje']]]],
    c: (o) => [['b', 'Resolución', 'bits', '10'], ['r', 'Voltaje de referencia', 'V', '5'], o.m === 'v' ? ['v', 'Voltaje', 'V', '2.5', 's'] : ['n', 'Código', '', '512', 's']],
    f: ({ b, r, v, n, m }) => {
      if (!Number.isInteger(b) || b > 32) return err('La resolución debe ser un número entero de 1 a 32 bits.');
      const N = 2 ** b, c = m === 'v' ? Math.min(N - 1, Math.max(0, Math.floor((v / r) * N))) : n;
      if (!Number.isInteger(c) || c < 0 || c >= N) return err(`El código va de 0 a ${N - 1}.`);
      return { r: [m === 'v' ? ['Código', String(c), 1] : ['Voltaje', mostrar((c * r) / N, 'V'), 1], ['Hexadecimal', `0x${c.toString(16).toUpperCase()}`], ['Resolución (1 LSB)', mostrar(r / N, 'V')], ['Niveles', String(N)], ['Relación señal a ruido ideal', `${(6.02 * b + 1.76).toFixed(1)} dB`]], n: m === 'v' && (v < 0 || v >= r) ? 'El voltaje está fuera del rango del conversor.' : '' };
    } },
];

// IS suele ser menor que 1 pA, por debajo de los prefijos que usa mostrar().
function mostrarCientifico(x, u) { const e = Math.floor(Math.log10(x)); return `${num(x / 10 ** e)}×10${String(e).replace(/./g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? '⁻')} ${u}`; }
