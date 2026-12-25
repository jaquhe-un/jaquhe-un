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
