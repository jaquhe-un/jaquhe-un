// Utilidades de interfaz compartidas por todos los módulos.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
class Seguro { constructor(s) { this.s = s; } toString() { return this.s; } }
const parte = (v) => (v instanceof Seguro ? v.s
  : Array.isArray(v) ? v.map(parte).join('')
    : v == null || v === false || v === true ? '' : String(v).replace(/[&<>"']/g, (c) => ESC[c]));

// Plantilla que escapa todo lo interpolado; lo que venga del usuario, de la IA o de un JSON nunca se ejecuta.
export const html = (t, ...v) => new Seguro(t.reduce((a, s, i) => a + s + (i < v.length ? parte(v[i]) : ''), ''));
export const pintar = (el, contenido) => { el.innerHTML = contenido.toString(); return el; };

// Un solo oyente por contenedor: <button data-click="nombre"> llama a mapa.click.nombre(elemento, evento).
export function delegar(el, mapa) {
  for (const [tipo, acciones] of Object.entries(mapa)) {
    el.addEventListener(tipo, (ev) => {
      const o = ev.target.closest(`[data-${tipo}]`);
      if (o && el.contains(o)) {
        if (tipo === 'submit') ev.preventDefault();
        acciones[o.dataset[tipo]]?.(o, ev);
      }
    });
  }
}

export const soloHttps = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
export const cop = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0);
export const pesos = (t) => Number(String(t).replace(/\D/g, '').slice(0, 12)) || 0;
export const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const fecha = (iso) => (iso ? new Date(`${iso}T12:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

export const barra = (valor, etiqueta) => html`<div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${valor}" aria-label="${etiqueta}"><i style="width:${valor}%"></i></div>`;

let relojAviso;
export function aviso(texto, tipo = '') {
  const el = document.getElementById('aviso');
  el.textContent = texto;
  el.className = `visible ${tipo}`;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => { el.className = ''; }, 3500);
}

export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: texto });
    (document.querySelector('dialog[open]') ?? document.body).append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    if (!ok) return aviso('No se pudo copiar. Selecciona el texto y cópialo a mano.', 'mal');
  }
  aviso('Copiado');
}

// Abre un <dialog>. Devuelve el elemento; se cierra con Escape, con [data-cerrar] o tocando fuera.
export function dialogo(contenido, mapa = {}) {
  const d = document.createElement('dialog');
  pintar(d, contenido);
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  delegar(d, mapa);
  document.body.append(d);
  d.showModal();
  return d;
}

export function preguntar(titulo, texto, opciones) {
  return new Promise((ok) => {
    let r = null;
    const d = dialogo(html`<h2>${titulo}</h2><p>${texto}</p><div class="fila fin">
      <button class="btn" data-cerrar>Cancelar</button>
      ${opciones.map((o) => html`<button class="btn ${o.clase ?? ''}" data-click="elegir" data-v="${o.v}">${o.t}</button>`)}</div>`,
    { click: { elegir: (b) => { r = b.dataset.v; d.close(); } } });
    d.addEventListener('close', () => ok(r));
  });
}

export function mostrarPrompt(titulo, texto) {
  const d = dialogo(html`<h2>${titulo}</h2>
    <p class="suave">Puedes ajustarlo antes de copiarlo.</p>
    <textarea class="mono" rows="14" aria-label="${titulo}">${texto}</textarea>
    <div class="fila fin"><button class="btn" data-cerrar>Cerrar</button>
    <button class="btn pri" data-click="copiar">Copiar prompt</button></div>`,
  { click: { copiar: () => copiar(d.querySelector('textarea').value) } });
}

const T = {
  inicio: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  diagnostico: 'M3 12h4l2-6 4 13 3-9 1.5 2H21',
  repuestos: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  herramientas: 'M5 3h14v18H5zM8 6h8v4H8zM8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01',
  proyectos: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  pensum: 'M4 6l2 2 3-4M4 13l2 2 3-4M4 20l2 2 3-4M12 6h8M12 13h8M12 20h8',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  codigo: 'M8 6l-6 6 6 6M16 6l6 6-6 6',
};
export const icono = (n) => html`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${T[n]}"/></svg>`;
