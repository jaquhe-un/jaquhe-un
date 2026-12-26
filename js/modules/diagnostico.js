import { html, pintar, delegar, aviso, copiar, dialogo, preguntar, mostrarPrompt, hoy, fecha } from '../lib/ui.js';
import { cabecera, dibujo, dibujoRepuesto } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import { TIPOS, NODOS, EQUIPO } from '../data/arboles.js';
import * as gemini from '../lib/gemini.js';

// La sesión vive en memoria: se conserva al cambiar de módulo y la foto se pierde al cerrar la app.
const nueva = () => ({ tipo: 'fuente', modelo: '', sintoma: '', modo: gemini.clave() && navigator.onLine ? 'online' : 'offline', foto: null, pasos: [], actual: null, cargando: false, error: '', turno: 0 });
let S = null;
let vista = 'diagnosticar';
let filtro = '';
let raiz;

const tipoDe = () => TIPOS.find((t) => t.id === S.tipo);
const quitarFoto = () => { if (S.foto) URL.revokeObjectURL(S.foto.url); S.foto = null; };

function relato() {
  const l = [
    `Equipo: ${tipoDe().nombre}`, `Modelo: ${S.modelo || 'sin especificar'}`, `Síntoma: ${S.sintoma || 'sin describir'}`,
    '', 'Pruebas hechas hasta ahora:',
    ...S.pasos.map((p, i) => `${i + 1}. ${p.nodo.texto}${p.nodo.medir ? ` [${p.nodo.medir.con}; ${p.nodo.medir.ajuste}]` : ''}\n   Respuesta: ${p.respuesta}${p.valor ? `. Valor medido: ${p.valor}` : ''}`),
  ];
  if (!S.pasos.length) l.push('Ninguna todavía.');
  return l.join('\n');
}

const mediciones = () => S.pasos.filter((p) => p.nodo.medir).map((p) => `${p.nodo.texto.replace(/\.$/, '')}: ${p.valor || p.respuesta}`).join('; ');

function promptDiagnostico() {
  const n = S.actual;
  return `Actúa como técnico experto en reparación electrónica. Ayúdame a encontrar la falla de este equipo, un paso a la vez.

${relato()}
${n?.falla ? `\nHipótesis actual: ${n.falla}. ${n.causa}` : ''}
Mi equipo de medición:
- FNIRSI 2C53T: multímetro (hasta 1000 V DC / 750 V AC), osciloscopio de 2 canales y 50 MHz, generador de 1 Hz a 50 kHz y 0.1 a 3.0 V.
- Mini fuente de laboratorio con voltaje y límite de corriente ajustables.
La red es de 120 V y 60 Hz (Colombia).

Qué necesito:
1. Las 3 causas más probables, ordenadas y con su razón.
2. La siguiente medición que más descarta: dónde va cada punta, ajuste exacto y valor esperado.
3. Advertencias de seguridad antes de cada medición con red o condensadores cargados.
4. Espera mi resultado antes de pasar al siguiente paso.${S.foto ? '\n\nAdjunto una foto del equipo.' : ''}`;
}

function portada() {
  return html`
  <form class="tarjeta" data-submit="empezar">
    <h2>Nuevo diagnóstico</h2>
    <fieldset><legend>Tipo de equipo</legend><div class="opciones equipos">
      ${TIPOS.map((t) => html`<label class="equipo"><span class="lamina">${dibujo(t.id)}</span><input type="radio" name="tipo" value="${t.id}" ${S.tipo === t.id ? html`checked` : ''}><span>${t.nombre}</span></label>`)}
    </div></fieldset>
    <label>Marca y modelo <input name="modelo" value="${S.modelo}" placeholder="Lo que diga la etiqueta" autocomplete="off"></label>
    <label>Síntoma <textarea name="sintoma" rows="3" placeholder="Qué hace, qué no hace y desde cuándo">${S.sintoma}</textarea></label>
    <div>${S.foto ? html`<figure class="foto"><img src="${S.foto.url}" width="${S.foto.w}" height="${S.foto.h}" alt="Foto del equipo que estás diagnosticando">
        <figcaption><button type="button" class="btn chico" data-click="quitarFoto">Quitar foto</button></figcaption></figure>`
      : html`<label class="btn archivo">Adjuntar foto<input type="file" accept="image/*" data-change="foto"></label>`}
      <p class="suave">La foto no se guarda: se borra al cerrar la app. En modo online se envía a Gemini para analizarla.</p></div>
    <fieldset><legend>Modo</legend><div class="opciones dos">
      <label class="opcion"><input type="radio" name="modo" value="offline" ${S.modo === 'offline' ? html`checked` : ''}><span><b>Offline</b> Árbol de decisión guardado en la app</span></label>
      <label class="opcion"><input type="radio" name="modo" value="online" ${S.modo === 'online' ? html`checked` : ''} ${gemini.clave() ? '' : html`disabled`}><span><b>Online</b> ${gemini.clave() ? 'Gemini pregunta según tus respuestas' : 'Necesita tu clave de Gemini'}</span></label>
    </div>${gemini.clave() ? '' : html`<p><a href="#/ajustes">Agregar clave de Gemini en Ajustes</a></p>`}</fieldset>
    <button class="btn pri grande">Empezar diagnóstico</button>
  </form>
  <details class="tarjeta"><summary>Cómo usar el 2C53T y la fuente</summary>
    <dl class="guia">${EQUIPO.map(([a, b]) => html`<dt>${a}</dt><dd>${dibujo(instrumento(a), 'mini')}${b}</dd>`)}</dl></details>`;
}

const instrumento = (con) => (/generador/i.test(con) ? 'generador' : /oscilo/i.test(con) ? 'osciloscopio' : /fuente/i.test(con) ? 'laboratorio' : 'multimetro');
const medida = (m) => html`<div class="instrumento"><span class="lamina">${dibujo(instrumento(m.con))}</span><dl class="medida">
  <dt>Instrumento</dt><dd>${m.con}</dd><dt>Conexión</dt><dd>${m.puntas}</dd>
  <dt>Ajuste</dt><dd>${m.ajuste}</dd><dt>Debe dar</dt><dd class="espera">${m.espera}</dd></dl></div>`;

const hipotesis = (hs) => (hs?.length ? html`<div class="hipotesis"><h3>Causas probables</h3>${hs.map((h) => html`<div><span>${h.causa}</span><b>${h.p}%</b><div class="barra" aria-hidden="true"><i style="width:${h.p}%"></i></div></div>`)}</div>` : '');

function paso() {
  const n = S.actual;
  const cab = html`<div class="fila entre"><p class="suave">${tipoDe().nombre}${S.modelo ? ` · ${S.modelo}` : ''} · ${S.modo}</p><button class="btn chico" data-click="reiniciar">Empezar de nuevo</button></div>
    ${S.foto ? html`<details class="fotoPaso"><summary>Ver foto</summary><img src="${S.foto.url}" width="${S.foto.w}" height="${S.foto.h}" alt="Foto del equipo que estás diagnosticando"></details>` : ''}`;
  if (S.cargando) return html`${cab}<div class="tarjeta" role="status">${dibujo('senal', 'pensando')}<p>Gemini está eligiendo el siguiente paso…</p><button class="btn" data-click="cancelar">Cancelar</button></div>${historial()}`;
  if (S.error) {
    return html`${cab}<div class="tarjeta mal" role="alert"><h2>No hubo respuesta</h2><p>${S.error}</p><div class="fila">
      <button class="btn pri" data-click="reintentar">Reintentar</button><button class="btn" data-click="aOffline">Seguir offline</button><button class="btn" data-click="prompt">Generar prompt</button></div></div>${historial()}`;
  }
  if (n.falla) {
    return html`${cab}<article class="tarjeta resultado"><div class="conDibujo"><span class="lamina">${dibujo('revisar')}</span><div><p class="suave">Falla más probable</p><h2>${n.falla}</h2></div></div>
      ${n.cuidado ? html`<p class="cuidado">${n.cuidado}</p>` : ''}
      <h3>Por qué</h3><p>${n.causa}</p><h3>Qué hacer</h3><p>${n.solucion}</p>
      ${hipotesis(n.hipotesis)}
      ${n.repuestos?.length ? html`<h3>Repuestos</h3><div class="fila">${n.repuestos.map((r) => html`<a class="btn chico" href="#/repuestos?q=${encodeURIComponent(r)}">${dibujoRepuesto(r)}${r}</a>`)}</div>` : ''}
      <div class="fila sep"><button class="btn pri" data-click="registrar">Guardar en el historial</button>
      <button class="btn" data-click="prompt">Generar prompt</button>${S.pasos.length ? html`<button class="btn" data-click="atras">Volver un paso</button>` : ''}</div></article>${historial()}`;
  }
  return html`${cab}<article class="tarjeta"><p class="suave">Paso ${S.pasos.length + 1}</p><h2>${n.texto}</h2>
    ${n.cuidado ? html`<p class="cuidado">${n.cuidado}</p>` : ''}
    ${n.medir ? html`${medida(n.medir)}<label>Valor medido (opcional) <input id="valor" placeholder="Ej. 168 V DC" autocomplete="off"></label>` : ''}
    <div class="respuestas">${n.op.map(([t], i) => html`<button class="btn" data-click="responder" data-i="${i}">${t}</button>`)}</div>
    ${S.modo === 'online' ? html`<form class="fila" data-submit="responderLibre"><input name="libre" aria-label="Otra respuesta" placeholder="Otra respuesta" autocomplete="off"><button class="btn">Enviar</button></form>` : ''}
    ${hipotesis(n.hipotesis)}
    <div class="fila sep">${S.pasos.length ? html`<button class="btn chico" data-click="atras">Volver un paso</button>` : ''}
    <button class="btn chico" data-click="prompt">Generar prompt para Claude o Gemini</button></div></article>${historial()}`;
}

const historial = () => (S.pasos.length ? html`<details class="tarjeta"><summary>Pasos anteriores (${S.pasos.length})</summary>
  <ol class="pasos">${S.pasos.map((p) => html`<li>${p.nodo.texto}<br><b>${p.respuesta}${p.valor ? ` · ${p.valor}` : ''}</b></li>`)}</ol></details>` : '');

const linea = (r) => [r.fecha, r.equipo, r.falla, r.mediciones, r.solucion].map((x) => (x || '-').replace(/\s*[|\n]\s*/g, ' ')).join(' | ');

function registros() {
  const q = filtro.toLowerCase();
  const l = store.todos('reparaciones').filter((r) => linea(r).toLowerCase().includes(q)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.t - a.t);
  const hay = store.todos('reparaciones').length;
  return html`<div class="fila"><button class="btn pri" data-click="nuevoRegistro">Agregar reparación</button>
    ${hay ? html`<button class="btn" data-click="copiarTodo">Copiar todo como texto</button>` : ''}</div>
    ${hay ? html`<label>Buscar <input type="search" data-input="filtrar" value="${filtro}" placeholder="Equipo, falla o solución"></label>` : ''}
    <div id="lista">${lista(l, hay)}</div>`;
}
const lista = (l, hay) => (l.length ? html`${l.map((r) => html`<article class="tarjeta reg"><div class="fila entre"><h3>${r.equipo}</h3><time class="suave">${fecha(r.fecha)}</time></div>
    <dl class="ficha"><dt>Falla</dt><dd>${r.falla}</dd>${r.mediciones ? html`<dt>Mediciones</dt><dd>${r.mediciones}</dd>` : ''}${r.solucion ? html`<dt>Solución</dt><dd>${r.solucion}</dd>` : ''}</dl>
    <div class="fila"><button class="btn chico" data-click="editarRegistro" data-id="${r.id}">Editar</button><button class="btn chico" data-click="copiarUno" data-id="${r.id}">Copiar</button><button class="btn chico" data-click="borrarRegistro" data-id="${r.id}">Borrar</button></div></article>`)}`
  : html`<p class="vacio">${dibujo('revisar')}${hay ? 'Ninguna reparación coincide con la búsqueda.' : 'Aún no hay reparaciones. Termina un diagnóstico y guárdalo, o agrega una a mano.'}</p>`);

function formRegistro(r) {
  const d = dialogo(html`<h2>${r.id ? 'Editar reparación' : 'Guardar reparación'}</h2><form data-submit="ok">
    <label>Fecha <input type="date" name="fecha" value="${r.fecha}" required></label>
    <label>Equipo y modelo <input name="equipo" value="${r.equipo}" required maxlength="200"></label>
    <label>Falla <input name="falla" value="${r.falla}" required maxlength="500"></label>
    <label>Mediciones clave <textarea name="mediciones" rows="3" maxlength="3000">${r.mediciones}</textarea></label>
    <label>Solución <textarea name="solucion" rows="3" maxlength="3000">${r.solucion}</textarea></label>
    <div class="fila fin"><button type="button" class="btn" data-cerrar>Cancelar</button><button class="btn pri">Guardar</button></div></form>`,
  { submit: { ok: (f) => { store.guardar('reparaciones', { ...r, ...Object.fromEntries(new FormData(f)) }); d.close(); aviso('Reparación guardada'); vista = 'historial'; dibujar(); } } });
}

function dibujar() {
  pintar(raiz, html`${vista === 'diagnosticar' && S.actual ? html`<h1>Diagnóstico</h1>` : cabecera('diagnostico', 'Diagnóstico', 'Mide, responde y encuentra la falla.')}
    <div class="pestanas"><button data-click="ver" data-v="diagnosticar" aria-pressed="${String(vista === 'diagnosticar')}">Diagnosticar</button><button data-click="ver" data-v="historial" aria-pressed="${String(vista === 'historial')}">Historial</button></div>
    <div id="cuerpo">${vista === 'historial' ? registros() : S.actual || S.cargando || S.error ? paso() : portada()}</div>`);
}
const arriba = () => { dibujar(); scrollTo(0, 0); };

async function pedirIA() {
  const sesion = S, turno = ++S.turno;
  S.cargando = true; S.error = ''; arriba();
  let n, err;
  try { n = await gemini.siguientePaso(relato(), S.foto?.b64); } catch (e) { err = e.message; }
  // Se descarta la respuesta si el usuario canceló o empezó otro diagnóstico.
  if (sesion !== S || turno !== S.turno) return;
  S.cargando = false;
  if (err) S.error = err; else S.actual = n;
  if (raiz.isConnected && vista === 'diagnosticar') arriba();
}

function avanzar(respuesta, siguiente) {
  S.pasos.push({ nodo: S.actual, respuesta, valor: raiz.querySelector('#valor')?.value.trim() ?? '' });
  S.actual = null;
  if (S.modo === 'online') return pedirIA();
  S.actual = NODOS[siguiente];
  arriba();
}

// Reduce la foto a 1024 px antes de usarla: basta para el análisis y no llena la memoria.
async function cargarFoto(archivo) {
  const img = await createImageBitmap(archivo);
  const e = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * e), height: Math.round(img.height * e) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  return { url: URL.createObjectURL(blob), b64: c.toDataURL('image/jpeg', 0.85).split(',')[1], w: c.width, h: c.height };
}

const leerForm = () => { const f = raiz.querySelector('form'); if (f) { const d = new FormData(f); S.tipo = d.get('tipo'); S.modelo = d.get('modelo').trim(); S.sintoma = d.get('sintoma').trim(); S.modo = d.get('modo') ?? 'offline'; } };

export default {
  titulo: 'Diagnóstico',
  montar(el) {
    raiz = el;
    S ??= nueva();
    if (!S.pasos.length && !S.actual && !gemini.clave()) S.modo = 'offline';
    dibujar();
    delegar(el, {
      click: {
        ver: (b) => { if (!S.actual && !S.cargando && !S.error && vista === 'diagnosticar') leerForm(); vista = b.dataset.v; dibujar(); },
        quitarFoto: () => { leerForm(); quitarFoto(); dibujar(); },
        responder: (b) => { const [t, sig] = S.actual.op[b.dataset.i]; avanzar(t, sig); },
        atras: () => { S.actual = S.pasos.pop().nodo; arriba(); },
        cancelar: () => { S.turno++; S.cargando = false; const p = S.pasos.pop(); S.actual = p?.nodo ?? null; arriba(); },
        reintentar: pedirIA,
        aOffline: () => { S.modo = 'offline'; S.error = ''; S.pasos = []; S.actual = NODOS[tipoDe().inicio]; aviso('El árbol offline empieza desde la primera pregunta'); arriba(); },
        prompt: () => mostrarPrompt('Prompt de diagnóstico', promptDiagnostico()),
        reiniciar: async () => {
          if (S.pasos.length && !await preguntar('¿Empezar de nuevo?', 'Se borran las respuestas de este diagnóstico.', [{ t: 'Empezar de nuevo', v: 'si', clase: 'pri' }])) return;
          quitarFoto(); S = nueva(); arriba();
        },
        registrar: () => formRegistro({ fecha: hoy(), equipo: S.modelo || tipoDe().nombre, falla: S.actual.falla, mediciones: mediciones(), solucion: S.actual.solucion }),
        nuevoRegistro: () => formRegistro({ fecha: hoy(), equipo: '', falla: '', mediciones: '', solucion: '' }),
        editarRegistro: (b) => formRegistro(store.uno('reparaciones', b.dataset.id)),
        copiarUno: (b) => copiar(linea(store.uno('reparaciones', b.dataset.id))),
        copiarTodo: () => copiar(['Fecha | Equipo/Modelo | Falla | Mediciones clave | Solución', ...store.todos('reparaciones').sort((a, b) => b.fecha.localeCompare(a.fecha)).map(linea)].join('\n')),
        borrarRegistro: async (b) => { if (await preguntar('¿Borrar esta reparación?', 'También se borra de la nube y no se puede recuperar.', [{ t: 'Borrar', v: 'si', clase: 'peligro' }])) { store.borrar('reparaciones', b.dataset.id); dibujar(); } },
      },
      change: { foto: async (i) => { leerForm(); try { S.foto = await cargarFoto(i.files[0]); } catch { aviso('No se pudo abrir esa imagen. Prueba con JPG o PNG.', 'mal'); } dibujar(); } },
      input: { filtrar: (i) => {
        filtro = i.value;
        const tmp = pintar(document.createElement('div'), registros());
        el.querySelector('#lista').replaceChildren(...tmp.querySelector('#lista').childNodes);
      } },
      submit: {
        empezar: () => { leerForm(); if (S.modo === 'online') return pedirIA(); S.actual = NODOS[tipoDe().inicio]; arriba(); },
        responderLibre: (f) => { const t = f.libre.value.trim(); if (t) avanzar(t); },
      },
    });
  },
};
