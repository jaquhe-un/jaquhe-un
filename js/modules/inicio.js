import { html, pintar, barra, cop } from '../lib/ui.js';
import { cabecera, dibujo } from '../lib/dibujos.js';
import { APP } from '../config.js';
import * as store from '../lib/store.js';
import { resumen } from '../lib/pensum.js';
import { avance, totales } from '../lib/proyecto.js';
import { cargarBase } from './pensum.js';

export default {
  titulo: 'Inicio',
  async montar(el) {
    const { plan, estados } = await cargarBase();
    const r = resumen(plan, estados);
    const activos = store.todos('proyectos').filter((p) => avance(p) < 100).sort((a, b) => b.t - a.t);
    const rep = store.todos('reparaciones').sort((a, b) => b.fecha.localeCompare(a.fecha));
    pintar(el, html`${cabecera('inicio', APP.nombre, 'Tu mesa de trabajo de ingeniería eléctrica.')}
      <a class="tarjeta principal" href="#/diagnostico"><span class="lamina" style="--c:var(--c-diagnostico)">${dibujo('tarjeta')}</span><div><h2>Diagnosticar un equipo</h2><p>${rep[0] ? `Última reparación: ${rep[0].equipo}, ${rep[0].falla}` : 'Qué medir y cómo conectar, paso a paso'}</p></div></a>
      <nav class="atajos" aria-label="Accesos">${[['herramientas', 'ohm', 'Cálculos'], ['repuestos', 'Componentes', 'Repuestos'], ['proyectos', 'cliente', 'Proyectos'], ['pensum', 'birrete', 'Pensum']].map(([r2, d, t]) => html`<a class="tarjeta" style="--c:var(--c-${r2})" href="#/${r2}"><span class="lamina">${dibujo(d)}</span>${t}</a>`)}</nav>
      <div class="dosCol"><section class="tarjeta"><div class="fila entre"><h2>Proyectos en curso</h2><a href="#/proyectos">Ver todos</a></div>
        ${activos.length ? html`<ul class="lineas">${activos.slice(0, 4).map((p) => html`<li><a href="#/proyectos?id=${p.id}">${p.nombre}</a><span class="suave">${avance(p)}% · ${cop(totales(p).total)}</span>${barra(avance(p), p.nombre)}</li>`)}</ul>` : html`<div class="conDibujo"><span class="lamina" style="--c:var(--c-proyectos)">${dibujo('personal')}</span><p class="suave">No hay proyectos abiertos.</p></div>`}</section>
      <section class="tarjeta"><div class="fila entre"><h2>Carrera</h2><a href="#/pensum">Ver pensum</a></div>
        <p class="gigante">${r.avance.toLocaleString('es-CO')}%</p>${barra(r.avance, 'Avance de la carrera')}<p class="suave">${r.aprobados} de ${r.total} créditos aprobados${r.cursando ? `, ${r.cursando} en curso` : ''}</p></section></div>
`);
  },
};
