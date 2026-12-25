// Lectura de grupos y generación de horarios, sin interfaz.
// Materia: { codigo, nombre, creditos, grupos: [{ grupo, profesor, cupos, horarios: [{ dia, inicio, fin, aula }] }] }
// dia: 0 (lunes) a 6 (domingo). inicio y fin: minutos desde medianoche.
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const plano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const leerDia = (t) => (String(t ?? '').trim() ? DIAS.findIndex((d) => plano(d).startsWith(plano(t).trim())) : -1);
export const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function leerHora(t) {
  const m = String(t ?? '').trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?$/);
  const v = m ? Number(m[1]) * 60 + Number(m[2] ?? 0) : NaN;
  return v <= 1440 && Number(m[2] ?? 0) < 60 ? v : NaN;
}
// El SIA agrega una letra a algunos códigos (1000004-B); la malla usa solo el número.
export const codigoBase = (c) => String(c ?? '').trim().replace(/^(\d{5,})-[A-Za-z]$/, '$1');

const texto = (v, n = 150) => String(v ?? '').trim().slice(0, n);

// Revisa datos de cualquier origen (archivo o formulario). Devuelve la materia limpia y agrega los problemas a errores.
export function validarMateria(o, errores = []) {
  const m = { codigo: codigoBase(texto(o?.codigo, 20)), nombre: texto(o?.nombre, 120), creditos: Number(o?.creditos) || 0, grupos: [] };
  const quien = m.nombre || m.codigo || 'Una materia';
  if (!m.codigo) errores.push(`${quien}: falta el código.`);
  if (m.creditos < 0 || m.creditos > 30) errores.push(`${quien}: los créditos no son válidos.`);
  const vistos = new Set();
  for (const g of Array.isArray(o?.grupos) ? o.grupos : []) {
    const grupo = texto(g?.grupo, 40).replace(/^grupo\s+/i, '') || String(vistos.size + 1);
    if (vistos.has(grupo)) errores.push(`${quien}: el grupo ${grupo} está repetido.`);
    vistos.add(grupo);
    const cupos = g?.cupos === '' || g?.cupos == null || !Number.isFinite(Number(g.cupos)) ? null : Number(g.cupos);
    const horarios = (Array.isArray(g?.horarios) ? g.horarios : []).map((h) => {
      const s = {
        dia: Number.isInteger(h?.dia) ? h.dia : leerDia(h?.dia), aula: texto(h?.aula, 80),
        inicio: typeof h?.inicio === 'number' ? h.inicio : leerHora(h?.inicio), fin: typeof h?.fin === 'number' ? h.fin : leerHora(h?.fin),
      };
      if (!DIAS[s.dia]) errores.push(`${quien}, grupo ${grupo}: hay un día que no se entiende.`);
      else if (!(s.inicio >= 0 && s.fin > s.inicio && s.fin <= 1440)) errores.push(`${quien}, grupo ${grupo}: revisa las horas del ${DIAS[s.dia].toLowerCase()}.`);
      return s;
    });
    m.grupos.push({ grupo, profesor: texto(g?.profesor), cupos, horarios });
  }
  return m;
}

// Los límites evitan leer un salón como 404-201 como si fuera una hora.
const RANGO = '(?<![\\d:-])(\\d{1,2})(?::(\\d{2}))?\\s*([ap]\\.?\\s?m\\.?)?\\s*(?:-|–|a\\s+las|a|hasta)\\s*(\\d{1,2})(?::(\\d{2}))?\\s*([ap]\\.?\\s?m\\b\\.?)?(?![\\d:-])';
const PIEZA = new RegExp(`\\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\\b|${RANGO}`, 'g');

function rango(m) {
  const min = (h, mm, ap) => { let x = Number(h); if (ap?.startsWith('p') && x < 12) x += 12; if (ap?.startsWith('a') && x === 12) x = 0; return x * 60 + Number(mm ?? 0); };
  let i = min(m[2], m[3], m[4]), f = min(m[5], m[6], m[7]);
  // "2-4" sin a. m. ni p. m. es por la tarde: no hay clases antes de las 6.
  if (!m[4] && !m[7] && i < 360) { i += 720; f += 720; }
  if (f <= i && f + 720 > i) { if (!m[4] && m[7]?.startsWith('p') && i > f) { /* 11 a 1 p. m. */ } else f += 720; }
  if (!m[4] && m[7]?.startsWith('p') && i + 720 < f) i += 720;
  return { inicio: i, fin: f };
}

// Texto copiado del buscador de cursos del SIA o escrito a mano. Es tolerante: busca código, grupo, profesor, día y hora línea por línea.
export function leerTexto(t) {
  const materias = [];
  let m = null, g = null, dias = [], previa = '', espera = false;
  const grupo = (n) => { g = { grupo: n, profesor: '', cupos: null, horarios: [] }; m.grupos.push(g); dias = []; };
  for (const cruda of String(t).split(/\r?\n/)) {
    const l = cruda.replace(/\d{1,2}\/\d{1,2}\/\d{2,4}/g, ' ').replace(/\s+/g, ' ').trim();
    if (!l) continue;
    const p = plano(l);
    const cod = l.match(/(?:^|[^\d-])(\d{6,8}(?:-[A-Za-z])?)(?![\d-])/);
    if (cod && !/:\d{2}/.test(l)) {
      const nombre = l.replace(cod[1], ' ').replace(/\b\d+\s*cr[eé]ditos?\b|cr[eé]ditos?\s*:?\s*\d+/i, ' ').replace(/^\s*(asignatura|materia|c[oó]digo)\s*:?/i, '').replace(/[()[\]|:]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.,-]+|[\s.,-]+$/g, '');
      m = { codigo: cod[1], nombre: nombre || (m && !g ? '' : previa), creditos: 0, grupos: [] };
      materias.push(m); g = null; espera = false;
    }
    previa = l;
    if (!m) continue;
    const cr = p.match(/(\d+)\s*creditos?\b|creditos?\s*:?\s*(\d+)/);
    if (cr) m.creditos = Number(cr[1] ?? cr[2]);
    if (espera && g && !/\b(facultad|fecha|horario|cupos)\b/.test(p)) { g.profesor = l.replace(/\.$/, ''); espera = false; continue; }
    const gr = p.match(/(?:^|[^a-z])grupo\s*:?\s*([\w-]+)/);
    if (gr && !cod) grupo(gr[1].toUpperCase());
    const pr = l.match(/\b(?:profesor(?:a|es)?|docente)\b\s*:?\s*([^|]*)/i);
    if (pr && g) { g.profesor = pr[1].replace(/\.\s*$/, '').trim(); espera = !g.profesor; }
    const cu = p.match(/cupos(?:\s+disponibles)?\s*:?\s*(\d+)|(\d+)\s+cupos/);
    if (cu && g) g.cupos = Number(cu[1] ?? cu[2]);
    if (cod || cu) continue;

    let fin = 0, nuevas = 0, seguidos = true;
    const inicial = dias;
    for (const x of p.matchAll(PIEZA)) {
      if (x[1]) { if (seguidos) { dias = []; seguidos = false; } dias.push(leerDia(x[1])); continue; }
      if (!dias.length) continue;
      if (dias === inicial && !/^\W*(de\s+)?\d/.test(p)) continue;
      if (!g) grupo('1');
      const r = rango(x);
      dias.forEach((dia) => g.horarios.push({ dia, ...r, aula: '' }));
      nuevas += dias.length; seguidos = true; fin = x.index + x[0].length;
    }
    if (nuevas) {
      const aula = l.slice(fin).replace(/^[\s.,|()-]+|[\s.,|(]+$/g, '');
      g.horarios.slice(-nuevas).forEach((h) => { h.aula = aula; });
      dias = [];
    } else if (g?.horarios.length && /\b(salon|aula|laboratorio|auditorio|sala)\b|\b\d{3}-\d{2,3}\b/.test(p)) {
      g.horarios.filter((h) => !h.aula).forEach((h) => { h.aula = l; });
    }
  }
  return materias;
}

// Acepta JSON (lista de materias, { materias } o una sola) o texto. Devuelve { materias, errores }.
export function importar(contenido) {
  let o;
  const s = String(contenido).trim();
  if (/^[[{]/.test(s)) {
    try { o = JSON.parse(s); } catch (e) { return { materias: [], errores: [`El JSON no es válido: ${e.message}`] }; }
    o = Array.isArray(o) ? o : Array.isArray(o.materias) ? o.materias : [o];
  } else o = leerTexto(s);
  const errores = [];
  // Si una materia aparece dos veces, sus grupos se juntan.
  const por = new Map();
  for (const x of o) {
    const c = codigoBase(x?.codigo), y = por.get(c);
    if (c && y) y.grupos = [...(y.grupos ?? []), ...(Array.isArray(x.grupos) ? x.grupos : [])]; else por.set(c || Symbol('sin código'), { ...x });
  }
  const materias = [...por.values()].map((x) => validarMateria(x, errores));
  if (!materias.length) errores.push('No encontré materias. Cada una debe tener su código de 6 a 8 números.');
  else if (!materias.some((m) => m.grupos.some((g) => g.horarios.length))) errores.push('Encontré materias, pero ningún grupo con día y hora.');
  return { materias, errores };
}

const cruza = (a, b) => a.dia === b.dia && a.inicio < b.fin && b.inicio < a.fin;
export const chocan = (g1, g2) => g1.horarios.some((a) => g2.horarios.some((b) => cruza(a, b)));

export function medir(grupos) {
  const porDia = DIAS.map((_, d) => grupos.flatMap((g) => g.horarios.filter((h) => h.dia === d)).sort((a, b) => a.inicio - b.inicio)).filter((x) => x.length);
  const huecos = porDia.reduce((t, hs) => t + hs.slice(1).reduce((a, h, i) => a + Math.max(0, h.inicio - hs[i].fin), 0), 0);
  return { dias: porDia.length, huecos };
}

const TOPE = 3000;
// filtros: { libres: [días], desde, hasta } en minutos. Devuelve combinaciones sin cruces, con menos huecos primero.
export function generar(materias, { libres = [], desde = 0, hasta = 1440 } = {}) {
  const sirve = (g) => g.horarios.every((h) => !libres.includes(h.dia) && h.inicio >= desde && h.fin <= hasta);
  const ops = materias.map((m) => ({ m, gs: m.grupos.filter(sirve) }));
  const vacias = ops.filter((o) => !o.gs.length).map((o) => o.m.nombre);
  if (!ops.length || vacias.length) return { horarios: [], motivo: vacias.length ? `Con esos filtros no queda ningún grupo de: ${vacias.join(', ')}.` : '' };
  const orden = [...ops].sort((a, b) => a.gs.length - b.gs.length);
  const res = [];
  let pasos = 0;
  // shortcut: se revisan hasta 300.000 pasos o 3.000 horarios; basta para unas 10 materias. Ordenar durante la búsqueda si se queda corto.
  (function bajar(i, sel) {
    if (res.length >= TOPE || pasos > 300000) return;
    if (i === orden.length) { res.push({ sel: Object.fromEntries(sel.map(([m, g]) => [m.codigo, g.grupo])), ...medir(sel.map(([, g]) => g)) }); return; }
    for (const g of orden[i].gs) { pasos++; if (!sel.some(([, x]) => chocan(x, g))) bajar(i + 1, [...sel, [orden[i].m, g]]); }
  })(0, []);
  res.sort((a, b) => a.huecos - b.huecos || a.dias - b.dias);
  if (res.length) return { horarios: res, tope: res.length >= TOPE || pasos > 300000 };
  const par = ops.flatMap((a, i) => ops.slice(i + 1).map((b) => [a, b])).find(([a, b]) => a.gs.every((x) => b.gs.every((y) => chocan(x, y))));
  return { horarios: [], motivo: par ? `Todos los grupos de ${par[0].m.nombre} se cruzan con los de ${par[1].m.nombre}.` : 'Cada par de materias cabe, pero no todas a la vez. Quita una o agrega más grupos.' };
}
