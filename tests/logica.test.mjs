// node --test tests/logica.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { leer, mostrar } from '../js/lib/eng.js';
import * as K from '../js/lib/calc.js';
import { fusionar, iguales } from '../js/lib/merge.js';
import { validarPlan, resumen, faltantes, leerNota, ponerNota, promedios } from '../js/lib/pensum.js';
import { importar, generar, chocan } from '../js/lib/horario.js';
import { totales, avance } from '../js/lib/proyecto.js';
import { NODOS, TIPOS } from '../js/data/arboles.js';
import { TIENDAS, enlaceBusqueda } from '../js/data/tiendas.js';
import { CALCULADORAS, smd, condensador, comercial, recta, rtd, rtdInversa, mosfet, leerPuntos, AWG } from '../js/data/calculadoras.js';
import { PINOUTS } from '../js/data/pinouts.js';
import { RECURSOS } from '../js/data/recursos.js';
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

test('notas, P.A.P.A. y promedio académico', () => {
  for (const [t, v] of [['3,5', 3.5], ['2.95', 3], ['2.94', 2.9], ['5', 5], ['0', 0], ['5.1', null], ['45', null], ['', null], ['a', null]]) assert.equal(leerNota(t), v, t);
  let e = ponerNota(undefined, 2, 1);
  assert.deepEqual(e, { e: 'P', n: [2], t: 1 });
  e = ponerNota({ ...e, e: 'C' }, 4, 2);
  assert.deepEqual(e, { e: 'A', n: [2, 4], t: 2 });
  assert.deepEqual(ponerNota(e, 4.5, 3).n, [2, 4.5]);
  assert.deepEqual(ponerNota(e, null, 3).n, [2]);
  const plan = { materias: [{ codigo: 'a', creditos: 4 }, { codigo: 'b', creditos: 2 }, { codigo: 'c', creditos: 3 }] };
  const p = promedios(plan, { a: { n: [2, 4] }, b: { n: [5] }, c: { e: 'C' } });
  cerca(p.papa, 34 / 10); cerca(p.academico, 26 / 6); assert.equal(p.creditos, 10);
  assert.equal(promedios(plan, {}).papa, null);
});

test('las materias tentativas se fusionan como registros completos', () => {
  const a = { id: 'sem-1', t: 1, nombre: 'x' }, b = { id: 'sem-1', t: 2, nombre: 'y' };
  assert.deepEqual(fusionar('estado', a, b), b);
  assert.deepEqual(fusionar('estado', b, a), b);
  assert.deepEqual(fusionar('estado', undefined, a), a);
});

test('lee horarios en texto y JSON', () => {
  const t = importar(`Cálculo Diferencial (1000004-B)
4 créditos
Grupo 1
Profesor: Ana Pérez.
Cupos disponibles: 12
Lunes y miércoles 07:00 a 09:00 404-201
Grupo 2
MARTES de 14:00 a 16:00.
SALÓN 405-103
JUEVES de 14:00 a 16:00.
2015734 Programación
Grupo 1
Viernes 2 a 4 pm`);
  assert.deepEqual(t.errores, []);
  const [c, p] = t.materias;
  assert.equal(c.codigo, '1000004'); assert.equal(c.nombre, 'Cálculo Diferencial'); assert.equal(c.creditos, 4);
  assert.deepEqual(c.grupos[0], { grupo: '1', profesor: 'Ana Pérez', cupos: 12, horarios: [{ dia: 0, aula: '404-201', inicio: 420, fin: 540 }, { dia: 2, aula: '404-201', inicio: 420, fin: 540 }] });
  assert.deepEqual(c.grupos[1].horarios.map((h) => [h.dia, h.inicio, h.fin]), [[1, 840, 960], [3, 840, 960]]);
  assert.deepEqual(p.grupos[0].horarios, [{ dia: 4, aula: '', inicio: 840, fin: 960 }]);
  const j = importar('[{"nombre":"X","codigo":"1","creditos":"3","grupos":[{"grupo":"Grupo 1","cupos":"5","profesor":"","jornada":"","horarios":[{"inicio":"10:00","fin":"12:00","dia":"MIÉRCOLES"}]}]}]');
  assert.deepEqual(j.errores, []); assert.equal(j.materias[0].grupos[0].grupo, '1'); assert.equal(j.materias[0].grupos[0].horarios[0].dia, 2);
  for (const malo of ['{', 'hola', '[{"codigo":"1","grupos":[{"horarios":[{"dia":"lunes","inicio":"9:00","fin":"8:00"}]}]}]', '[null]']) assert.ok(importar(malo).errores.length, malo);
});

test('genera horarios sin cruces y respeta los filtros', () => {
  const g = (grupo, ...h) => ({ grupo, horarios: h.map(([dia, i, f]) => ({ dia, inicio: i * 60, fin: f * 60 })) });
  const A = { codigo: 'a', nombre: 'A', grupos: [g('1', [0, 7, 9]), g('2', [0, 14, 16])] };
  const B = { codigo: 'b', nombre: 'B', grupos: [g('1', [0, 8, 10]), g('2', [0, 9, 11]), g('v')] };
  const r = generar([A, B]);
  assert.equal(r.horarios.length, 5);
  assert.equal(r.horarios[0].huecos, 0);
  for (const { sel } of r.horarios) assert.ok(!chocan(A.grupos.find((x) => x.grupo === sel.a), B.grupos.find((x) => x.grupo === sel.b)));
  assert.equal(generar([A, B], { desde: 600 }).horarios.length, 1);
  assert.match(generar([A], { libres: [0] }).motivo, /A/);
  assert.match(generar([{ ...A, grupos: [A.grupos[0]] }, { ...B, grupos: [B.grupos[0]] }]).motivo, /se cruzan/);
});

// Resultado de una calculadora con sus valores de ejemplo, cambiando los que se indiquen.
const correr = (id, cambios = {}) => {
  const d = CALCULADORAS.find((x) => x.id === id), op = Object.fromEntries([...(d.op ?? [])].reverse().map(([k, o]) => [k, o[0][0]])), e = { ...op, ...cambios }, v = { ...e };
  for (const [k, , u, x, o = ''] of typeof d.c === 'function' ? d.c(e) : d.c) { const t = e[k] ?? x; v[k] = Array.isArray(u) || o === 't' ? t : o === 'p' ? leerPuntos(t) : o === 'l' ? t.split(' ').map(leer) : leer(t); }
  return d.f(v);
};
const valor = (id, c, i = 0) => correr(id, c).r[i][1];

test('todas las calculadoras dan resultado con su ejemplo en todos los modos', () => {
  for (const d of CALCULADORAS) {
    const ks = [...new Set((d.op ?? []).map(([k]) => k))];
    for (const m of ks.length ? d.op.flatMap(([, o]) => o.map(([v]) => v)) : ['']) {
      const r = correr(d.id, ks.length ? { [ks[0]]: m } : {});
      assert.ok(r.r?.length, `${d.id} ${m}: ${r.error}`);
      assert.ok(!/NaN|undefined|—/.test(JSON.stringify(r)), `${d.id} ${m}: ${JSON.stringify(r)}`);
    }
  }
});

test('calculadoras contra valores conocidos', () => {
  for (const [c, v] of [['103', 10000], ['4702', 47000], ['4R7', 4.7], ['R22', 0.22], ['01C', 10000], ['68X', 49.9], ['000', 0]]) assert.equal(smd(c).ohm, v, c);
  for (const c of ['', 'R', '97A', 'abc', '10310']) assert.equal(smd(c), null, c);
  for (const [c, v] of [['104', 1e-7], ['104K', 1e-7], ['2A473J', 47e-9], ['4R7C', 4.7e-12], ['22', 22e-12], ['5', 5e-12]]) cerca(condensador(c).f, v);
  assert.equal(condensador('1H104K').v, 50); assert.equal(condensador('zz'), null);
  assert.equal(comercial(4600), 4700); assert.equal(comercial(4710, 'arriba'), 5100); assert.equal(comercial(990), 1000); assert.equal(comercial(95, 'arriba'), 100); assert.equal(comercial(99, 'abajo'), 91);
  cerca(rtd(100, 100), 138.5055, 1e-5); cerca(rtd(-100, 100), 60.2558, 1e-5); cerca(rtdInversa(60.2558, 100), -100, 1e-4);
  cerca(AWG.find((x) => x.t === '12').a, 3.309); cerca(AWG.find((x) => x.t === '4/0').d, 11.684);
  assert.equal(valor('yd', { m: 'dy', a: '30', b: '30', c: '30' }), '10 Ω'); assert.equal(valor('yd', { m: 'yd', a: '10', b: '10', c: '10' }), '30 Ω');
  assert.equal(valor('yd', { m: 'dy', a: '10', b: '20', c: '30' }), '5 Ω');
  assert.equal(valor('rms', { x: '170' }), '120.2 V'); assert.equal(valor('rms', { w: 'pwm', x: '10', d: '25' }), '5 V');
  assert.equal(valor('opamp', { m: 'inv' }), '-1 V'); assert.equal(valor('opamp', { m: 'no' }), '1.1 V'); assert.equal(valor('opamp', { m: 'inv', a: '5' }), '-12 V');
  assert.match(valor('ne555', { a: '1k', b: '10k', c: '10u' }), /^6\.8\d+ Hz/); assert.equal(valor('rango'), '50');
  assert.equal(valor('adc', { v: '2.5' }), '512'); assert.equal(valor('adc', { v: '9' }), '1023');
  assert.match(valor('pcb', { i: '2', t: '10', o: '1' }), /^0[.,]78/); assert.match(valor('caida'), /^3\.80\d? V \(3\.2%\)/);
  assert.equal(valor('potencia', { q: '0.95' }, 4), '404.5 var'); assert.ok(correr('potencia', { q: '0.5' }).error);
  assert.match(valor('bateria'), /^32 horas/); assert.ok(correr('led', { v: '2', f: '3' }).error); assert.ok(correr('zener', { a: '4' }).error);
});

test('caracterización: recupera los parámetros con que se generaron las mediciones', () => {
  cerca(parseFloat(valor('mosfet', { m: 'vth' })), 2.1); assert.equal(valor('mosfet', { m: 'vth' }, 1), '100 mA/V²');
  assert.match(valor('mosfet', { m: 'lambda' }), /^0[.,]02 /); assert.equal(valor('mosfet', { m: 'rds' }), '44 mΩ');
  assert.match(valor('bjt', { m: 'is' }), /^9\.\d+×10⁻¹⁵ A$/); assert.match(valor('bjt', { m: 'is' }, 1), /^(1|0[.,]99\d*|1[.,]00\d*)$/); assert.equal(valor('bjt', { m: 'early' }), '80 V');
  assert.match(valor('bjt', { m: 'beta' }), /^184/); assert.equal(correr('bjt', { m: 'beta', ce: '0.1' }).r[4][1], 'Saturación');
  assert.ok(correr('mosfet', { m: 'vth', pv: '2 1m' }).error); assert.ok(correr('bjt', { m: 'is', pi: '0.6 1m\n0.6 2m' }).error); assert.ok(correr('mosfet', { m: 'vth', pv: '2 x\n3 4m' }).error);
  leerPuntos('2,5 8m\n2.7;18m\n\n2.9, 32m').forEach(([x, y], i) => { cerca(x, [2.5, 2.7, 2.9][i]); cerca(y, [0.008, 0.018, 0.032][i]); });
  assert.equal(mosfet({ vgs: 1, vds: 5, vth: 2, k: 1 }).region, 'Corte'); cerca(mosfet({ vgs: 4, vds: 1, vth: 2, k: 1 }).id, 1.5); cerca(mosfet({ vgs: 4, vds: 5, vth: 2, k: 1 }).id, 2);
  cerca(recta([[0, 1], [1, 3]]).m, 2);
});

test('pinouts y recursos: tablas completas e identificadores únicos', () => {
  const ids = [...PINOUTS, ...RECURSOS, ...CALCULADORAS].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of [...PINOUTS, ...RECURSOS]) for (const t of f.tablas ?? []) {
    if (t.dip) { assert.equal(t.dip.length % 2, 0, t.t); continue; }
    if (t.vista) { const p = t.vista.flat(); assert.equal(new Set(p).size, p.length, t.t); continue; }
    for (const r of t.filas) { assert.equal(r.length, t.cols.length, `${f.id} ${t.t}: ${r}`); assert.ok(r.every((x) => typeof x === 'string'), `${f.id} ${r}`); }
  }
  const n = (id, i) => PINOUTS.find((x) => x.id === id).tablas[i].filas.length;
  for (const [id, i, k] of [['hdmi', 1, 19], ['hdmi', 2, 19], ['hdmi', 3, 19], ['displayport', 0, 20], ['dvi', 0, 24], ['vga', 1, 15], ['scart', 0, 21], ['atx', 1, 24], ['sata', 1, 40], ['gpib', 0, 24], ['pci', 0, 62], ['pcie', 0, 18], ['obd', 1, 16], ['apple30', 0, 30], ['pdmi', 0, 30], ['pares25', 0, 25], ['raspberry', 0, 20], ['jtag', 0, 20], ['lcd', 0, 16], ['juego', 0, 15]]) assert.equal(n(id, i), k, `${id} ${i}`);
  assert.equal(RECURSOS.find((x) => x.id === 'din47100').tablas[0].filas.length, 44);
});

test('cada calculadora, conector, tabla, equipo y categoría tiene su dibujo', async () => {
  const { dibujo, dibujoMateria, dibujoRepuesto, cabecera } = await import('../js/lib/dibujos.js');
  const { TIPOS, NODOS } = await import('../js/data/arboles.js');
  const { CATEGORIAS } = await import('../js/data/tiendas.js');
  const ids = [...CALCULADORAS, ...PINOUTS, ...RECURSOS, ...TIPOS].map((x) => x.id).concat(CATEGORIAS, 'colores', 'ohm', 'divisor', 'impedancia', 'filtros');
  for (const id of ids) assert.match(String(dibujo(id)), /^<svg.*<\/svg>$/s, id);
  for (const n of Object.values(NODOS)) for (const r of n.repuestos ?? []) assert.ok(String(dibujoRepuesto(r)), r);
  assert.equal(dibujo('constructor'), ''); assert.ok(String(dibujoMateria('Materia sin regla')));
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  const todo = ids.map((i) => dibujo(i)).join('') + ['inicio', 'diagnostico', 'repuestos', 'herramientas', 'proyectos', 'pensum', 'ajustes'].map((r) => cabecera(r, r)).join('');
  for (const [, v] of todo.matchAll(/var\((--d-\w+)\)/g)) assert.ok(css.includes(`${v}:`), v);
  assert.ok(!/undefined|NaN/.test(todo));
});

test('cada calculadora y modo dibuja su esquema con los valores calculados', async () => {
  const { esquema, limites } = await import('../js/lib/esquemas.js');
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  const sin = [];
  for (const d of CALCULADORAS) {
    const modos = (d.op ?? []).flatMap(([k, o]) => o.map(([m]) => [k, m]));
    for (const [k, m] of modos.length ? modos : [[]]) {
      const o = k ? { [k]: m } : {}, campos = typeof d.c === 'function' ? d.c(o) : d.c, v = { ...o }, t = {};
      for (const [c, , u, x, op = ''] of campos) { v[c] = Array.isArray(u) || op === 't' ? x : op === 'p' ? leerPuntos(x) : op === 'l' ? x.split(' ').map(leer) : leer(x); if (typeof v[c] === 'number' && !Number.isNaN(v[c])) t[c] = mostrar(v[c], u); }
      const s = String(esquema(d.id, { v, t, r: Object.fromEntries(d.f(v).r), m }));
      if (!s) { sin.push(`${d.id} ${m}`); continue; }
      assert.ok(!/NaN|undefined|Infinity/.test(s), d.id);
      for (const [, c] of s.matchAll(/data-k="([\w]+)/g)) assert.ok(campos.some((f) => f[0] === c), `${d.id} ${m}: ${c}`);
      for (const [, c] of s.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(css.includes(`${c}:`), c);
    }
  }
  assert.deepEqual(sin, ['bjt is', 'bjt early']);
  const canal = (vg, vs) => String(esquema('mosfet', { v: { vg, vs, vt: 2 }, t: {}, r: {}, m: 'punto' }));
  assert.match(canal(1, 5), /Corte/); assert.ok(!canal(1, 5).includes('class="canal"'));
  assert.match(canal(5, 1), /Triodo/); assert.match(canal(5, 1), /class="canal" d="M112 96H228v/);
  assert.match(canal(5, 3), /Saturación/); assert.match(canal(3, 5), /class="canal"/);
  assert.equal(String(esquema('led', { v: { v: NaN, f: 2, i: NaN, n: NaN }, t: {}, r: {} })).includes('NaN'), false);
  assert.deepEqual(limites('rango', 'x', { a: 4, b: 20 }, 12, true), { min: 4, max: 20, paso: 0.16, log: false });
  assert.equal(limites('led', 'v', {}, 10).log, true);
});
