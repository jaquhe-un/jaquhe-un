// Ilustraciones propias de la app, en SVG: pesan poco, se ven nítidas a cualquier tamaño y funcionan sin conexión.
// Cada dibujo ocupa 120 × 80. Los colores son las variables --d-… de css/app.css.
import { html } from './ui.js';

// ---------- Trazos ----------
const v = (f) => `var(--d-${f})`;
const r = (x, y, w, h, f, q = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${v(f)}"/>`;
const c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${v(f)}"/>`;
const p = (d, f) => `<path d="${d}" fill="${v(f)}"/>`;
const l = (d, f = 'metal', w = 3) => `<path d="${d}" fill="none" stroke="${v(f)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const t = (x, y, s, z = 11, f = 'blanco') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="600" text-anchor="middle" fill="${v(f)}">${s}</text>`;
const g = (x, y, e, s, a = 0) => `<g transform="translate(${x} ${y}) scale(${e}) rotate(${a} 60 40)">${s}</g>`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rayo = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})">${p('M9 0 0 15h7l-3 13L16 10H8z', 'amarillo')}</g>`;

// ---------- Componentes ----------
const eje = (cuerpo, bandas, y = 40) => l(`M6 ${y}h108`) + r(26, y - 14, 20, 28, cuerpo, 9) + r(74, y - 14, 20, 28, cuerpo, 9) + r(34, y - 11, 52, 22, cuerpo, 2)
  + bandas.map((b, i) => r(i === bandas.length - 1 ? 80 : 33 + i * 12, i && i < bandas.length - 1 ? y - 11 : y - 14, 6, i && i < bandas.length - 1 ? 22 : 28, b, 0)).join('') + r(32, y - 9, 56, 3, 'brillo', 1);
const resistor = (...b) => eje('crema', b.length ? b : ['cafe', 'negro', 'rojo', 'oro']);
const smd = (s) => r(12, 20, 20, 40, 'metal') + r(88, 20, 20, 40, 'metal') + r(24, 16, 72, 48, 'negro', 3) + r(24, 16, 72, 5, 'brillo', 3) + t(60, 48, s, 22);
const electrolitico = (f = 'azul', s = '470 µF') => l('M51 58v18M69 58v13') + r(38, 8, 44, 54, f, 6) + r(68, 12, 9, 50, 'blanco', 1) + l('M70.500 24h4M70.500 37h4M70.500 50h4', 'negro', 2) + p('M38 14a6 6 0 0 1 6-6h32a6 6 0 0 1 6 6z', 'metal') + `<text transform="translate(56 58) rotate(-90)" font-size="9.500" font-weight="600" fill="${v('blanco')}">${s}</text>`;
const ceramico = (s = '104') => l('M50 48 47 76M70 48l3 28') + c(60, 30, 24, 'naranja') + p('M40 17a24 24 0 0 1 40 0a30 30 0 0 0-40 0', 'brillo') + t(60, 35, s, 14, 'negro');
const led = (f = 'rojo') => l('M52 50v26M68 50v19') + p('M42 46V28a18 18 0 0 1 36 0v18z', f) + r(38, 44, 44, 8, f) + r(38, 44, 44, 8, 'sombra') + p('M47 40V29a13 13 0 0 1 8-12v23z', 'brillo') + l('M28 12l6 5M92 12l-6 5M22 30h7M98 30h-7', f, 3);
const diodo = (f = 'negro', b = 'metal') => l('M6 40h108') + r(32, 26, 56, 28, f, 5) + r(74, 26, 8, 28, b, 0) + r(36, 29, 48, 4, 'brillo', 1);
const to220 = (s) => l('M46 50v26M60 50v26M74 50v26') + r(36, 4, 48, 24, 'metal', 3) + c(60, 14, 6, 'fondo') + r(34, 22, 52, 32, 'negro', 3) + r(34, 22, 52, 4, 'brillo', 2) + t(60, 43, s, 12);
const to92 = (s) => l('M48 46 44 76M60 46v30M72 46l4 30') + p('M38 48V20q0-8 8-8h28q8 0 8 8v28z', 'negro') + p('M38 22V20q0-8 8-8h28q8 0 8 8v2z', 'brillo') + t(60, 36, s, 11);
const dip = (n = 8, s = '') => { const h = n / 2, w = Math.max(48, Math.min(100, h * 11 + 6)), x = 60 - w / 2, d = (w - 10) / h; return rep(h, (i) => r(x + 5 + d * i + d / 2 - 2, 12, 4, 56, 'metal', 1)) + r(x, 20, w, 40, 'negro', 3) + r(x, 20, w, 4, 'brillo', 2) + p(`M${x} 34a6 6 0 0 1 0 12z`, 'gris') + c(x + 9, 53, 2.5, 'gris') + t(62, 45, s, w < 60 ? 10 : 12); };
const pila = (x = 14, w = 92) => r(x + w - 4, 31, 9, 18, 'metal') + r(x, 22, w, 36, 'negro', 5) + p(`M${x + w * 0.62} 22h${w * 0.38 - 5}a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5h-${w * 0.38 - 5}z`, 'cobre') + r(x + 3, 26, w - 6, 5, 'brillo') + l(`M${x + 12} 40h10M${x + w - 20} 40h10m-5-5v10`, 'blanco', 3);
const moneda = () => c(60, 44, 32, 'gris') + c(60, 40, 32, 'metal') + c(60, 40, 26, 'plata') + t(60, 38, 'CR2032', 10, 'negro') + t(60, 53, '+ 3 V', 10, 'negro');
const bobinaD = () => l('M8 40h18M94 40h18', 'cobre', 4) + r(22, 24, 76, 32, 'gris', 8) + rep(9, (i) => l(`M${28 + i * 8} 58q-6-18 0-36`, i % 2 ? 'cobre' : 'oro', 6));
const toroide = () => l('M42 60v16M78 60v16', 'cobre', 4) + c(60, 38, 30, 'gris') + rep(14, (i) => { const a = (i / 14) * 6.283; return l(`M${60 + 12 * Math.cos(a)} ${38 + 12 * Math.sin(a)}L${60 + 32 * Math.cos(a)} ${38 + 32 * Math.sin(a)}`, 'cobre', 5); }) + c(60, 38, 11, 'fondo');
const termometro = (s = '100 Ω') => l('M22 66 66 22', 'metal', 9) + l('M66 22 82 8', 'cafe', 10) + l('M82 8q12-6 20 4', 'rojo', 3) + r(56, 42, 56, 28, 'negro', 5) + r(60, 46, 48, 20, 'pantalla', 3) + t(84, 61, s, 13, 'verde');

// ---------- Instrumentos y pantallas ----------
const pantalla = (d, f = 'verde', extra = '') => r(10, 6, 100, 68, 'gris', 7) + r(16, 12, 88, 56, 'pantalla', 3) + l('M16 40h88M38 12v56M60 12v56M82 12v56M16 26h88M16 54h88', 'reja', 1) + l(d, f, 3) + extra;
const SENO = 'M18 40q10.500-40 21 0t21 0 21 0 21 0';
const CUADRADA = 'M18 54h12V26h18v28h18V26h18v28h16';
const multimetro = (s = '12.06') => l('M46 70q-4 8-24 5M74 70q6 8 26 4', 'negro', 3) + l('M22 75l-9-14', 'negro', 5) + l('M100 74l8-14', 'rojo', 5) + r(36, 2, 48, 72, 'amarillo', 8) + r(40, 6, 40, 64, 'negro', 5) + r(44, 10, 32, 17, 'lcd', 2) + t(60, 23, s, 12, 'negro') + c(60, 44, 11, 'gris') + l('M60 44l5-7', 'blanco', 3) + c(48, 63, 3, 'negro') + c(60, 63, 3, 'gris') + c(72, 63, 3, 'rojo');
const osciloscopio = (d = SENO, f = 'amarillo') => r(6, 8, 108, 62, 'gris', 7) + r(12, 14, 68, 50, 'pantalla', 3) + l('M12 39h68M29 14v50M46 14v50M63 14v50', 'reja', 1) + `<g transform="translate(-1 8) scale(.78)">${l(d, f, 3.5)}</g>` + c(92, 24, 6, 'negro') + c(105, 24, 4, 'azul') + r(86, 36, 22, 5, 'negro') + r(86, 45, 22, 5, 'negro') + c(91, 60, 4, 'amarillo') + c(104, 60, 4, 'turquesa') + r(18, 70, 14, 5, 'negro') + r(88, 70, 14, 5, 'negro');
const fuenteLab = () => r(10, 10, 100, 58, 'gris', 6) + r(17, 17, 52, 26, 'pantalla', 3) + t(43, 29, '12.00 V', 11, 'rojo') + t(43, 40, '0.300 A', 10, 'verde') + c(84, 30, 9, 'negro') + l('M84 30l4-5', 'blanco', 2.5) + c(101, 30, 5, 'negro') + c(30, 56, 6, 'negro') + c(50, 56, 6, 'rojo') + r(74, 50, 26, 11, 'negro', 3) + r(76, 52, 11, 7, 'verde', 2) + r(18, 68, 14, 5, 'negro') + r(88, 68, 14, 5, 'negro');
const generador = () => osciloscopio(CUADRADA, 'turquesa');
const lupa = () => g(0, 0, 1, placa()) + c(74, 36, 23, 'metal') + c(74, 36, 18, 'pantalla') + r(66, 29, 16, 14, 'negro') + l('M63 32h3M63 40h3M82 32h3M82 40h3', 'oro', 2) + p('M62 26a16 16 0 0 1 16-6a22 22 0 0 0-14 12z', 'brillo') + l('M91 53l16 17', 'cafe', 8);

// ---------- Tarjetas ----------
const patas = (x, y, n, d = 5, f = 'oro') => rep(n, (i) => r(x + i * d, y, 3, 3, f, 0));
const placa = (f = 'pcb') => r(8, 10, 104, 60, f, 4) + l('M20 22h20l8 8v12M100 58H82l-8-8M20 58h14l8-8M98 22v14l-8 6', 'pista', 2) + c(14, 16, 3, 'oro') + c(106, 16, 3, 'oro') + c(14, 64, 3, 'oro') + c(106, 64, 3, 'oro') + r(44, 30, 30, 22, 'negro') + rep(5, (i) => r(46 + i * 5.500, 27, 3, 3, 'metal', 0) + r(46 + i * 5.500, 52, 3, 3, 'metal', 0)) + c(90, 26, 8, 'azul') + c(90, 26, 5, 'metal') + r(18, 36, 14, 7, 'crema') + r(84, 50, 12, 6, 'naranja');
const uno = () => r(12, 8, 100, 64, 'turquesaO', 5) + r(4, 16, 24, 20, 'metal') + r(6, 52, 22, 14, 'negro') + r(42, 10, 66, 8, 'negro', 1) + patas(44, 12.500, 13, 4.900) + r(54, 62, 54, 8, 'negro', 1) + patas(56, 64.500, 10, 5.100) + r(50, 40, 52, 14, 'negro') + rep(9, (i) => r(53 + i * 5.300, 37, 3, 20, 'metal', 0)) + r(50, 40, 52, 14, 'negro') + c(38, 28, 3, 'verde') + t(76, 33, 'UNO', 12);
const raspberry = () => r(6, 8, 108, 64, 'pcb', 6) + r(14, 11, 70, 11, 'negro', 1) + patas(16, 13, 13, 5.200) + patas(16, 17.500, 13, 5.200) + r(34, 32, 24, 24, 'metal') + r(64, 34, 14, 18, 'negro') + r(94, 12, 22, 17, 'metal') + r(94, 32, 22, 15, 'metal') + r(94, 50, 22, 17, 'metal') + r(97, 34, 19, 4, 'azul') + r(97, 41, 19, 4, 'azul') + r(16, 66, 11, 8, 'metal') + r(38, 65, 14, 9, 'negro') + c(22, 40, 3, 'rojo') + c(22, 50, 3, 'verde');
const beagle = () => r(8, 8, 104, 64, 'negro', 10) + r(26, 11, 66, 9, 'gris', 1) + r(26, 60, 66, 9, 'gris', 1) + patas(28, 12.500, 13, 4.900) + patas(28, 16, 13, 4.900) + patas(28, 61.500, 13, 4.900) + patas(28, 65, 13, 4.900) + r(48, 28, 26, 24, 'gris') + r(4, 28, 20, 22, 'metal') + r(86, 30, 16, 14, 'metal') + c(34, 30, 2.500, 'azul') + c(34, 37, 2.500, 'azul') + c(34, 44, 2.500, 'azul');
const lcd = () => r(6, 10, 108, 60, 'pcb', 4) + patas(20, 13, 16, 5) + r(12, 22, 96, 40, 'negro', 3) + r(18, 28, 84, 28, 'azul') + `<text x="22" y="40" font-size="11" font-family="PlexMono, monospace" fill="${v('blanco')}">Hola</text><text x="22" y="52" font-size="11" font-family="PlexMono, monospace" fill="${v('blanco')}">V = 5.02 V</text>`;
const ranura = (f, corte) => r(4, 48, 112, 20, f, 3) + r(10, 54, 100, 8, 'negro', 1) + r(corte, 52, 5, 12, f, 0) + p('M22 6h84v46H22z', 'pcb') + r(36, 14, 26, 20, 'negro') + r(72, 16, 22, 6, 'metal') + r(72, 26, 14, 6, 'crema') + rep(16, (i) => r(24 + i * 5, 45, 3, 8, 'oro', 0));

// ---------- Conectores, vistos de frente ----------
const dsub = (filas, f = 'azulO') => { const m = Math.max(...filas), s = Math.min(14, 72 / m); return c(7, 40, 5, 'metal') + c(113, 40, 5, 'metal') + p('M20 16h80q6 0 5 6l-6 36q-1 6-7 6H28q-6 0-7-6l-6-36q-1-6 5-6z', 'metal') + p('M23 21h74q3 0 2.500 3l-5 32q-.5 3-3.500 3H29q-3 0-3.500-3l-5-32q-.5-3 2.500-3z', f) + filas.map((n, j) => rep(n, (i) => c(60 + (i - (n - 1) / 2) * s, 40 + (j - (filas.length - 1) / 2) * (filas.length > 2 ? 11 : 15), m > 9 ? 1.900 : 3, 'fondo'))).join(''); };
const din = (pines, mini) => c(60, 40, 35, 'metal') + c(60, 40, 29, 'negro') + pines.map(([x, y]) => c(60 + x, 40 + y, mini ? 3.500 : 4, 'oro')).join('') + (mini ? r(56, 38, 8, 14, 'gris', 1) : '') + r(55, 7, 10, 8, 'metal', 1);
const DIN5 = [[-19, 2], [-13.400, 15.400], [0, 21], [13.400, 15.400], [19, 2]];
const MINI6 = [[-16, -12], [16, -12], [-19, 4], [19, 4], [-9, 19], [9, 19]];
const xlr = () => c(60, 40, 34, 'metal') + c(60, 40, 28, 'negro') + c(48, 34, 5, 'metal') + c(72, 34, 5, 'metal') + c(60, 54, 5, 'metal') + r(54, 8, 12, 9, 'gris');
const rca = () => ['amarillo', 'blanco', 'rojo'].map((f, i) => c(24 + i * 36, 40, 16, f) + c(24 + i * 36, 40, 10, 'negro') + c(24 + i * 36, 40, 7, 'metal') + c(24 + i * 36, 40, 2.500, 'fondo')).join('');
const plug = () => r(2, 33, 14, 14, 'negro', 4) + r(14, 26, 34, 28, 'negro', 6) + r(46, 33, 58, 14, 'oro', 1) + r(62, 33, 4, 14, 'negro', 0) + r(76, 33, 4, 14, 'negro', 0) + r(90, 33, 4, 14, 'negro', 0) + p('M104 34h4q9 6 0 12h-4z', 'oro') + r(18, 30, 26, 4, 'brillo');
const rj = (n, f = 'gris') => r(22, 8, 76, 64, f, 5) + p('M30 16h60v36H74v10H46V52H30z', 'fondo') + rep(n, (i) => r(60 + (i - (n - 1) / 2) * (n > 6 ? 6.500 : 8) - 1.500, 18, 3, 16, 'oro', 0)) + c(29, 65, 2.500, 'verde') + c(91, 65, 2.500, 'amarillo');
const usbA = (f = 'azul') => r(12, 18, 96, 44, 'metal', 3) + r(18, 24, 84, 32, 'fondo', 1) + r(22, 26, 76, 13, f, 1) + rep(4, (i) => r(29 + i * 18, 33, 9, 5, 'oro', 0));
const usbC = () => r(12, 22, 96, 36, 'metal', 18) + r(18, 28, 84, 24, 'fondo', 12) + r(28, 36, 64, 8, 'negro', 3) + rep(12, (i) => r(31 + i * 5, 34, 3, 3, 'oro', 0) + r(31 + i * 5, 43, 3, 3, 'oro', 0));
const hdmi = () => p('M10 20h100v24L96 60H24L10 44z', 'metal') + p('M17 26h86v16L92 54H28L17 42z', 'fondo') + r(26, 34, 68, 8, 'negro') + rep(10, (i) => r(29 + i * 6.400, 31, 3, 3, 'oro', 0)) + rep(9, (i) => r(32 + i * 6.400, 42, 3, 3, 'oro', 0));
const displayport = () => p('M10 20h100v40H26L10 44z', 'metal') + p('M17 26h86v28H29L17 42z', 'fondo') + r(26, 35, 68, 8, 'negro') + rep(10, (i) => r(29 + i * 6.400, 32, 3, 3, 'oro', 0) + r(32 + i * 6.200, 43, 3, 3, 'oro', 0));
const dvi = () => c(7, 40, 5, 'metal') + c(113, 40, 5, 'metal') + r(14, 14, 92, 52, 'metal', 5) + r(19, 19, 82, 42, 'blanco', 3) + rep(24, (i) => r(24 + (i % 8) * 6.500, 26 + Math.floor(i / 8) * 11, 4, 4, 'fondo', 0)) + r(80, 38, 17, 3, 'fondo', 0) + [[81, 29], [92, 29], [81, 46], [92, 46]].map(([x, y]) => r(x, y, 4, 4, 'fondo', 0)).join('');
const scart = () => p('M6 24h108v22L98 60H6z', 'metal') + p('M12 30h96v14L95 54H12z', 'negro') + rep(10, (i) => r(18 + i * 8, 34, 3, 7, 'oro', 0)) + rep(10, (i) => r(22 + i * 7.600, 44, 3, 7, 'oro', 0));
const tira = (n, m, f = 'negro') => { const s = Math.min(14, 100 / n), w = n * s + 8, h = m * 14 + 10; return r(60 - w / 2, 40 - h / 2, w, h, f, 3) + rep(n * m, (i) => { const x = 60 - w / 2 + 4 + s * ((i % n) + 0.5), y = 40 - h / 2 + 5 + 14 * (Math.floor(i / n) + 0.5); return r(x - s * 0.28, y - s * 0.28, s * 0.56, s * 0.56, 'oro', 0); }); };
const caja = (n) => { const w = n * 14 + 12; return p(`M${60 - w / 2} 16h${w}v50H70v-7H50v7H${60 - w / 2}z`, 'gris') + r(66 - w / 2, 22, w - 12, 32, 'fondo') + rep(n * 2, (i) => r(60 - (n * 14) / 2 + 4 + 14 * (i % n), 27 + 14 * Math.floor(i / n), 6, 6, 'oro', 0)); };
const atx = () => { const f = ['naranja', 'naranja', 'negro', 'rojo', 'negro', 'rojo', 'negro', 'plata', 'violeta', 'amarillo', 'amarillo', 'naranja', 'naranja', 'azul', 'negro', 'verde', 'negro', 'negro', 'negro', 'blanco', 'rojo', 'rojo', 'rojo', 'negro']; return r(48, 10, 24, 10, 'plata') + r(6, 18, 108, 44, 'plata', 3) + f.map((x, i) => r(9 + (i % 12) * 8.600, i < 12 ? 23 : 41, 7, 15, 'gris', 1) + r(10.500 + (i % 12) * 8.600, i < 12 ? 26 : 44, 4, 9, x, 1)).join(''); };
const sata = () => p('M8 26h66v28H8z', 'negro') + p('M14 34h54v14h-6v-8H14z', 'fondo') + rep(7, (i) => r(17 + i * 6, 35, 3, 5, 'oro', 0)) + p('M80 26h32v28H80z', 'rojo') + l('M96 54v20', 'rojo', 14) + r(84, 34, 24, 6, 'fondo');
const sd = () => p('M34 6h42l14 14v54H34z', 'azulO') + rep(8, (i) => r(38 + i * 5.500 + (i > 6 ? 1 : 0), 10 + (i > 6 ? 8 : 0), 4, 12, 'oro', 1)) + r(40, 34, 44, 30, 'azul', 3) + t(62, 53, '32 GB', 12) + r(31, 30, 3, 10, 'plata', 1);
const sim = () => p('M20 12h66l14 14v42H20z', 'plata') + r(38, 24, 44, 32, 'oro', 5) + l('M38 35h14M38 45h14M68 35h14M68 45h14M52 24v32M68 24v32M52 40h16', 'cobreO', 1.500);
const lightning = () => r(2, 34, 24, 12, 'blanco', 5) + r(22, 22, 36, 36, 'blanco', 7) + r(56, 28, 46, 24, 'metal', 8) + rep(8, (i) => r(63 + i * 4.500, 33, 2.600, 14, 'oro', 1));
const ancho30 = (f) => r(2, 28, 116, 24, f, 6) + r(8, 34, 104, 12, 'fondo', 2) + rep(30, (i) => r(11 + i * 3.300, 37, 1.800, 6, 'oro', 0));
const obd = () => p('M12 16h96q5 0 4 6l-7 36q-1 6-6 6H21q-5 0-6-6L8 22q-1-6 4-6z', 'gris') + p('M19 23h82l-6 34H25z', 'fondo') + r(24, 38, 72, 4, 'gris') + rep(8, (i) => r(27 + i * 8.500, 28, 5, 7, 'oro', 0) + r(28 + i * 8, 46, 5, 7, 'oro', 0));
const isoRadio = () => ['negro', 'cafe'].map((f, j) => r(8, 8 + j * 34, 104, 30, f, 3) + rep(8, (i) => r(17 + (i % 4) * 24, 12 + j * 34 + Math.floor(i / 4) * 12, 14, 8, 'oro', 1))).join('');
const remolque = () => c(60, 40, 35, 'negro') + c(60, 40, 29, 'gris') + rep(6, (i) => { const a = (i / 6) * 6.283 - 1.570; return c(60 + 19 * Math.cos(a), 40 + 19 * Math.sin(a), 4.500, ['amarillo', 'azul', 'blanco', 'verde', 'cafe', 'rojo'][i]); }) + c(60, 40, 4.500, 'negro') + r(53, 4, 14, 7, 'negro');

// ---------- Cables, tomas y protección ----------
const cable = (colores, f = 'gris') => r(2, 24, 52, 32, f, 6) + r(2, 28, 50, 5, 'brillo') + colores.map((x, i) => { const y = 40 + (i - (colores.length - 1) / 2) * (66 / colores.length); return l(`M52 40q14 0 26 ${y - 40}h24`, x, 6) + l(`M102 ${y}h12`, 'cobre', 3); }).join('');
const toma = (d) => r(26, 4, 68, 72, 'blanco', 8) + r(32, 10, 56, 60, 'plata', 6) + d;
const tomaB = () => toma(r(45, 26, 5, 18, 'negro', 0) + r(70, 28, 5, 14, 'negro', 0) + p('M54 50h12v6a6 6 0 0 1-12 0z', 'negro'));
const nema = () => toma(c(60, 40, 25, 'negro') + l('M46 32v14M74 32v14', 'metal', 5) + l('M60 22v9l6 0', 'metal', 5) + c(60, 56, 4.500, 'verde'));
const iec = () => p('M22 14h76v34L84 66H36L22 48z', 'negro') + p('M30 21h60v24L80 59H40L30 45z', 'gris') + r(40, 38, 6, 14, 'metal', 1) + r(57, 27, 6, 14, 'metal', 1) + r(74, 38, 6, 14, 'metal', 1);
const fusibleAuto = () => r(34, 44, 13, 30, 'metal', 1) + r(73, 44, 13, 30, 'metal', 1) + p('M26 10h68v32H84v8H36v-8H26z', 'azul') + r(26, 10, 68, 6, 'brillo') + l('M42 48v-6h36v6', 'metal', 2.500) + t(60, 34, '15', 16);
const fusible = () => r(8, 26, 24, 28, 'metal', 3) + r(88, 26, 24, 28, 'metal', 3) + r(30, 28, 60, 24, 'vidrio', 0) + l('M32 40q14-7 28 0t28 0', 'metal', 2) + ['cafe', 'negro', 'rojo'].map((f, i) => r(38 + i * 10, 28, 5, 24, f, 0)).join('') + r(72, 28, 9, 24, 'azul', 0);
const interruptor = () => r(20, 40, 80, 28, 'azul', 4) + r(26, 34, 68, 9, 'metal') + r(48, 26, 24, 10, 'metal') + l('M60 28 80 6', 'plata', 9) + l('M36 68v8M60 68v8M84 68v8', 'oro', 5);
const calibres = () => [[22, 18], [58, 13], [84, 9], [104, 6]].map(([x, q], i) => c(x, 40, q, ['rojo', 'negro', 'verde', 'blanco'][i]) + c(x, 40, q * 0.62, 'cobre') + c(x - q * 0.18, 40 - q * 0.18, q * 0.22, 'brillo')).join('');
const gota = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})">${p('M0-10Q9 1 7 6a7.500 7.500 0 0 1-14 0Q-9 1 0-10z', 'azul')}</g>`;
const proteccion = () => r(28, 28, 64, 44, 'gris', 6) + r(34, 34, 52, 32, 'plata', 3) + t(60, 55, 'IP67', 15, 'negro') + gota(24, 16) + gota(48, 14, 0.8) + gota(74, 16) + gota(98, 18, 0.9);
const termopar = () => l('M4 30h38M4 50h38', 'verde', 5) + l('M4 50h38', 'blanco', 5) + r(36, 18, 46, 44, 'verde', 5) + r(82, 25, 30, 7, 'metal', 1) + r(82, 47, 24, 10, 'metal', 1) + t(59, 47, 'K', 20);
const hoja = (d) => r(14, 4, 92, 72, 'blanco', 4) + d;
const antena = () => l('M60 74V34M42 74l18-40 18 40M50 58h20', 'metal', 3.500) + c(60, 30, 5, 'rojo') + l('M44 16a22 22 0 0 0 0 28M76 16a22 22 0 0 1 0 28', 'naranja', 3.500) + l('M32 8a36 36 0 0 0 0 44M88 8a36 36 0 0 1 0 44', 'amarillo', 3.500);
const terminal = () => r(8, 8, 104, 64, 'gris', 6) + r(13, 18, 94, 49, 'pantalla', 3) + c(16, 13, 2, 'rojo') + c(23, 13, 2, 'amarillo') + c(30, 13, 2, 'verde') + t(60, 40, 'A = 65', 16, 'verde') + t(60, 58, '0x41', 13, 'turquesa');
const compuerta = () => l('M8 28h26M8 52h26M90 40h22', 'metal', 4) + p('M30 12h28a28 28 0 0 1 0 56H30z', 'violeta') + p('M30 12h28a28 28 0 0 1 24 14H30z', 'brillo') + t(54, 45, 'AND', 14);
const fichas3 = (a, b, d) => [[a, 'azul'], [b, 'naranja'], [d, 'violeta']].map(([s, f], i) => r(6 + i * 37, 20, 34, 40, f, 6) + r(6 + i * 37, 20, 34, 7, 'brillo', 4) + t(23 + i * 37, 48, s, 20)).join('');

// ---------- Equipos y escenas ----------
const televisor = () => r(12, 6, 96, 56, 'negro', 5) + r(17, 11, 86, 44, 'azulO', 2) + p('M17 55l24-24 16 14 14-10 32 20z', 'turquesaO') + c(84, 24, 7, 'amarillo') + r(48, 62, 24, 6, 'gris') + r(36, 68, 48, 5, 'gris') + c(100, 58.500, 1.500, 'rojo');
const parlante = () => r(30, 4, 60, 72, 'cafe', 5) + r(34, 8, 52, 64, 'negro', 3) + c(60, 23, 9, 'gris') + c(60, 23, 4, 'plata') + c(60, 50, 18, 'gris') + c(60, 50, 13, 'negro') + c(60, 50, 6, 'plata') + l('M100 28q7 12 0 24M108 20q12 20 0 40M20 28q-7 12 0 24M12 20q-12 20 0 40', 'naranja', 3);
const licuadora = () => p('M38 6h40l-5 42H43z', 'vidrio') + p('M40.500 26h35L73 48H43z', 'rojo') + l('M78 12h12v22H76', 'plata', 4) + r(36, 2, 44, 6, 'negro') + p('M40 48h36l6 26H34z', 'blanco') + c(58, 62, 6, 'negro') + l('M58 62l3-3', 'blanco', 2) + c(72, 66, 2, 'verde');
const portatil = () => r(24, 8, 72, 48, 'gris', 4) + r(29, 13, 62, 38, 'pantalla') + l('M36 24h20M36 32h32M36 40h14', 'turquesa', 3) + p('M14 58h92l8 10q0 4-5 4H11q-5 0-5-4z', 'plata') + r(48, 61, 24, 5, 'gris') + r(74, 36, 12, 9, 'verde', 1);
const libro = (f = 'azul') => p('M60 18Q38 6 12 14v50q26-8 48 4z', 'blanco') + p('M60 18q22-12 48-4v50q-26-8-48 4z', 'plata') + l('M22 26q16-3 28 3M22 37q16-3 28 3M22 48q16-3 28 3M98 26q-16-3-28 3M98 37q-16-3-28 3', f, 3) + p('M84 10h12v26l-6-6-6 6z', 'rojo');
const birrete = () => p('M60 12 112 34 60 56 8 34z', 'azul') + p('M60 12 112 34 60 40 8 34z', 'brillo') + p('M30 46v16q30 14 60 0V46L60 58z', 'azulO') + l('M60 34 98 42v20', 'amarillo', 3) + c(98, 65, 5, 'amarillo');
const planos = () => r(10, 12, 100, 56, 'azulO', 3) + l('M10 26h100M10 40h100M10 54h100M35 12v56M60 12v56M85 12v56', 'reja', 1) + l('M22 40h12l4-9 8 18 8-18 8 18 4-9h14M80 40v14M72 54h16M76 60h8', 'blanco', 2.500) + g(66, 2, 0.45, l('M18 70 92 12', 'amarillo', 13) + p('M8 80l6-16 10 10z', 'crema'));
const maletin = () => l('M44 22v-8h32v8', 'metal', 5) + r(12, 22, 96, 50, 'rojo', 6) + r(12, 22, 96, 8, 'brillo', 6) + r(12, 42, 96, 5, 'sombra', 0) + r(52, 38, 16, 13, 'amarillo', 2);
const tienda = () => r(16, 32, 88, 42, 'crema', 2) + r(24, 42, 34, 22, 'azul', 1) + r(68, 42, 24, 32, 'cafe', 1) + c(87, 59, 2, 'oro') + rep(6, (i) => p(`M${10 + i * 16.700} 12h16.700v16a8.350 8.350 0 0 1-16.700 0z`, i % 2 ? 'blanco' : 'rojo')) + r(10, 8, 100, 6, 'gris') + r(29, 52, 7, 12, 'naranja', 1) + r(40, 48, 5, 16, 'verde', 1) + r(48, 55, 7, 9, 'amarillo', 1);
const envio = () => r(4, 20, 66, 42, 'naranja', 3) + p('M70 32h24l18 16v14H70z', 'azul') + p('M77 38h14l11 10H77z', 'vidrio') + c(28, 64, 9, 'negro') + c(28, 64, 4, 'metal') + c(90, 64, 9, 'negro') + c(90, 64, 4, 'metal') + r(26, 28, 22, 18, 'crema', 1) + r(34, 28, 6, 18, 'cafe', 0);
const nube = () => p('M32 64a20 20 0 0 1-2-39.800A28 28 0 0 1 83 22a21 21 0 0 1 7 42z', 'azul') + p('M30 24.200A28 28 0 0 1 83 22a34 34 0 0 0-53 2.200z', 'brillo') + l('M50 48v-16m-7 7 7-7 7 7M72 36v16m-7-7 7 7 7-7', 'blanco', 4);
const candado = () => l('M42 38V26a18 18 0 0 1 36 0v12', 'metal', 7) + r(30, 36, 60, 40, 'amarillo', 7) + r(30, 36, 60, 7, 'brillo', 6) + c(60, 54, 6, 'negro') + r(57.500, 55, 5, 12, 'negro', 1);
const chispa = () => c(60, 40, 33, 'violeta') + p('M60 14q4 22 26 26q-22 4-26 26q-4-22-26-26q22-4 26-26z', 'blanco') + p('M34 20a33 33 0 0 1 52 0a50 50 0 0 0-52 0z', 'brillo');
const solar = () => p('M22 18h76l14 42H8z', 'azulO') + l('M41 18 34 60M60 18v42M79 18l7 42M17 32h86M13 46h94', 'plata', 1.800) + r(56, 60, 8, 14, 'gris') + c(102, 12, 9, 'amarillo');
const herramientas = () => l('M20 70 58 32', 'rojo', 12) + l('M58 32 84 6', 'metal', 5) + l('M100 70 66 38', 'azul', 12) + p('M64 42 42 24Q34 26 28 18l8 0 4-6-4-8q12 0 14 12l20 20z', 'metal');
const motor = () => r(16, 20, 66, 42, 'azul', 6) + rep(6, (i) => r(26 + i * 9, 20, 3, 42, 'azulO', 0)) + r(78, 24, 10, 34, 'gris') + r(88, 37, 26, 8, 'metal') + r(36, 10, 24, 12, 'gris') + r(22, 62, 14, 8, 'gris') + r(62, 62, 14, 8, 'gris') + r(6, 28, 12, 26, 'gris', 4);
const torre = () => l('M46 76 56 6h8l10 70M50 50h20M53 30h14M48 62l22-12M72 62 50 50M52 42l15-12M68 42 53 30', 'metal', 2.500) + l('M30 24h60M36 40h48M30 24l24-8M90 24l-24-8', 'metal', 2.500) + l('M2 30q16 8 28 0M90 30q14 8 28 0M2 46q18 8 34 0M84 46q18 8 34 0', 'cobre', 2) + c(30, 27, 3, 'rojo') + c(90, 27, 3, 'rojo') + c(36, 43, 3, 'rojo') + c(84, 43, 3, 'rojo');
const atomo = () => `<g fill="none" stroke-width="3">${['azul', 'naranja', 'verde'].map((f, i) => `<ellipse cx="60" cy="40" rx="44" ry="15" transform="rotate(${i * 60} 60 40)" stroke="${v(f)}"/>`).join('')}</g>` + c(60, 40, 7, 'rojo') + c(104, 40, 4, 'azul') + c(38, 2.500, 4, 'naranja') + c(38, 77.500, 4, 'verde');
const formula = (s, f = 'azul') => r(12, 6, 96, 68, f, 7) + r(18, 12, 84, 56, 'pizarra', 3) + t(60, 50, s, 28) + r(78, 65, 16, 4, 'blanco', 1);
const codigo = () => terminalCon(l('M44 30 32 43l12 13M76 30l12 13-12 13M66 26 54 60', 'turquesa', 4));
const terminalCon = (d) => r(8, 6, 104, 68, 'gris', 6) + r(13, 16, 94, 53, 'pantalla', 3) + c(16, 11, 2, 'rojo') + c(23, 11, 2, 'amarillo') + c(30, 11, 2, 'verde') + d;
const engranaje = () => rep(8, (i) => `<g transform="rotate(${i * 45} 60 40)">${r(54, 4, 12, 16, 'metal')}</g>`) + c(60, 40, 27, 'metal') + c(60, 40, 18, 'plata') + c(60, 40, 9, 'fondo');
const matraz = () => p('M48 8h24v20l24 38q3 8-6 8H30q-9 0-6-8l24-38z', 'vidrio') + p('M38 46h44l12 20q3 6-4 6H30q-7 0-4-6z', 'verde') + r(44, 4, 32, 7, 'plata', 3) + c(54, 58, 4, 'brillo') + c(68, 64, 3, 'brillo') + c(64, 40, 3, 'verde');
const grafica = () => hoja(l('M26 14v50h70', 'negro', 3) + r(34, 44, 11, 18, 'azul', 1) + r(51, 32, 11, 30, 'naranja', 1) + r(68, 22, 11, 40, 'verde', 1) + l('M32 38 52 25 68 18 92 10', 'rojo', 3));
const regla = () => p('M16 70V12l74 58z', 'turquesa') + p('M30 58V38l26 20z', 'fondo') + l('M100 6 76 62M100 6l12 60', 'metal', 4) + c(100, 8, 5, 'metal');
const globo = () => c(60, 40, 32, 'azul') + p('M40 18q14-8 20 2t-8 14-16 12q-8-12 4-28zM70 38q14-4 20 4-4 20-20 26-2-10-6-16t6-14z', 'verde') + p('M34 22a32 32 0 0 1 52 0a48 48 0 0 0-52 0z', 'brillo');

const chico = (s, x, y, e = 0.5) => g(x, y, e, s);
const DIB = {
  // Calculadoras
  colores: () => resistor('amarillo', 'violeta', 'rojo', 'oro'), smd: () => smd('103'), inductor: () => eje('verde', ['cafe', 'negro', 'rojo', 'oro']), condensador: () => ceramico('104'),
  ohm: () => p('M60 6 108 74H12z', 'azul') + p('M60 6 84 40H36z', 'naranja') + r(58.500, 41, 3, 33, 'fondo', 0) + r(34, 39, 52, 3, 'fondo', 0) + t(60, 33, 'V', 17) + t(42, 64, 'I', 17) + t(78, 64, 'R', 17),
  divisor: () => chico(resistor(), 18, -4, 0.5) + chico(resistor('rojo', 'rojo', 'rojo', 'oro'), 18, 40, 0.5) + l('M75 16h20v44H75M95 38h15', 'azul') + c(95, 38, 4, 'amarillo') + l('M21 16H10M21 60H10', 'metal'),
  impedancia: () => pantalla(SENO, 'amarillo', l('M18 24q10.500 32 21 16t21-16 21 16 21 16', 'turquesa')), filtros: () => pantalla('M18 24h34q14 0 22 16l20 26', 'naranja', l('M66 14v52', 'blanco', 1)),
  rsp: () => chico(resistor(), 2, -2, 0.5) + chico(resistor('azul', 'gris', 'rojo', 'oro'), 58, -2, 0.5) + chico(resistor('verde', 'azul', 'cafe', 'oro'), 30, 24, 0.5) + chico(resistor('naranja', 'naranja', 'cafe', 'oro'), 30, 44, 0.5) + l('M33 44H18v20h15M87 44h15v20H87'),
  csp: () => chico(electrolitico('azul', ''), -6, 8, 0.8) + chico(electrolitico('violeta', ''), 30, 8, 0.8), razon: () => chico(resistor('cafe', 'negro', 'rojo', 'oro'), -4, 0, 0.5) + chico(resistor('cafe', 'negro', 'naranja', 'oro'), 64, 0, 0.5) + t(60, 68, '1 : 10', 22, 'amarillo'),
  carga: () => pantalla('M18 66q8-46 40-48t44-2', 'verde', l('M38 12v56', 'amarillo', 1.500)), yd: () => l('M30 40V14M30 40 10 62M30 40l20 22', 'naranja', 5) + p('M88 14 114 62H62zM88 28 74 55h28z', 'azul').replace('/>', ' fill-rule="evenodd"/>') + c(30, 40, 5, 'amarillo'),
  rms: () => pantalla(SENO, 'amarillo', l('M18 27h84', 'rojo', 2)), potencia: () => p('M14 66h84V14z', 'azulO') + l('M14 66h84', 'verde', 5) + l('M98 66V14', 'naranja', 5) + l('M14 66 98 14', 'amarillo', 5) + t(58, 60, 'P', 14) + t(109, 44, 'Q', 14) + t(46, 34, 'S', 14),
  led: () => led(), zener: () => diodo('naranja', 'negro'), lm317: () => to220('LM317'), opamp: () => l('M8 26h28M8 54h28M88 40h24', 'metal', 4) + p('M32 8v64l62-32z', 'azul') + p('M32 8v14l56 18 6 0z', 'brillo') + l('M40 26h10M40 54h10M45 49v10', 'blanco', 3), ne555: () => dip(8, 'NE555'),
  disipacion: () => rep(7, (i) => r(16 + i * 13.500, 6, 7, 36, 'gris')) + r(12, 36, 96, 10, 'gris') + r(44, 46, 32, 14, 'negro') + l('M50 60v14M60 60v14M70 60v14') + l('M8 30q-6-7 0-13M112 30q6-7 0-13', 'rojo'),
  bjt: () => chico(to92('BC547'), -22, -2, 1.02) + l('M66 40h14M80 22v36M80 32l22-14V6M80 48l22 14v12', 'azul', 4) + p('M102 62l-11-1 6-9z', 'azul'), mosfet: () => chico(to220('IRFZ44'), -22, 0, 1) + l('M68 54h12M80 22v36M88 20v10M88 35v10M88 50v10M88 25h18V6M88 55h18v19M88 40h18v15', 'turquesa', 3.500) + p('M89 40l9-5v10z', 'turquesa'),
  caida: () => l('M10 26h100', 'rojo', 6) + l('M10 40h100', 'negro', 6) + r(2, 14, 18, 40, 'gris') + r(98, 14, 20, 40, 'gris') + c(108, 27, 5, 'amarillo') + t(22, 72, '120 V', 12, 'verde') + t(98, 72, '116 V', 12, 'naranja'),
  pcb: () => placa(), bobina: () => bobinaD(), bateria: () => pila(), rtd: () => termometro('109.7'), db: () => rep(9, (i) => r(12 + i * 11, 62 - i * 6, 8, 10 + i * 6, i > 6 ? 'rojo' : i > 4 ? 'amarillo' : 'verde', 1)),
  rango: () => p('M10 62a50 50 0 0 1 100 0z', 'gris') + l('M20 60a40 40 0 0 1 24-36', 'verde', 7) + l('M50 21.500a40 40 0 0 1 22 .5', 'amarillo', 7) + l('M78 24.500a40 40 0 0 1 22 35', 'rojo', 7) + l('M60 60 80 34', 'blanco', 4) + c(60, 60, 6, 'blanco'), frecuencia: () => pantalla(CUADRADA, 'turquesa'), adc: () => pantalla('M18 60h14V48h14V34h14V22h20v12h12v14h10', 'turquesa', l('M18 64Q50 0 76 20t26 34', 'amarillo', 1.500)),
  // Pines
  usb: usbC, serial: () => dsub([5, 4]), paralelo: () => dsub([13, 12], 'violeta'), firewire: () => p('M22 14h76v38L84 66H36L22 52z', 'metal') + p('M30 21h60v28L80 58H40L30 49z', 'fondo') + r(42, 34, 36, 10, 'negro') + rep(3, (i) => r(46 + i * 11, 30, 6, 4, 'oro', 0) + r(46 + i * 11, 44, 6, 4, 'oro', 0)), ps2: () => din(MINI6, true).replace(v('negro'), v('violeta')), juego: () => dsub([8, 7], 'amarillo'),
  atx, internos: () => tira(5, 2), pci: () => ranura('blanco', 82), pcie: () => ranura('azul', 44), gpib: () => p('M10 22h100l-7 38H17z', 'metal') + p('M18 28h84l-5 26H23z', 'azulO') + r(26, 37, 68, 8, 'fondo') + rep(12, (i) => r(28 + i * 5.500, 34, 3, 3, 'oro', 0) + r(28 + i * 5.500, 45, 3, 3, 'oro', 0)),
  hdmi, displayport, dvi, vga: () => dsub([5, 5, 5], 'azul'), scart, svideo: () => din([[-13, -10], [13, -10], [-17, 8], [17, 8]], true), rca, jack: plug, xlr, din: () => din(DIN5), midi: () => din(DIN5) + t(60, 38, 'MIDI', 10),
  ethernet: () => rj(8), poe: () => rj(8, 'azulO') + rayo(78, 40, 1.300), rj: () => rj(4, 'crema'), pares25: () => cable(['azul', 'naranja', 'verde', 'cafe', 'plata', 'blanco', 'rojo'], 'gris'), fibra: () => cable(['azul', 'naranja', 'verde', 'cafe', 'plata'], 'amarillo').replaceAll(v('cobre'), v('vidrio')),
  sata, sd, sim, lightning, apple30: () => ancho30('blanco'), pdmi: () => ancho30('gris'), obd, iso: isoRadio, remolque,
  uno, arduinos: () => r(8, 20, 104, 40, 'azulO', 3) + patas(18, 23, 15, 6) + patas(18, 54, 15, 6) + r(4, 32, 16, 16, 'metal') + r(50, 30, 20, 20, 'negro') + c(86, 40, 4, 'plata') + c(100, 36, 2.500, 'verde') + c(100, 44, 2.500, 'rojo'), raspberry, beaglebone: beagle, lcd, isp: () => caja(3), jtag: () => caja(7),
  analogos: () => dip(8, 'LM358'), temporizadores: () => dip(14, 'NE556'), potenciaci: () => dip(16, 'ULN2003A'), digitalesci: () => dip(18, 'ATmega328P'), reguladores: () => to220('7805'), transistores: () => to92('2N2222'), serie7400: () => dip(14, 'SN7400N'), serie4000: () => dip(16, 'CD4017'),
  // Recursos
  resistencias: () => chico(resistor('cafe', 'negro', 'cafe', 'oro'), 24, -8, 0.6) + chico(resistor('rojo', 'violeta', 'naranja', 'oro'), 24, 16, 0.6) + chico(resistor('verde', 'azul', 'amarillo', 'oro'), 24, 40, 0.6), condensadores: () => chico(electrolitico('azulO', '100 µF'), -26, 0, 1) + chico(ceramico('22'), 40, 22, 0.7), marcado: () => ceramico('104K'), smdtam: () => chico(smd('472'), 0, 6, 0.55) + chico(smd('10'), 64, 14, 0.4) + chico(smd(''), 40, 50, 0.3), r78xx: () => to220('7812'), pt100: () => termometro('138.5'), interruptores: interruptor, usbspec: () => usbA(),
  awg: calibres, ampacidad: () => cable(['negro', 'blanco', 'verde'], 'amarillo') + rayo(18, 26, 1), resistividad: () => p('M14 44 30 22h70L84 44z', 'oro') + p('M14 44h70v20H14z', 'cobre') + p('M84 44l16-22v20L84 64z', 'cobreO') + t(49, 59, 'Cu', 14), ip: proteccion, fusauto: fusibleAuto, fusibles: fusible, din47100: () => cable(['blanco', 'cafe', 'verde', 'amarillo', 'plata', 'violeta'], 'negro'), termopares: termopar,
  simbolos: () => hoja(l('M22 26h12l3-7 6 14 6-14 6 14 6-14 6 14 3-7h28M22 56h22M44 46v20l16-10zM60 46v20M60 56h38', 'negro', 2.500)), siglas: () => fichas3('V', 'A', 'Ω'), prefijos: () => fichas3('µ', 'm', 'k'), dbtabla: () => DIB.db(), radio: antena, compuertas: compuerta, ascii: terminal, enchufes: tomaB, nema, iec, baterias: () => chico(pila(), 8, 0, 0.62) + chico(pila(10, 100), 26, 24, 0.75) + chico(pila(30, 50), -14, 42, 0.5), boton: moneda,
  // Equipos, instrumentos y apartados
  fuente: televisor, audio: parlante, tarjeta: () => placa(), electro: licuadora, otro: portatil,
  multimetro: () => multimetro(), osciloscopio: () => osciloscopio(), generador, laboratorio: fuenteLab, revisar: lupa,
  personal: maletin, cliente: planos, tienda, envio, nube, candado, gemini: chispa, birrete, libro: () => libro(), calendario: () => r(14, 12, 92, 62, 'blanco', 6) + p('M14 28V18a6 6 0 0 1 6-6h80a6 6 0 0 1 6 6v10z', 'rojo') + l('M36 6v12M84 6v12', 'gris', 5) + rep(15, (i) => r(22 + (i % 5) * 16, 34 + Math.floor(i / 5) * 13, 12, 9, [1, 6, 11].includes(i) ? 'azul' : [3, 8].includes(i) ? 'naranja' : i === 9 ? 'verde' : 'plata', 1)),
  // Categorías de tiendas
  'Componentes': () => chico(electrolitico('azul', ''), -20, 2, 0.95) + chico(led(), 46, -6, 0.65) + chico(resistor(), 48, 38, 0.6), 'Módulos y Arduino': uno, 'Repuestos TV/audio': televisor, 'Baterías': () => pila(), 'Herramientas': herramientas, 'Fuentes y solar': solar,
  // Materias
  integral: () => formula('∫ f dx'), matriz: () => formula('[ A ]', 'violeta'), probabilidad: grafica, atomo, circuito: planos, electronica: () => dip(14, 'LM324'), codigo, senal: () => pantalla(SENO, 'verde'), campo: () => p('M20 10h24v26a16 16 0 0 0 32 0V10h24v26a40 40 0 0 1-80 0z', 'rojo') + r(20, 10, 24, 13, 'plata', 0) + r(76, 10, 24, 13, 'plata', 0), motor, torre, engranaje, matraz, medida: () => multimetro('3.30'), regla, dinero: () => r(8, 18, 104, 48, 'verde', 5) + r(14, 24, 92, 36, 'pcb', 3) + c(60, 42, 14, 'verde') + t(60, 49, '$', 20), globo, control: () => l('M4 40h16M40 40h12M84 40h30M100 40v28H30V50', 'metal', 3) + c(30, 40, 10, 'naranja') + r(52, 24, 34, 32, 'azul', 4) + t(69, 45, 'G(s)', 12) + l('M26 40h8M30 36v8', 'blanco', 2), instalacion: tomaB,
};

const lienzo = (s, caja, clase) => html([`<svg class="${clase}" viewBox="${caja}" aria-hidden="true" focusable="false">${s}</svg>`]);
// Solo recibe nombres escritos en el código: un nombre desconocido no pinta nada.
export const dibujo = (id, clase = '') => (Object.hasOwn(DIB, id) ? lienzo(DIB[id](), '0 0 120 80', `dib ${clase}`) : '');
export const DIBUJOS = Object.keys(DIB);

// Qué dibujo acompaña a cada materia, según las palabras de su nombre. Gana la primera regla que coincide.
const MATERIAS = [
  [/calculo|ecuaciones|variable compleja|matematica/, 'integral'], [/algebra|vectorial/, 'matriz'], [/probabilidad|estadistica/, 'probabilidad'], [/conversion electro/, 'motor'], [/magnet/, 'campo'], [/mecanica/, 'engranaje'], [/quimica|biologia|materiales/, 'matraz'], [/fisica|oscilaciones|ondas/, 'atomo'],
  [/program|computa|numeric|software/, 'codigo'], [/dibujo|geometria/, 'regla'], [/maquinas|motor|accionamiento/, 'motor'], [/medid|instrumenta/, 'medida'], [/instalacion/, 'instalacion'], [/potencia|energia|subestacion|transmision|distribucion|alta tension|proteccion|sistemas electricos|generacion/, 'torre'],
  [/control/, 'control'], [/senal|comunicacion/, 'senal'], [/electronica|digital|micro/, 'electronica'], [/circuito/, 'circuito'], [/econom|finan|gestion|gerencia|administra/, 'dinero'], [/ingles|lengua|idioma/, 'globo'], [/taller|herramienta|electrotecnia/, 'Herramientas'], [/trabajo de grado|practica|introduccion/, 'birrete'],
];

// Dibujo del repuesto que recomienda el diagnóstico.
const REPUESTOS = [
  [/termistor|condensador ceramico|varistor/, 'marcado'], [/condensador/, 'condensadores'], [/resistencia|trimmer|potenciometro/, 'resistencias'], [/led/, 'led'], [/diodo|diac/, 'zener'], [/mosfet|triac|regulador|lm78|ams|tda|tip41/, 'r78xx'], [/transistor|tl431|sensor hall/, 'transistores'], [/fusible/, 'fusibles'],
  [/bateria/, 'Baterías'], [/interruptor|switch|pulsador|rele|selector/, 'interruptores'], [/parlante/, 'audio'], [/rca/, 'rca'], [/jack|aislador de audio/, 'jack'], [/enchufe/, 'enchufes'], [/cable|termoencogible/, 'ampacidad'], [/motor|ventilador|escobillas|rodamiento/, 'motor'], [/controlador|optoacoplador|lm|ne55|uln|tpa|puente|programador|adaptador usb/, 'analogos'], [/conector|terminal/, 'internos'],
];
const segun = (reglas, texto, otro, clase) => { const s = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return dibujo(reglas.find(([e]) => e.test(s))?.[1] ?? otro, clase); };
export const dibujoMateria = (nombre) => segun(MATERIAS, nombre, 'libro', 'mini');
export const dibujoRepuesto = (nombre) => segun(REPUESTOS, nombre, 'Herramientas', 'mini');

// Mesa de trabajo de cada apartado: varios dibujos juntos en 260 × 120.
const ESCENAS = {
  inicio: () => g(84, 18, 1.050, osciloscopio()) + g(2, 8, 1.050, multimetro()) + g(196, 60, 0.550, led()) + g(170, 72, 0.500, resistor(), -8),
  diagnostico: () => g(20, 26, 0.950, placa()) + g(120, 6, 1.250, multimetro('5.02')) + g(4, 66, 0.500, ceramico()),
  repuestos: () => g(12, 16, 1.050, electrolitico('azul')) + g(92, 0, 0.800, led()) + g(80, 66, 0.650, resistor('naranja', 'blanco', 'cafe', 'oro'), -6) + g(150, 6, 0.950, to220('IRF540')) + g(196, 60, 0.550, moneda()),
  herramientas: () => g(4, 26, 0.950, DIB.ohm()) + g(120, 10, 1.150, pantalla(SENO, 'amarillo', l('M18 27h84', 'rojo', 2))),
  proyectos: () => g(20, 8, 1.200, planos()) + g(158, 42, 0.850, maletin()),
  pensum: () => g(10, 34, 1.050, libro()) + g(128, 6, 1.050, birrete()),
  ajustes: () => g(20, 14, 1.050, nube()) + g(142, 30, 0.950, chispa()),
};
// Encabezado común de los apartados: título, una línea y su ilustración.
export const cabecera = (ruta, titulo, texto = '') => html`<div class="cabecera ${ruta}"><div><h1>${titulo}</h1>${texto ? html`<p>${texto}</p>` : ''}</div>${lienzo(ESCENAS[ruta](), '0 0 260 120', 'escena')}</div>`;
