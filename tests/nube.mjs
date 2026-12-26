// Prueba de sincronización y reglas contra los emuladores de Firebase (auth en 9099, firestore en 8085).
// firestore.rules debe cargarse en el emulador con TU_CORREO@gmail.com cambiado por yo@example.com.
// Uso: servir la carpeta en http://localhost:8123 y ejecutar: node tests/nube.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const U = 'http://localhost:8123/';
const cfg = readFileSync(new URL('../js/config.js', import.meta.url), 'utf8').replace(/export const FIREBASE = \{[\s\S]*?\};/, "export const FIREBASE = { apiKey: 'x', authDomain: 'demo-taller.firebaseapp.com', projectId: 'demo-taller', appId: 'x', emulador: true };").replace(/export const nubeConfigurada.*/, 'export const nubeConfigurada = true;');
// Parte de cero para que repetir la prueba dé lo mismo.
await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-taller/databases/(default)/documents', { method: 'DELETE' });
const b = await chromium.launch();

async function dispositivo() {
  const cx = await b.newContext({ serviceWorkers: 'block', bypassCSP: true });
  const p = await cx.newPage();
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.route('**/js/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: cfg }));
  await p.goto(U);
  await p.waitForSelector('#sesion[data-estado=fuera]');
  return p;
}
const entrar = (p, correo, verificado = true) => p.evaluate(async ([email, v]) => {
  const a = await import('/vendor/firebase-auth.js');
  await a.signInWithCredential(a.getAuth(), a.GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: v })));
}, [correo, verificado]);
const espera = (p, e) => p.waitForSelector(`#sesion[data-estado=${e}]`, { timeout: 15000 });
const S = (p, f, ...a) => p.evaluate(async ([f, a]) => (await import('/js/lib/store.js'))[f](...a), [f, a]);
const sincro = async (p) => { await p.evaluate(async () => (await import('/js/lib/cloud.js')).sincronizar()); await espera(p, 'al-dia'); };

const A = await dispositivo(), B = await dispositivo(), X = await dispositivo();

const p1 = await S(A, 'guardar', 'proyectos', { nombre: 'Uno', fases: [{ t: 'a', ok: false }], repuestos: [] });
await S(A, 'guardar', 'estado', { id: 'pensum', estados: { X: { e: 'A', t: Date.now() } }, plan: null, planT: 0 });
await entrar(A, 'yo@example.com'); await espera(A, 'al-dia');
assert.equal((await S(A, 'pendientes')).length, 0); console.log('ok lo local sube al entrar');

await S(B, 'guardar', 'estado', { id: 'pensum', estados: { Y: { e: 'C', t: Date.now() } }, plan: null, planT: 0 });
await entrar(B, 'yo@example.com'); await espera(B, 'al-dia');
assert.equal((await S(B, 'uno', 'proyectos', p1.id)).nombre, 'Uno');
assert.deepEqual(Object.keys((await S(B, 'uno', 'estado', 'pensum')).estados).sort(), ['X', 'Y']);
await sincro(A); assert.equal((await S(A, 'uno', 'estado', 'pensum')).estados.Y.e, 'C'); console.log('ok segundo dispositivo recibe y el pensum se fusiona');

await S(B, 'guardar', 'proyectos', { ...p1, nombre: 'Dos' }); await sincro(B); await sincro(A);
assert.equal((await S(A, 'uno', 'proyectos', p1.id)).nombre, 'Dos'); console.log('ok edición viaja');
await S(A, 'borrar', 'proyectos', p1.id); await sincro(A); await sincro(B);
assert.equal(await S(B, 'uno', 'proyectos', p1.id), null); console.log('ok borrado viaja');

await A.context().setOffline(true); await S(A, 'guardar', 'reparaciones', { equipo: 'Radio', fecha: '2026-01-01', falla: 'f' });
await A.waitForTimeout(2500); assert.equal((await S(A, 'pendientes')).length, 1);
await A.context().setOffline(false); await espera(A, 'al-dia'); await A.waitForFunction(() => localStorage['taller:pendientes'] === '{}'); console.log('ok lo hecho sin red sube al volver');

await S(X, 'guardar', 'proyectos', { nombre: 'Ajeno' });
await entrar(X, 'otro@example.com'); await espera(X, 'no-autorizado');
assert.equal((await S(X, 'pendientes')).length, 1); console.log('ok otra cuenta es rechazada y no sube nada');

// Ataque directo a las reglas con otra cuenta, y con mi correo sin verificar.
const ataque = (p, uid) => p.evaluate(async (uid) => {
  const f = await import('/vendor/firebase-firestore-lite.js'); const a = await import('/vendor/firebase-auth.js');
  const db = f.getFirestore(), u = uid ?? a.getAuth().currentUser.uid, r = [];
  for (const g of [() => f.getDocs(f.collection(db, 'usuarios', u, 'proyectos')), () => f.setDoc(f.doc(db, 'usuarios', u, 'proyectos', 'z'), { id: 'z', t: 1, sync: f.serverTimestamp() }), () => f.setDoc(f.doc(db, 'otra', 'z'), { a: 1 })]) {
    try { await g(); r.push('PERMITIDO'); } catch (e) { r.push(e.code); }
  }
  return r;
}, uid);
const miUid = await A.evaluate(async () => (await import('/vendor/firebase-auth.js')).getAuth().currentUser.uid);
assert.deepEqual(await ataque(X, miUid), Array(3).fill('permission-denied'));
const mal = await A.evaluate(async () => { const f = await import('/vendor/firebase-firestore-lite.js'); const a = await import('/vendor/firebase-auth.js'); try { await f.setDoc(f.doc(f.getFirestore(), 'usuarios', a.getAuth().currentUser.uid, 'fotos', 'z'), { id: 'z', t: 1, sync: f.serverTimestamp() }); return 'PERMITIDO'; } catch (e) { return e.code; } });
assert.equal(mal, 'permission-denied'); console.log('ok las reglas bloquean accesos ajenos y colecciones no previstas');

// Acceso por cuenta: el dueño ve todo y los demás solo Cálculos.
const enlaces = (p) => p.$$eval('#menu a', (l) => l.map((x) => x.dataset.ruta));
assert.equal((await enlaces(A)).length, 5); assert.deepEqual(await enlaces(X), ['herramientas']);
await X.goto(`${U}#/pensum`); await X.waitForSelector('text=Esta sección es privada'); assert.equal(await X.locator('.materia').count(), 0); assert.ok(await X.locator('#ia').isHidden());
await A.context().setOffline(true); await A.evaluate(() => dispatchEvent(new Event('hashchange'))); assert.equal((await enlaces(A)).length, 5); await A.context().setOffline(false);
// Al cambiar de cuenta autorizada, lo que ya estaba subido a la anterior también pasa a la nueva.
await S(X, 'recibir', 'tiendas', [{ id: 'v', t: 1, nombre: 'Vieja' }]); assert.equal((await S(X, 'pendientes')).length, 1);
await S(X, 'marcarTodo'); assert.equal((await S(X, 'pendientes')).length, 2); console.log('ok acceso por cuenta');

await A.goto(`${U}#/ajustes`); await A.click('text=Cerrar sesión'); await A.click('text=Salir y borrar de este equipo');
await espera(A, 'fuera'); assert.deepEqual(await enlaces(A), ['herramientas']); assert.equal((await S(A, 'todos', 'reparaciones')).length, 0);
await entrar(A, 'yo@example.com'); await espera(A, 'al-dia'); assert.equal((await S(A, 'todos', 'reparaciones')).length, 1); console.log('ok salir borra lo local y al volver se recupera');
// Materias tentativas y horarios: viven en 'estado' y pasan las mismas reglas.
await S(A, 'guardar', 'estado', { id: 'sem-1000004', codigo: '1000004', nombre: 'Cálculo', creditos: 4, incluir: true, grupos: [{ grupo: '1', profesor: '', cupos: null, horarios: [{ dia: 0, inicio: 420, fin: 540, aula: '' }] }] });
await S(A, 'guardar', 'estado', { id: 'hor-1', nombre: 'Plan A', sel: { 1000004: '1' } });
await sincro(A); await sincro(B);
assert.equal((await S(B, 'uno', 'estado', 'sem-1000004')).grupos[0].horarios[0].inicio, 420);
assert.equal((await S(B, 'uno', 'estado', 'hor-1')).sel['1000004'], '1'); console.log('ok tentativas y horarios llegan al otro dispositivo');

await b.close();
