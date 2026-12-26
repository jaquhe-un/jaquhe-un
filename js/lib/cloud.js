// Sesión con Google y sincronización con Firestore. Se carga solo si js/config.js tiene datos reales.
import { FIREBASE, nubeConfigurada } from '../config.js';
import * as store from './store.js';

let fa, fs, auth, db, usuario = null, estado = nubeConfigurada ? 'cargando' : 'sin-configurar', detalle = '';
const oyentes = new Set();
export const alCambiarSesion = (fn) => oyentes.add(fn);
export const sesion = () => ({ usuario, estado, detalle });
// El dueño es la cuenta que aceptan las reglas de Firestore: así ningún correo queda escrito en este repositorio público.
// Se recuerda en el dispositivo para que la app completa también abra sin conexión. Sin Firebase configurado no hay a quién pedirle sesión.
// shortcut: esto solo oculta pantallas; los datos los protegen las reglas. Un sitio con contenido secreto necesitaría un servidor.
export const accesoTotal = () => !nubeConfigurada || !!store.ajuste('dueno');
function poner(e, d = '') { estado = e; detalle = d; oyentes.forEach((fn) => fn()); }

export async function iniciar() {
  if (!nubeConfigurada) return;
  try {
    const [a, b, c] = await Promise.all([
      import('../../vendor/firebase-app.js'), import('../../vendor/firebase-auth.js'), import('../../vendor/firebase-firestore-lite.js'),
    ]);
    fa = b; fs = c;
    const app = a.initializeApp(FIREBASE);
    auth = fa.getAuth(app);
    db = fs.getFirestore(app);
    // Solo para tests/nube.mjs: apunta a los emuladores locales de Firebase.
    if (FIREBASE.emulador) {
      fa.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      fs.connectFirestoreEmulator(db, '127.0.0.1', 8085);
    }
    fa.onAuthStateChanged(auth, (u) => {
      usuario = u;
      if (store.ajuste('dueno') !== u?.uid) store.guardarAjuste('dueno', '');
      if (u) sincronizar(); else if (estado !== 'no-autorizado') poner('fuera');
    });
  } catch (e) {
    poner('error', `No se pudo cargar Firebase: ${e.message}`);
  }
}

export async function entrar() {
  try {
    poner('cargando');
    const prov = new fa.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    await fa.signInWithPopup(auth, prov);
  } catch (e) {
    const cancelado = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code);
    const msg = {
      'auth/unauthorized-domain': `Falta agregar ${location.hostname} en Firebase > Authentication > Configuración > Dominios autorizados.`,
      'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes para este sitio.',
      'auth/network-request-failed': 'Sin conexión con Google.',
      'auth/operation-not-allowed': 'Falta habilitar el proveedor Google en Firebase > Authentication.',
    }[e.code] ?? `No se pudo iniciar sesión (${e.code ?? e.message}).`;
    poner(cancelado ? 'fuera' : 'error', cancelado ? '' : msg);
  }
}

export async function salir({ limpiar }) {
  // Primero se suelta el usuario: así una sincronización a medias no vuelve a escribir lo que se borra aquí.
  usuario = null;
  // La clave de Gemini se edita en Ajustes, que ya no la muestra sin sesión.
  if (limpiar) { store.vaciarLocal(); store.guardarAjuste('gemini', ''); }
  await fa.signOut(auth);
}

let enCurso = null, otraVez = false;
export function sincronizar() {
  if (!usuario) return Promise.resolve();
  if (enCurso) { otraVez = true; return enCurso; }
  enCurso = ciclo().finally(() => {
    enCurso = null;
    if (otraVez) { otraVez = false; sincronizar(); }
  });
  return enCurso;
}

async function ciclo() {
  const uid = usuario.uid, sigue = () => usuario?.uid === uid;
  poner('sincronizando');
  try {
    // 1. Bajar primero y fusionar, para no pisar cambios hechos en otro dispositivo.
    const cur = store.cursor(uid);
    // Primera vez de esta cuenta en el dispositivo: lo que ya había se sube a ella, aunque antes se hubiera subido a otra.
    if (!Object.keys(cur).length) store.marcarTodo();
    for (const col of store.COLECCIONES) {
      const ref = fs.collection(db, 'usuarios', uid, col);
      // El margen de 1 minuto cubre escrituras que se confirmaron fuera de orden.
      const desde = fs.Timestamp.fromMillis(Math.max(0, (cur[col] ?? 0) - 60000));
      const snap = await fs.getDocs(fs.query(ref, fs.where('sync', '>', desde)));
      if (!sigue()) return;
      store.recibir(col, snap.docs.map((d) => {
        const { sync, ...r } = d.data();
        cur[col] = Math.max(cur[col] ?? 0, sync.toMillis());
        return r;
      }));
    }
    store.guardarCursor(uid, cur);
    store.guardarAjuste('dueno', uid);
    // 2. Subir lo pendiente.
    // shortcut: si dos dispositivos suben el mismo registro en el mismo segundo gana el último; usar runTransaction si algún día hay varios usuarios.
    for (const p of store.pendientes()) {
      if (!sigue()) return;
      await fs.setDoc(fs.doc(db, 'usuarios', uid, p.col, p.id), { ...p.reg, sync: fs.serverTimestamp() });
      store.subido(p);
    }
    if (sigue()) poner('al-dia');
  } catch (e) {
    if (!sigue()) return;
    if (e.code === 'permission-denied') {
      usuario = null;
      store.guardarAjuste('dueno', '');
      poner('no-autorizado', 'Las reglas de Firestore no aceptan esta cuenta. Entra con el correo que escribiste en firestore.rules, o revisa que las hayas publicado.');
      await fa.signOut(auth);
    } else if (!navigator.onLine || e.code === 'unavailable') {
      poner('sin-red', 'Tus cambios están guardados en este dispositivo y se subirán cuando vuelva la conexión.');
    } else {
      poner('error', `No se pudo sincronizar (${e.code ?? e.message}).`);
    }
  }
}

let reloj;
store.alCambiar((origen) => {
  if (origen !== 'local' || !usuario) return;
  clearTimeout(reloj);
  reloj = setTimeout(sincronizar, 1500);
});
addEventListener('online', () => sincronizar());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });
