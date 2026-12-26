// Panel "Editar código con IA": arma un prompt con el archivo real que está publicado.
import { html, dialogo, copiar, aviso } from '../lib/ui.js';

export const MODULOS = {
  diagnostico: ['Diagnóstico', ['js/modules/diagnostico.js', 'js/data/arboles.js', 'js/lib/gemini.js']],
  repuestos: ['Repuestos y tiendas', ['js/modules/repuestos.js', 'js/data/tiendas.js']],
  pensum: ['Pensum', ['js/modules/pensum.js', 'js/lib/pensum.js', 'js/data/pensum-unal.json']],
  semestre: ['Próximo semestre y horarios', ['js/modules/semestre.js', 'js/lib/horario.js']],
  herramientas: ['Calculadoras', ['js/modules/herramientas.js', 'js/lib/esquemas.js', 'js/data/calculadoras.js', 'js/lib/calc.js', 'js/lib/eng.js']],
  tablas: ['Pines y recursos', ['js/data/pinouts.js', 'js/data/recursos.js']],
  proyectos: ['Proyectos y cotizaciones', ['js/modules/proyectos.js', 'js/lib/proyecto.js']],
  pdf: ['PDF de la cotización', ['js/lib/pdf.js', 'js/lib/proyecto.js']],
  inicio: ['Inicio', ['js/modules/inicio.js']],
  ajustes: ['Ajustes', ['js/modules/ajustes.js']],
  diseno: ['Colores y diseño', ['css/app.css', 'index.html']],
  dibujos: ['Ilustraciones', ['js/lib/dibujos.js']],
  nube: ['Sesión y sincronización', ['js/lib/cloud.js', 'js/app.js', 'js/lib/store.js', 'js/lib/merge.js', 'firestore.rules']],
  app: ['Navegación y arranque', ['js/app.js', 'index.html', 'sw.js']],
};

async function armar(mod, cambio, incluir) {
  const [nombre, archivos] = MODULOS[mod];
  let codigo = '';
  if (incluir) {
    const textos = await Promise.all(archivos.map(async (a) => {
      const r = await fetch(a);
      if (!r.ok) throw new Error(`No se pudo leer ${a}`);
      return `### ${a}\n\`\`\`${a.split('.').pop()}\n${(await r.text()).trimEnd()}\n\`\`\``;
    }));
    codigo = `\n\n## Código actual\n\n${textos.join('\n\n')}`;
  }
  return `Modifica mi PWA personal de ingeniería. Es HTML, CSS y JavaScript con módulos ES, sin framework ni compilación, publicada en GitHub Pages.

## Módulo
${nombre}. Archivos: ${archivos.map((a) => `\`${a}\``).join(', ')}

## Cambio que quiero
${cambio}

## Reglas del proyecto
- Haz el cambio más pequeño que lo resuelva y no toques otros módulos.
- Cada módulo de js/modules exporta por defecto { titulo, montar(el, params) }.
- Usa las utilidades de js/lib/ui.js: html\`\` (escapa todo lo interpolado), pintar, delegar, dialogo, aviso y barra. No uses innerHTML con datos.
- Las ilustraciones salen de js/lib/dibujos.js: dibujo('nombre') y cabecera('ruta', 'Título', 'texto').
- Guarda datos solo con js/lib/store.js (guardar, borrar, todos, uno). Así se sincronizan. No agregues colecciones sin cambiar también COLECCIONES y firestore.rules.
- Interfaz en español, modo oscuro, primero para celular. Colores solo desde las variables de css/app.css.
- Si creas un archivo nuevo, agrégalo a la lista ARCHIVOS de sw.js.
- Nunca escribas claves de API en el código: el repositorio es público.

## Entrega
Dame completo cada archivo que cambies, con su ruta, listo para reemplazarlo en GitHub. Al final dime cómo comprobar que funciona.${codigo}`;
}

export function abrirEditor(actual) {
  const d = dialogo(html`<h2>Editar código con IA</h2><form data-submit="generar">
    <label>Módulo <select name="mod">${Object.entries(MODULOS).map(([k, [n]]) => html`<option value="${k}" ${k === actual ? html`selected` : ''}>${n}</option>`)}</select></label>
    <p class="suave">Archivos: <span class="mono" id="arch"></span></p>
    <label>Qué quieres cambiar <textarea name="cambio" rows="4" required placeholder="Ej. Agrega un botón para duplicar una cotización"></textarea></label>
    <label class="opcion"><input type="checkbox" name="codigo" checked><span>Incluir el código actual de esos archivos</span></label>
    <div class="fila fin"><button type="button" class="btn" data-cerrar>Cerrar</button><button class="btn pri">Generar prompt</button></div></form>
    <div id="salida" hidden><label>Prompt <textarea class="mono" rows="10" readonly></textarea></label><div class="fila"><button class="btn pri" data-click="copiar">Copiar prompt</button><a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Abrir Claude</a></div></div>`,
  {
    submit: { generar: async (f) => {
      try {
        const t = await armar(f.mod.value, f.cambio.value.trim(), f.codigo.checked);
        const s = d.querySelector('#salida');
        s.hidden = false; s.querySelector('textarea').value = t; s.scrollIntoView({ block: 'nearest' });
      } catch (e) { aviso(`${e.message}. Quita la opción de incluir el código o revisa la conexión.`, 'mal'); }
    } },
    click: { copiar: () => copiar(d.querySelector('#salida textarea').value) },
  });
  const sel = d.querySelector('select');
  const ver = () => { d.querySelector('#arch').textContent = MODULOS[sel.value][1].join(', '); d.querySelector('#salida').hidden = true; };
  sel.addEventListener('change', ver);
  ver();
}
