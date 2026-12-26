// Datos locales primero: todo se escribe en localStorage y cloud.js sube lo pendiente.
import { fusionar, iguales } from './merge.js';

export const COLECCIONES = ['proyectos', 'reparaciones', 'tiendas', 'estado'];
const PRE = 'taller:';
const oyentes = new Set();
export const alCambiar = (fn) => oyentes.add(fn);
const avisar = (origen) => oyentes.forEach((fn) => fn(origen));

const leer = (k, def) => {
  try { return JSON.parse(localStorage.getItem(PRE + k)) ?? def; } catch { return def; }
};
const escribir = (k, v) => localStorage.setItem(PRE + k, JSON.stringify(v));

export const nuevoId = () => crypto.randomUUID().slice(0, 13);
export const ajuste = (k, def = '') => leer(`ajuste:${k}`, def);
export const guardarAjuste = (k, v) => escribir(`ajuste:${k}`, v);

export const todos = (col) => Object.values(leer(col, {})).filter((r) => !r.borrado);
export const uno = (col, id) => { const r = leer(col, {})[id]; return r && !r.borrado ? r : null; };

export function guardar(col, reg) {
  const c = leer(col, {});
  // JSON quita los undefined, que Firestore rechaza.
  const limpio = JSON.parse(JSON.stringify({ ...reg, id: reg.id ?? nuevoId(), t: Date.now() }));
  c[limpio.id] = limpio;
  escribir(col, c);
  marcar(col, limpio.id);
  avisar('local');
  return limpio;
}

// Se deja una lápida { borrado: true } para que el borrado también llegue a los otros dispositivos.
export function borrar(col, id) {
  const c = leer(col, {});
  c[id] = { id, borrado: true, t: Date.now() };
  escribir(col, c);
  marcar(col, id);
  avisar('local');
}

const marcar = (col, id) => escribir('pendientes', { ...leer('pendientes', {}), [`${col}/${id}`]: Date.now() });
export const marcarTodo = () => COLECCIONES.forEach((col) => Object.keys(leer(col, {})).forEach((id) => marcar(col, id)));
export const pendientes = () => Object.keys(leer('pendientes', {})).map((k) => {
  const [col, id] = k.split('/');
  return { clave: k, col, id, reg: leer(col, {})[id] };
}).filter((p) => p.reg);

// Solo se desmarca si el registro no cambió mientras se subía.
export function subido({ clave, col, id, reg }) {
  const p = leer('pendientes', {});
  if (iguales(leer(col, {})[id], reg)) { delete p[clave]; escribir('pendientes', p); }
}

export function recibir(col, remotos) {
  if (!remotos.length) return;
  const c = leer(col, {});
  const p = leer('pendientes', {});
  let cambio = false;
  for (const r of remotos) {
    const final = fusionar(col, c[r.id], r);
    cambio ||= !iguales(final, c[r.id]);
    c[r.id] = final;
    if (iguales(final, r)) delete p[`${col}/${r.id}`];
    else p[`${col}/${r.id}`] = Date.now();
  }
  escribir(col, c);
  escribir('pendientes', p);
  if (cambio) avisar('nube');
}

export const cursor = (uid) => leer(`cursor:${uid}`, {});
export const guardarCursor = (uid, v) => escribir(`cursor:${uid}`, v);

// Al salir de un equipo ajeno: borra los datos sincronizados, conserva los ajustes.
export function vaciarLocal() {
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith(PRE) && !k.startsWith(`${PRE}ajuste:`)) localStorage.removeItem(k);
  }
  avisar('nube');
}
