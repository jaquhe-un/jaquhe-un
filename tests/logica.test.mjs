// node --test tests/logica.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { leer, mostrar } from '../js/lib/eng.js';
import * as K from '../js/lib/calc.js';
import { fusionar, iguales } from '../js/lib/merge.js';
import { validarPlan, resumen, faltantes } from '../js/lib/pensum.js';
import { totales, avance } from '../js/lib/proyecto.js';
import { NODOS, TIPOS } from '../js/data/arboles.js';
import { TIENDAS, enlaceBusqueda } from '../js/data/tiendas.js';
import { MODULOS } from '../js/modules/editar-ia.js';

const cerca = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= Math.abs(b) * e, `${a} no es ${b}`);
const raiz = new URL('..', import.meta.url);

test('lee valores de ingeniería', () => {
  for (const [t, v] of [['4.7k', 4700], ['4,7 k', 4700], ['4k7', 4700], ['2R2', 2.2], ['100n', 1e-7], ['10uF', 1e-5], ['10 mH', 0.01], ['1M', 1e6], ['1e3', 1000], ['60 Hz', 60], ['470Ω', 470], ['5 mA', 0.005]]) cerca(leer(t), v, 1e-9);
  for (const t of ['', 'abc', '4.7.1', '1kk', '--2']) assert.ok(Number.isNaN(leer(t)), t);
  assert.equal(mostrar(999.96, 'Ω'), '1 kΩ');
  assert.equal(mostrar(0.0047, 'F'), '4.7 mF');
});

test('código de colores en ambos sentidos', () => {
  assert.equal(K.resistenciaDeColores([4, 7, 2, 10]).ohm, 4700);
  assert.equal(K.resistenciaDeColores([1, 0, 0, 2, 1]).ohm, 10000);
  for (const n of [4, 5]) for (const r of [0.22, 1, 4.7, 10, 99, 330, 4700, 1e6, 22e6]) {
    const c = K.coloresDeResistencia(r, n);
    assert.ok(c.exacto); cerca(K.resistenciaDeColores(c.bandas).ohm, r, 1e-9);
  }
  assert.equal(K.coloresDeResistencia(4755, 4).exacto, false);
  assert.equal(K.coloresDeResistencia(0), null);
});

test('divisor, Ohm, impedancia y filtros', () => {
  cerca(K.divisor({ vin: 12, r1: 1e4, r2: 1e4 }).vout, 6);
  cerca(K.divisor({ vin: 12, r1: 1e4, r2: 1e4, rl: 1e4 }).vout, 4);
  cerca(K.divisorR2({ vin: 12, r1: 1e4, vout: 4 }), 5000);
  assert.ok(Number.isNaN(K.divisorR2({ vin: 5, r1: 1e4, vout: 9 })));
  const ref = { v: 12, i: 0.5, r: 24, p: 6 };
  for (const [a, b] of [['v', 'i'], ['v', 'r'], ['v', 'p'], ['i', 'r'], ['i', 'p'], ['r', 'p']]) for (const k in ref) cerca(K.ohm({ [a]: ref[a], [b]: ref[b] })[k], ref[k]);
  const s = K.impedancia({ f: 60, r: 10, l: 0.01 }); cerca(s.xl, 3.7699); cerca(s.z, 10.687); cerca(s.fase, 20.656);
  const c = K.impedancia({ f: 1000, r: 1000, c: 1e-7 }); cerca(c.xc, 1591.55); assert.ok(c.fase < 0);
  const p = K.impedancia({ f: 50, r: 30, l: 40 / (100 * Math.PI), paralelo: true }); cerca(p.z, 24); cerca(p.fase, 36.87);
  const f0 = K.impedancia({ f: 1, l: 1e-3, c: 1e-6 }).f0; cerca(f0, 5032.92);
  assert.ok(K.impedancia({ f: f0, r: 100, l: 1e-3, c: 1e-6, paralelo: true }).z > 99.9);
  cerca(K.fcRC(1000, 1e-7), 1591.55); cerca(K.fcRL(1000, 0.01), 15915.5);
  cerca(K.fcRC(1000, K.componenteFiltro('RC', 500, 1000)), 500); cerca(K.fcRL(1000, K.componenteFiltro('RL', 500, 1000)), 500);
  cerca(K.respuesta(100, 100, 'bajo').db, -3.0103); cerca(K.respuesta(100, 100, 'alto').fase, 45);
});

test('fusión entre dispositivos', () => {
  assert.equal(fusionar('proyectos', { t: 5, n: 'a' }, { t: 9, n: 'b' }).n, 'b');
  assert.equal(fusionar('proyectos', { t: 9, n: 'a' }, { t: 5, n: 'b' }).n, 'a');
  assert.equal(fusionar('proyectos', { t: 5, n: 'a' }, { t: 9, borrado: true }).borrado, true);
  const a = { id: 'pensum', t: 10, estados: { X: { e: 'A', t: 10 }, Y: { e: 'C', t: 1 } }, plan: null, planT: 0 };
  const b = { id: 'pensum', t: 20, estados: { Y: { e: 'A', t: 20 }, X: { e: 'P', t: 2 } }, plan: { m: 1 }, planT: 3 };
  for (const r of [fusionar('estado', a, b), fusionar('estado', b, a)]) { assert.equal(r.estados.X.e, 'A'); assert.equal(r.estados.Y.e, 'A'); assert.deepEqual(r.plan, { m: 1 }); }
  assert.ok(iguales({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 }));
  assert.ok(!iguales({ a: 1 }, { a: 1, b: undefined }));
});

test('pensum UNAL: 167 créditos, semestres de la malla y prerrequisitos válidos', () => {
  const { plan, errores } = validarPlan(JSON.parse(readFileSync(new URL('js/data/pensum-unal.json', raiz))));
  assert.deepEqual(errores, []);
  const sem = (n) => plan.materias.filter((m) => m.semestre === n).reduce((a, m) => a + m.creditos, 0);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(sem), [17, 16, 18, 18, 18, 16, 16, 16, 16, 16]);
  const cods = new Set(plan.materias.map((m) => m.codigo));
  for (const m of plan.materias) for (const p of m.prereq) { assert.ok(cods.has(p)); assert.ok(m.semestre === 0 || plan.materias.find((x) => x.codigo === p).semestre < m.semestre, m.nombre); }
  const r0 = resumen(plan); assert.equal(r0.total, 167); assert.equal(r0.avance, 0);
  const todo = Object.fromEntries(plan.materias.map((m) => [m.codigo, { e: 'A' }]));
  assert.equal(resumen(plan, todo).avance, 100); assert.equal(resumen(plan, todo).pendientes, 0);
  const extra = { ...plan, materias: [...plan.materias, { codigo: 'Z', nombre: 'z', creditos: 9, componente: 'CLE', prereq: [] }] };
  assert.equal(resumen(extra, { ...todo, Z: { e: 'A' } }).avance, 100);
  assert.deepEqual(faltantes(plan.materias.find((m) => m.codigo === '1000005'), plan, {}), ['Cálculo Diferencial']);
  assert.ok(validarPlan({ materias: [{ codigo: '1', nombre: 'a', creditos: 'x' }, { codigo: '1', nombre: '' }] }).errores.length >= 3);
  assert.ok(validarPlan(null).errores.length);
});

test('costos y avance de proyectos', () => {
  const p = { repuestos: [{ cant: 2, valor: 1500 }, { cant: 1.5, valor: 1001 }], manoObra: 50000, envio: 12000, fases: [{ ok: true }, { ok: false }, { ok: false }] };
  assert.equal(totales(p).total, 3000 + 1502 + 62000); assert.equal(avance(p), 33); assert.equal(avance({ fases: [] }), 0);
});

test('árbol offline sin callejones ni nodos perdidos', () => {
  const vistos = new Set();
  const ir = (id, camino) => {
    assert.ok(NODOS[id], `falta ${id}`); assert.ok(!camino.includes(id), `ciclo en ${id}`);
    vistos.add(id);
    const n = NODOS[id];
    if (id.startsWith('r_')) { assert.ok(n.falla && n.causa && n.solucion && Array.isArray(n.repuestos), id); return; }
    assert.ok(n.texto && n.op.length >= 2, id);
    if (n.medir) assert.ok(n.medir.con && n.medir.puntas && n.medir.ajuste && n.medir.espera, id);
    n.op.forEach(([, s]) => ir(s, [...camino, id]));
  };
  TIPOS.forEach((t) => ir(t.inicio, []));
  assert.deepEqual(Object.keys(NODOS).filter((k) => !vistos.has(k)), []);
});

test('enlaces de tiendas', () => {
  const t = (id) => TIENDAS.find((x) => x.id === id);
  assert.equal(enlaceBusqueda(t('meli'), ' lm358 dip '), 'https://listado.mercadolibre.com.co/lm358-dip');
  assert.equal(enlaceBusqueda(t('mouser'), 'a&b #1'), 'https://www.mouser.com/c/?q=a%26b%20%231');
  for (const x of TIENDAS) for (const u of [x.web, x.buscar].filter(Boolean)) assert.ok(u.startsWith('https://'));
});

test('el service worker incluye todos los archivos y el editor apunta a archivos reales', () => {
  const lista = [...readFileSync(new URL('sw.js', raiz), 'utf8').split('];')[0].matchAll(/'([^']+\.[a-z0-9]+)'/g)].map((m) => m[1]);
  const disco = ['css', 'fonts', 'icons', 'js', 'vendor'].flatMap((d) => readdirSync(new URL(d, raiz), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !f.name.endsWith('.txt')).map((f) => `${f.parentPath.replace(/\/$/, '').slice(raiz.pathname.length)}/${f.name}`));
  assert.deepEqual(disco.filter((f) => !lista.includes(f)), []);
  for (const f of [...lista, ...Object.values(MODULOS).flatMap((m) => m[1])]) readFileSync(new URL(f, raiz));
});
