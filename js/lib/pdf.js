// Cotización en PDF tamaño carta, sin logo.
import { APP } from '../config.js';
import { cop, fecha } from './ui.js';
import { totales, numeroCotizacion } from './proyecto.js';

// Las fuentes estándar de PDF solo cubren Latin-1: se traduce lo común en electrónica.
export const latino = (t) => String(t ?? '').replace(/\s?[ΩΩ]/g, ' ohm').replace(/μ/g, 'µ').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/→/g, '->')
  .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/•/g, '-').replace(/\u202f/g, ' ').replace(/[^\n\x20-\x7e\xa0-\xff]/gu, '');

let carga;
const cargar = () => (carga ??= new Promise((ok, mal) => {
  const s = Object.assign(document.createElement('script'), { src: 'vendor/jspdf.umd.min.js' });
  s.onload = () => ok(window.jspdf.jsPDF);
  s.onerror = () => { carga = null; mal(new Error('No se pudo cargar el generador de PDF.')); };
  document.head.append(s);
}));

export async function cotizacion(p) {
  const JsPDF = await cargar();
  const d = new JsPDF({ unit: 'mm', format: 'letter' });
  const [IZQ, DER, FIN] = [20, 195.9, 255];
  const ANCHO = DER - IZQ;
  let y = 24;
  const salto = (alto) => { if (y + alto > FIN) { d.addPage(); y = 24; } };
  const fuente = (tam, peso = 'normal', gris = 30) => { d.setFont('helvetica', peso).setFontSize(tam).setTextColor(gris); };
  const parrafo = (t, x = IZQ, w = ANCHO) => { for (const l of d.splitTextToSize(latino(t), w)) { salto(5); d.text(l, x, y); y += 5; } };
  const titulo = (t) => { salto(18); y += 5; fuente(11, 'bold'); d.text(latino(t), IZQ, y); y += 6; fuente(10); };
  const raya = (g = 200) => { d.setDrawColor(g).setLineWidth(0.3).line(IZQ, y, DER, y); };

  fuente(18, 'bold', 15); d.text(latino(APP.encabezadoPDF), IZQ, y);
  fuente(10, 'normal', 90); d.text('Cotización', DER, y - 3, { align: 'right' }); d.text(numeroCotizacion(p), DER, y + 2, { align: 'right' });
  y += 6; raya(60); y += 8;

  const datos = [['Proyecto', p.nombre], p.cliente && ['Cliente', p.cliente], p.contacto && ['Contacto', p.contacto], ['Fecha', fecha(p.fecha)], p.validez > 0 && ['Validez', `${p.validez} días`]].filter(Boolean);
  for (const [k, v] of datos) { fuente(10, 'normal', 110); salto(5); d.text(k, IZQ, y); fuente(10); parrafo(v, IZQ + 26, ANCHO - 26); }

  if (p.descripcion) { titulo('Descripción'); parrafo(p.descripcion); }
  if (p.fases.length) { titulo('Alcance'); p.fases.forEach((f, i) => { salto(5); d.text(`${i + 1}.`, IZQ, y); parrafo(f.t, IZQ + 7, ANCHO - 7); }); }

  titulo('Costos en pesos colombianos (COP)');
  const COL = [IZQ, 130, 162, DER];
  const cabecera = () => { fuente(9, 'normal', 110); d.text('Concepto', COL[0], y); d.text('Cant.', COL[1], y, { align: 'right' }); d.text('Valor unitario', COL[2], y, { align: 'right' }); d.text('Subtotal', COL[3], y, { align: 'right' }); y += 2.5; raya(); y += 5; fuente(10); };
  cabecera();
  const t = totales(p);
  const filas = p.repuestos.filter((r) => r.desc || r.valor).map((r) => [r.desc || 'Repuesto', String(r.cant).replace('.', ','), cop(r.valor), cop(Math.round(r.cant * r.valor))]);
  if (t.manoObra) filas.push(['Mano de obra', '', '', cop(t.manoObra)]);
  if (t.envio) filas.push(['Envío o domicilio', '', '', cop(t.envio)]);
  for (const f of filas) {
    const ls = d.splitTextToSize(latino(f[0]), 95);
    if (y + ls.length * 5 > FIN) { d.addPage(); y = 24; cabecera(); }
    d.text(ls, COL[0], y);
    [1, 2, 3].forEach((i) => d.text(latino(f[i]), COL[i], y, { align: 'right' }));
    y += ls.length * 5 + 1.5;
  }
  salto(14); raya(60); y += 7; fuente(13, 'bold', 15);
  d.text('Total', COL[0], y); d.text(latino(cop(t.total)), DER, y, { align: 'right' }); y += 5;

  if (p.notas) { titulo('Condiciones'); parrafo(p.notas); }
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) { d.setPage(i); fuente(8, 'normal', 120); d.text(`${numeroCotizacion(p)} · Página ${i} de ${n}`, DER, 268, { align: 'right' }); }
  d.setProperties({ title: `Cotización ${latino(p.nombre)}`, author: APP.encabezadoPDF });
  const limpio = latino(p.nombre).normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').slice(0, 40);
  return new File([d.output('blob')], `${numeroCotizacion(p)}${limpio ? `-${limpio}` : ''}.pdf`, { type: 'application/pdf' });
}
