// Fórmulas puras, sin interfaz. Se prueban con: node --test tests/logica.test.mjs
export const COLORES = [
  // nombre, css, dígito, exponente, tolerancia %
  ['Negro', '#1b1b1b', 0, 0, null], ['Café', '#7a4a21', 1, 1, 1], ['Rojo', '#c8281e', 2, 2, 2],
  ['Naranja', '#e8761a', 3, 3, null], ['Amarillo', '#ecc91c', 4, 4, null], ['Verde', '#2f8f3a', 5, 5, 0.5],
  ['Azul', '#2458c5', 6, 6, 0.25], ['Violeta', '#7b3fa8', 7, 7, 0.1], ['Gris', '#8a8f96', 8, 8, 0.05],
  ['Blanco', '#f2f2f2', 9, 9, null], ['Dorado', '#c9a13b', null, -1, 5], ['Plateado', '#b9bfc6', null, -2, 10],
].map(([nombre, css, digito, exp, tol]) => ({ nombre, css, digito, exp, tol }));

// bandas: índices de COLORES. 4 bandas = 2 dígitos + mult + tol; 5 bandas = 3 dígitos + mult + tol.
export function resistenciaDeColores(bandas) {
  const nd = bandas.length - 2;
  const n = bandas.slice(0, nd).reduce((a, i) => a * 10 + COLORES[i].digito, 0);
  const ohm = Number((n * 10 ** COLORES[bandas[nd]].exp).toPrecision(6));
  const tol = COLORES[bandas[nd + 1]].tol;
  return { ohm, tol, min: ohm * (1 - tol / 100), max: ohm * (1 + tol / 100) };
}

export function coloresDeResistencia(ohm, total = 4, tolIdx = 10) {
  if (!(ohm > 0)) return null;
  const nd = total - 2;
  let exp = Math.floor(Math.log10(ohm)) - nd + 1;
  let n = Math.round(ohm / 10 ** exp);
  if (n >= 10 ** nd) { n = Math.round(n / 10); exp++; }
  // Por debajo de 10^-2 ya no hay banda multiplicadora: se usan ceros a la izquierda.
  while (exp < -2) { n = Math.round(n / 10); exp++; }
  const mult = COLORES.findIndex((c) => c.exp === exp);
  if (mult < 0 || n === 0) return null;
  const bandas = [...String(n).padStart(nd, '0')].map(Number).concat(mult, tolIdx);
  return { bandas, exacto: Math.abs(resistenciaDeColores(bandas).ohm - ohm) / ohm < 1e-6 };
}

export function divisor({ vin, r1, r2, rl = Infinity }) {
  const abajo = rl === Infinity ? r2 : (r2 * rl) / (r2 + rl);
  const i = vin / (r1 + abajo);
  const vout = i * abajo;
  return { vout, i, p1: i * i * r1, p2: (vout * vout) / r2 };
}
export const divisorR2 = ({ vin, vout, r1 }) => (vout > 0 && vout < vin ? (r1 * vout) / (vin - vout) : NaN);

// Recibe exactamente dos de { v, i, r, p } y devuelve los cuatro.
export function ohm(d) {
  let { v, i, r, p } = d;
  const hay = (x) => Number.isFinite(x);
  if (hay(v) && hay(i)) { r = v / i; p = v * i; }
  else if (hay(v) && hay(r)) { i = v / r; p = v * i; }
  else if (hay(v) && hay(p)) { i = p / v; r = v / i; }
  else if (hay(i) && hay(r)) { v = i * r; p = v * i; }
  else if (hay(i) && hay(p)) { v = p / i; r = v / i; }
  else if (hay(r) && hay(p)) { v = Math.sqrt(p * r); i = v / r; }
  return { v, i, r, p };
}

// l o c ausentes (NaN) significan que ese elemento no está en el circuito.
export function impedancia({ f, r = 0, l, c, paralelo = false }) {
  const w = 2 * Math.PI * f;
  const xl = Number.isFinite(l) ? w * l : NaN;
  const xc = Number.isFinite(c) ? 1 / (w * c) : NaN;
  let re, im;
  if (!paralelo) { re = r; im = (xl || 0) - (xc || 0); }
  else {
    const g = r > 0 ? 1 / r : 0;
    const b = (Number.isFinite(xc) ? 1 / xc : 0) - (Number.isFinite(xl) ? 1 / xl : 0);
    const y2 = g * g + b * b;
    if (y2 === 0) return { xl, xc, z: Infinity, fase: 0, re: Infinity, im: 0, f0: 1 / (2 * Math.PI * Math.sqrt(l * c)) };
    re = g / y2; im = -b / y2;
  }
  return {
    xl, xc, re, im, z: Math.hypot(re, im), fase: (Math.atan2(im, re) * 180) / Math.PI,
    f0: 1 / (2 * Math.PI * Math.sqrt(l * c)),
  };
}

export const fcRC = (r, c) => 1 / (2 * Math.PI * r * c);
export const fcRL = (r, l) => r / (2 * Math.PI * l);
// Dado fc y R, el componente reactivo que falta.
export const componenteFiltro = (red, fc, r) => (red === 'RC' ? 1 / (2 * Math.PI * fc * r) : r / (2 * Math.PI * fc));

export function respuesta(f, fc, tipo) {
  const x = f / fc;
  const mag = tipo === 'bajo' ? 1 / Math.hypot(1, x) : x / Math.hypot(1, x);
  const fase = tipo === 'bajo' ? -Math.atan(x) : Math.PI / 2 - Math.atan(x);
  return { mag, db: 20 * Math.log10(mag), fase: (fase * 180) / Math.PI };
}
