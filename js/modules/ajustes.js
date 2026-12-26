import { html, pintar, delegar, aviso, preguntar } from '../lib/ui.js';
import { cabecera, dibujo } from '../lib/dibujos.js';
import * as store from '../lib/store.js';
import * as nube from '../lib/cloud.js';
import * as gemini from '../lib/gemini.js';

let raiz, modelos = [], probando = false, resultado = '';

const TEXTO = {
  'sin-configurar': 'Modo local. Para sincronizar, sigue la sección Firebase de la guía (README.md).',
  fuera: 'Sin iniciar sesión solo está disponible Cálculos. Entra con la cuenta autorizada para ver toda la app.',
  cargando: 'Conectando…', sincronizando: 'Sincronizando…', 'al-dia': 'Todo está sincronizado.',
};

function dibujar() {
  const s = nube.sesion();
  const n = store.pendientes().length;
  const fallo = ['error', 'no-autorizado', 'sin-red'].includes(s.estado);
  pintar(raiz, html`${cabecera('ajustes', 'Ajustes', 'Tu cuenta, la nube y la IA.')}
    <section class="tarjeta"><div class="conDibujo"><span class="lamina">${dibujo('nube')}</span><h2>Cuenta y nube</h2></div>
      ${s.usuario ? html`<p><b>${s.usuario.email}</b></p>` : ''}
      <p class="${fallo ? 'cuidado' : ''}" role="status">${s.detalle || TEXTO[s.estado]}</p>
      ${s.usuario && n ? html`<p class="suave">${n} ${n === 1 ? 'cambio pendiente' : 'cambios pendientes'} por subir.</p>` : ''}
      <div class="fila">${s.usuario ? html`<button class="btn" data-click="sincronizar" ${s.estado === 'sincronizando' ? html`disabled` : ''}>Sincronizar ahora</button><button class="btn" data-click="salir">Cerrar sesión</button>`
    : s.estado === 'sin-configurar' ? '' : html`<button class="btn pri" data-click="entrar" ${s.estado === 'cargando' ? html`disabled` : ''}>Entrar con Google</button>`}</div></section>
    ${nube.accesoTotal() ? html`<section class="tarjeta"><div class="conDibujo"><span class="lamina">${dibujo('gemini')}</span><h2>Gemini para el diagnóstico online</h2></div>
      <p class="suave">Crea una clave gratuita en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>. Se guarda solo en este dispositivo: no se sube a Firebase ni a GitHub. En la capa gratuita, Google puede usar lo que envíes para mejorar sus productos.</p>
      <form data-submit="gemini"><label>Clave de API <input type="password" name="clave" value="${gemini.clave()}" autocomplete="off" spellcheck="false"></label>
      <label>Modelo <input name="modelo" list="modelos" value="${store.ajuste('modelo') || gemini.MODELO}" autocomplete="off" spellcheck="false"></label><datalist id="modelos">${modelos.map((m) => html`<option value="${m}"></option>`)}</datalist>
      <div class="fila"><button class="btn pri" ${probando ? html`disabled` : ''}>${probando ? 'Probando…' : 'Guardar y probar'}</button>${gemini.clave() ? html`<button type="button" class="btn" data-click="quitarClave">Quitar clave</button>` : ''}</div>
      <p role="status">${resultado}</p></form></section>` : ''}`);
}

export default {
  titulo: 'Ajustes',
  montar(el) {
    raiz = el; resultado = '';
    dibujar();
    delegar(el, {
      click: {
        entrar: () => nube.entrar(),
        sincronizar: () => nube.sincronizar(),
        salir: async () => {
          await nube.sincronizar();
          const n = store.pendientes().length;
          const r = await preguntar('Cerrar sesión', n ? `Hay ${n} cambios que no se han podido subir. Si borras los datos de este equipo, se pierden.` : 'Tus datos ya están en la nube. Si este equipo no es tuyo, borra también la copia local.',
            [{ t: 'Salir y dejar los datos aquí', v: 'dejar', clase: n ? 'pri' : '' }, { t: 'Salir y borrar de este equipo', v: 'borrar', clase: n ? 'peligro' : 'pri' }]);
          if (r) { await nube.salir({ limpiar: r === 'borrar' }); aviso('Sesión cerrada'); }
        },
        quitarClave: () => { store.guardarAjuste('gemini', ''); modelos = []; resultado = 'Clave borrada de este dispositivo.'; dibujar(); },
      },
      submit: { gemini: async (f) => {
        store.guardarAjuste('gemini', f.clave.value.trim());
        store.guardarAjuste('modelo', f.modelo.value.trim());
        if (!gemini.clave()) { resultado = 'Escribe una clave para probarla.'; return dibujar(); }
        probando = true; resultado = ''; dibujar();
        try {
          modelos = await gemini.listarModelos();
          const m = store.ajuste('modelo') || gemini.MODELO;
          resultado = modelos.includes(m) ? `La clave funciona y ${m} está disponible.` : `La clave funciona, pero ${m} no aparece para tu cuenta. Borra el campo Modelo y elige uno de la lista.`;
        } catch (e) { resultado = e.message; }
        probando = false;
        if (raiz.isConnected) dibujar();
      } },
    });
  },
};
