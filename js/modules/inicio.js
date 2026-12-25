import { html, pintar, barra, cop, icono } from '../lib/ui.js';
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
    pintar(el, html`<h1>Inicio</h1>
      <a class="tarjeta principal" href="#/diagnostico">${icono('diagnostico')}<div><h2>Diagnosticar un equipo</h2><p>${rep[0] ? `Última reparación: ${rep[0].equipo}, ${rep[0].falla}` : 'Qué medir y cómo conectar, paso a paso'}</p></div></a>
      <div class="dosCol"><section class="tarjeta"><div class="fila entre"><h2>Proyectos en curso</h2><a href="#/proyectos">Ver todos</a></div>
        ${activos.length ? html`<ul class="lineas">${activos.slice(0, 4).map((p) => html`<li><a href="#/proyectos?id=${p.id}">${p.nombre}</a><span class="suave">${avance(p)}% · ${cop(totales(p).total)}</span>${barra(avance(p), p.nombre)}</li>`)}</ul>` : html`<p class="suave">No hay proyectos abiertos.</p>`}</section>
      <section class="tarjeta"><div class="fila entre"><h2>Carrera</h2><a href="#/pensum">Ver pensum</a></div>
        <p class="gigante">${r.avance.toLocaleString('es-CO')}%</p>${barra(r.avance, 'Avance de la carrera')}<p class="suave">${r.aprobados} de ${r.total} créditos aprobados${r.cursando ? `, ${r.cursando} en curso` : ''}</p></section></div>
      <nav class="atajos" aria-label="Accesos"><a class="tarjeta" href="#/herramientas">${icono('herramientas')} Calculadoras</a><a class="tarjeta" href="#/repuestos">${icono('repuestos')} Buscar repuestos</a></nav>`);
  },
};
