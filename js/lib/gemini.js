// Modo online: llamada directa a la API de Gemini con la clave del usuario (localStorage).
import { ajuste } from './store.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const MODELO = 'gemini-3.8-flash';
export const clave = () => ajuste('gemini', '');

const SISTEMA = `Eres un técnico de reparación electrónica en Bogotá, Colombia (red de 120 V, 60 Hz). Diagnosticas como un Akinator: en cada turno haces UNA sola pregunta o pides UNA sola medición, la que más hipótesis descarte, y llegas a un resultado en 4 a 9 pasos.
Equipo disponible, y ningún otro:
- FNIRSI 2C53T. Multímetro: 1000 V DC, 750 V AC, 20 MΩ, capacitancia, diodo, continuidad, conectores V/Ω, mA, 10A y COM. Osciloscopio: 2 canales, 50 MHz, sonda 1X hasta 80 V, 10X, tope ±400 V en el BNC, ambas pinzas GND unidas por dentro. Generador: 1 Hz a 50 kHz, 0.1 a 3.0 V.
- Mini fuente de laboratorio con voltaje y límite de corriente ajustables.
Reglas:
- En cada medición indica conectores, dónde va cada punta, ajuste exacto y valor esperado con unidades.
- Advierte el peligro en "cuidado" cuando haya red eléctrica, condensadores cargados o baterías de litio. Nunca pidas conectar el GND del osciloscopio al primario de una fuente ni abrir un microondas.
- Si hay foto, describe solo lo que se ve con claridad. No inventes referencias que no se lean.
- Da el resultado cuando la evidencia alcance. Si no alcanza, dilo en "causa" y propone la revisión que falta.
- Responde en español, breve y concreto. "opciones" debe tener de 2 a 5 respuestas posibles.`;

const texto = { type: 'STRING' };
const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    tipo: { type: 'STRING', enum: ['pregunta', 'medicion', 'resultado'] },
    texto, cuidado: texto,
    medir: { type: 'OBJECT', properties: { con: texto, puntas: texto, ajuste: texto, espera: texto } },
    opciones: { type: 'ARRAY', items: texto },
    hipotesis: { type: 'ARRAY', items: { type: 'OBJECT', properties: { causa: texto, probabilidad: { type: 'INTEGER' } }, required: ['causa', 'probabilidad'] } },
    falla: texto, causa: texto, solucion: texto, repuestos: { type: 'ARRAY', items: texto },
  },
  required: ['tipo', 'texto', 'hipotesis'],
};

async function pedir(ruta, opciones = {}) {
  let r;
  try {
    r = await fetch(`${BASE}/${ruta}`, { ...opciones, headers: { 'x-goog-api-key': clave(), 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(60000) });
  } catch (e) {
    throw new Error(e.name === 'TimeoutError' ? 'Gemini tardó más de un minuto en responder.' : 'Sin conexión con Gemini.');
  }
  if (r.ok) return r.json();
  const msg = (await r.json().catch(() => ({}))).error?.message ?? '';
  throw new Error({
    400: /api key/i.test(msg) ? 'La clave de Gemini no es válida. Revísala en Ajustes.' : `Gemini rechazó la solicitud: ${msg}`,
    401: 'La clave de Gemini no es válida. Revísala en Ajustes.',
    403: 'La clave de Gemini no tiene permiso. Revísala en Ajustes.',
    404: 'Ese modelo ya no existe. Elige otro en Ajustes.',
    429: 'Se agotó el límite gratuito por ahora. Espera un momento o sigue en modo offline.',
  }[r.status] ?? `Gemini respondió con error ${r.status}. Intenta de nuevo.`);
}

export async function listarModelos() {
  const { models = [] } = await pedir('models?pageSize=200');
  return models.filter((m) => m.supportedGenerationMethods?.includes('generateContent')).map((m) => m.name.replace('models/', ''))
    .filter((n) => /flash|pro/.test(n) && !/tts|audio|image|live|embedding/.test(n));
}

// Se envía toda la sesión en cada turno, así no hay estado que se desincronice al volver atrás.
export async function siguientePaso(relato, fotoBase64) {
  const parts = [{ text: `${relato}\n\nDa el siguiente paso.` }];
  if (fotoBase64) parts.unshift({ inline_data: { mime_type: 'image/jpeg', data: fotoBase64 } });
  const r = await pedir(`models/${encodeURIComponent(ajuste('modelo') || MODELO)}:generateContent`, {
    method: 'POST',
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SISTEMA }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: ESQUEMA },
    }),
  });
  return interpretar(r);
}

// Lo que devuelve el modelo se trata como dato no confiable: se valida y se limita su forma.
export function interpretar(r) {
  const t = r.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '';
  let n;
  try { n = JSON.parse(t); } catch { throw new Error('Gemini dio una respuesta incompleta. Intenta de nuevo.'); }
  const s = (v) => (typeof v === 'string' ? v.trim() : '');
  const lista = (v) => (Array.isArray(v) ? v : []);
  const paso = {
    texto: s(n?.texto), cuidado: s(n?.cuidado),
    hipotesis: lista(n?.hipotesis).slice(0, 4).map((h) => ({ causa: s(h?.causa), p: Math.max(0, Math.min(100, Number(h?.probabilidad) || 0)) })).filter((h) => h.causa),
  };
  if (n?.tipo === 'resultado') {
    return { ...paso, falla: s(n.falla) || paso.texto, causa: s(n.causa), solucion: s(n.solucion), repuestos: lista(n.repuestos).map(s).filter(Boolean).slice(0, 8) };
  }
  if (!paso.texto) throw new Error('Gemini dio una respuesta incompleta. Intenta de nuevo.');
  if (n.tipo === 'medicion' && n.medir) paso.medir = { con: s(n.medir.con), puntas: s(n.medir.puntas), ajuste: s(n.medir.ajuste), espera: s(n.medir.espera) };
  const op = lista(n.opciones).map(s).filter(Boolean).slice(0, 6);
  paso.op = (op.length ? op : ['Sí', 'No']).concat('No sé').map((o) => [o]);
  return paso;
}
