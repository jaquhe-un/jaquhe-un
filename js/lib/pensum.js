// Lógica del pensum sin interfaz.
export const ESTADOS = { P: 'Pendiente', C: 'Cursando', A: 'Aprobada' };

export function validarPlan(o) {
  const errores = [];
  if (!o || !Array.isArray(o.materias) || !o.materias.length) return { errores: ['El JSON debe tener una lista "materias" con al menos una asignatura.'] };
  const vistos = new Set();
  const materias = o.materias.map((m, i) => {
    const codigo = String(m.codigo ?? '').trim(), nombre = String(m.nombre ?? '').trim(), creditos = Number(m.creditos);
    const donde = `Materia ${i + 1}${nombre ? ` (${nombre})` : ''}`;
    if (!codigo) errores.push(`${donde}: falta "codigo".`);
    else if (vistos.has(codigo)) errores.push(`${donde}: el código ${codigo} está repetido.`);
    vistos.add(codigo);
    if (!nombre) errores.push(`${donde}: falta "nombre".`);
    if (!Number.isFinite(creditos) || creditos < 0) errores.push(`${donde}: "creditos" debe ser un número.`);
    return {
      codigo, nombre, creditos, semestre: Number(m.semestre) || 0, componente: String(m.componente ?? 'General'),
      grupo: String(m.grupo ?? ''), prereq: Array.isArray(m.prereq) ? m.prereq.map(String) : [], nota: String(m.nota ?? ''),
    };
  });
  const dados = new Map((Array.isArray(o.componentes) ? o.componentes : []).map((c) => [String(c.id), c]));
  const componentes = [...new Set([...dados.keys(), ...materias.map((m) => m.componente)])].map((id) => {
    const c = dados.get(id) ?? {};
    const meta = Number(c.creditos);
    return { id, nombre: String(c.nombre ?? id), creditos: meta > 0 ? meta : 0, cuenta: c.cuenta !== false };
  });
  return { errores, plan: { programa: String(o.programa ?? 'Mi pensum'), componentes, materias } };
}

// Cada componente suma hasta su meta: ver más libre elección de la exigida no infla el avance.
export function resumen(plan, estados = {}) {
  const de = (m) => estados[m.codigo]?.e ?? 'P';
  const comps = plan.componentes.map((c) => {
    const ms = plan.materias.filter((m) => m.componente === c.id);
    const suma = (e) => ms.filter((m) => !e || de(m) === e).reduce((a, m) => a + m.creditos, 0);
    const meta = c.creditos || suma();
    return { ...c, meta, aprobados: Math.min(suma('A'), meta), cursando: suma('C') };
  });
  const cuentan = comps.filter((c) => c.cuenta);
  const total = cuentan.reduce((a, c) => a + c.meta, 0);
  const aprobados = cuentan.reduce((a, c) => a + c.aprobados, 0);
  return {
    comps, total, aprobados, pendientes: total - aprobados,
    cursando: cuentan.reduce((a, c) => a + c.cursando, 0),
    avance: total ? Math.round((aprobados / total) * 1000) / 10 : 0,
  };
}

export const faltantes = (m, plan, estados = {}) => m.prereq.filter((c) => estados[c]?.e !== 'A')
  .map((c) => plan.materias.find((x) => x.codigo === c)?.nombre ?? c);

// Acuerdo 008 de 2008, art. 30: notas de 0.0 a 5.0 con un decimal; las centésimas desde 5 suben a la décima. Vacío o inválido devuelve null.
export function leerNota(t) {
  const s = String(t ?? '').trim().replace(',', '.');
  if (!/^\d(\.\d+)?$/.test(s) || Number(s) > 5) return null;
  return Math.floor(Number(s) * 10 + 0.5 + 1e-9) / 10;
}

// Con "Cursando" la nota es un intento nuevo; en otro estado corrige la última.
export function ponerNota(est, nota, ahora = Date.now()) {
  const n = [...(est?.n ?? [])];
  if (est?.e !== 'C') n.pop();
  if (nota === null) return { ...est, e: est?.e ?? 'P', n, t: ahora };
  n.push(nota);
  return { ...est, e: nota >= 3 ? 'A' : 'P', n, t: ahora };
}

// Arts. 41 y 42: el P.A.P.A. usa todas las notas, incluidas las repetidas; el promedio académico, solo la última de cada materia.
export function promedios(plan, estados = {}) {
  let todas = 0, crTodas = 0, ult = 0, crUlt = 0;
  for (const m of plan.materias) {
    const n = estados[m.codigo]?.n ?? [];
    if (!n.length) continue;
    for (const x of n) { todas += x * m.creditos; crTodas += m.creditos; }
    ult += n.at(-1) * m.creditos; crUlt += m.creditos;
  }
  return { papa: crTodas ? todas / crTodas : null, academico: crUlt ? ult / crUlt : null, creditos: crTodas };
}
