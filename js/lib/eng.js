// Lectura y escritura de valores en notación de ingeniería.
const MULT = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
const P = 'pnuµμmkKMG';

// Acepta "4.7k", "4,7 k", "4k7", "100n", "10uF", "1e3", "2R2". Devuelve NaN si no entiende el texto.
export function leer(texto) {
  const s = String(texto ?? '').trim().replace(/\s+/g, '').replace(',', '.').replace(/(ohm|ohmios|Ω|Ω|Hz|F|H|V|A|W)$/, '');
  if (!s) return NaN;
  let m = s.match(new RegExp(`^(\\d+)([${P}R])(\\d+)$`));
  if (m) return Number(`${m[1]}.${m[3]}`) * (MULT[m[2]] ?? 1);
  m = s.match(new RegExp(`^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)([${P}R]?)$`));
  return m ? Number(m[1]) * (MULT[m[2]] ?? 1) : NaN;
}

export function mostrar(x, unidad = '') {
  if (!Number.isFinite(x)) return x === Infinity ? '∞' : '—';
  if (x === 0) return `0 ${unidad}`.trim();
  const esc = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  // Se redondea antes de elegir el prefijo para que 999.96 salga como 1 k y no como 1000.
  const r = Number(x.toPrecision(4));
  const [f, p] = esc.find(([f]) => Math.abs(r) >= f * 0.9999999) ?? esc.at(-1);
  return `${Number((r / f).toPrecision(4))} ${p}${unidad}`.trim();
}
