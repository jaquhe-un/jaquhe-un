// Reglas de fusión entre el dispositivo y la nube. Funciones puras.

// Registro normal: gana la edición más reciente (t = Date.now() al editar).
export const masReciente = (a, b) => (!a ? b : !b ? a : b.t > a.t ? b : a);

// Pensum: cada materia tiene su propia marca de tiempo, así marcar una materia
// en un dispositivo no borra lo que se marcó en otro.
export function fusionarPensum(a, b) {
  if (!a) return b;
  if (!b) return a;
  const estados = { ...a.estados };
  for (const [cod, e] of Object.entries(b.estados ?? {})) {
    if (!estados[cod] || e.t > estados[cod].t) estados[cod] = e;
  }
  const plan = (b.planT ?? 0) > (a.planT ?? 0) ? b : a;
  return { id: 'pensum', t: Math.max(a.t, b.t), estados, plan: plan.plan ?? null, planT: plan.planT ?? 0 };
}

// En 'estado' también viven las materias tentativas y los horarios, que son registros normales.
export const fusionar = (col, a, b) => (col === 'estado' && (a ?? b)?.id === 'pensum' ? fusionarPensum(a, b) : masReciente(a, b));

// Comparación independiente del orden de las claves (Firestore no conserva el orden).
export function iguales(a, b) {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && iguales(a[k], b[k]));
}
