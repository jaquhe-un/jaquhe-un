// Cálculos de un proyecto, sin interfaz.
export const totales = (p) => {
  const repuestos = p.repuestos.reduce((a, r) => a + Math.round((r.cant || 0) * (r.valor || 0)), 0);
  return { repuestos, manoObra: p.manoObra || 0, envio: p.envio || 0, total: repuestos + (p.manoObra || 0) + (p.envio || 0) };
};
export const avance = (p) => (p.fases.length ? Math.round((p.fases.filter((f) => f.ok).length / p.fases.length) * 100) : 0);
export const numeroCotizacion = (p) => `COT-${p.fecha.replaceAll('-', '')}-${p.id.slice(0, 4).toUpperCase()}`;
