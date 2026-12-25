# Taller EE

PWA personal de ingeniería: diagnóstico electrónico, repuestos, calculadoras, proyectos con cotización en PDF y pensum. HTML, CSS y JavaScript sin compilación: lo que está en este repositorio es exactamente lo que se publica.

## Puesta en marcha

Haz primero el paso 1. La app ya funciona completa en modo local; Firebase, Gemini y el APK son independientes y puedes agregarlos después.

### 1. Publicar en GitHub Pages

1. Crea en GitHub un repositorio **público** llamado `TU_USUARIO.github.io`. Con ese nombre la app queda en la raíz del dominio, y así el APK puede abrir sin barra de direcciones.
2. Descomprime el ZIP. En el repositorio elige **Add file > Upload files** y arrastra **el contenido** de la carpeta (no la carpeta). `index.html` debe quedar en la raíz. Confirma con **Commit changes**.
3. Ve a **Settings > Pages**. En **Source** elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
4. En uno o dos minutos abre `https://TU_USUARIO.github.io`.

Para cambiar algo después, reemplaza el archivo en GitHub y recarga la app con conexión.

### 2. Conectar Firebase (gratis, plan Spark)

1. En <https://console.firebase.google.com> crea un proyecto. Google Analytics no hace falta.
2. **Authentication > Comenzar > Google**: habilítalo y guarda.
3. **Authentication > Configuración > Dominios autorizados**: agrega `TU_USUARIO.github.io`.
4. **Firestore Database > Crear base de datos**: modo de producción. Elige la región con cuidado, porque no se puede cambiar después.
5. **Firestore Database > Reglas**: pega el contenido de `firestore.rules`, cambia `TU_CORREO@unal.edu.co` por tu correo real y pulsa **Publicar**. Hazlo solo en la consola: el repositorio es público y no necesita tu correo.
6. **Configuración del proyecto > Tus apps > Web (`</>`)**: registra la app y copia `apiKey`, `authDomain`, `projectId` y `appId` en `js/config.js`. Puedes editarlo en GitHub con el lápiz. Esos cuatro valores no son secretos; lo que protege tus datos son las reglas.
7. En la app abre **Ajustes > Entrar con Google**. Debe decir "Todo está sincronizado".

Si entra otra cuenta, las reglas la rechazan, la app cierra su sesión y no sube nada.

### 3. Activar el diagnóstico online con Gemini (opcional)

Crea una clave en <https://aistudio.google.com/apikey> y pégala en **Ajustes** de cada dispositivo. Se guarda en `localStorage`; nunca la escribas en el código. Si Google retira el modelo, elige otro en el mismo lugar.

### 4. Crear el APK con PWABuilder

1. Abre <https://www.pwabuilder.com>, pega `https://TU_USUARIO.github.io` y pulsa **Start**.
2. **Package for stores > Android**. En las opciones deja que cree una clave de firma nueva (**New**) y descarga el ZIP.
3. **Guarda ese ZIP en un lugar privado.** Trae la clave de firma y su contraseña. Sin ella no puedes actualizar el APK encima del instalado. No lo subas a GitHub.
4. El ZIP incluye `assetlinks.json`. En GitHub elige **Add file > Create new file**, escribe como nombre `.well-known/assetlinks.json` y pega su contenido. Comprueba que abra en `https://TU_USUARIO.github.io/.well-known/assetlinks.json`. Sin este archivo la app funciona, pero muestra la barra de direcciones.
5. Pasa el archivo `.apk` al celular, ábrelo y permite la instalación desde esa fuente.

El APK abre la versión publicada, así que los cambios que subas a GitHub llegan sin volver a generarlo.

**¿Y Capacitor?** Google no permite su inicio de sesión dentro de un WebView, que es lo que usa Capacitor. Para esta app habría que agregar un complemento nativo de autenticación. PWABuilder usa Chrome y no tiene ese problema.

### 5. Cargar o cambiar el pensum

La app ya trae la malla de Ingeniería Eléctrica de la UNAL, sede Bogotá (Acuerdo 121 de 2021): 167 créditos con prerrequisitos.

- **Editar:** toca el nombre de una materia. Así cambias, por ejemplo, "Libre elección 1" por la materia que viste.
- **Cargar desde Drive:** en el celular, **Pensum > Cargar JSON** abre el selector de archivos; elige **Drive** en el menú lateral. En el computador, descarga primero el archivo. También puedes usar **Pegar JSON**.
- **Convertir un PDF o Excel a JSON:** adjúntalo en Claude y pide el formato siguiente.

```json
{
  "programa": "Ingeniería Eléctrica",
  "componentes": [
    { "id": "CF", "nombre": "Fundamentación", "creditos": 63 },
    { "id": "CN", "nombre": "Nivelación", "creditos": 20, "cuenta": false }
  ],
  "materias": [
    { "codigo": "1000005", "nombre": "Cálculo Integral", "creditos": 4, "semestre": 2, "componente": "CF", "prereq": ["1000004"] }
  ]
}
```

`creditos` del componente es la meta exigida. `cuenta: false` lo deja fuera del porcentaje. Si los códigos no cambian, se conservan los estados que marcaste.

## Estructura

```
index.html               Página única, cabecera y política de seguridad (CSP)
manifest.webmanifest     Nombre, iconos y colores de la app instalable
sw.js                    Funcionamiento sin conexión
firestore.rules          Reglas de seguridad para pegar en Firebase
_config.yml              Permite publicar .well-known en GitHub Pages
css/app.css              Colores y diseño
js/config.js             Nombre, encabezado del PDF y datos de Firebase
js/app.js                Navegación y arranque
js/modules/              Una pantalla por archivo
  inicio  diagnostico  repuestos  herramientas  proyectos  pensum  ajustes  editar-ia
js/lib/                  Lógica compartida
  store  cloud  merge    Datos locales, sincronización y fusión
  calc  eng  proyecto  pensum    Cálculos sin interfaz
  gemini  pdf  ui        API de Gemini, cotización y componentes
js/data/                 Árbol de diagnóstico, tiendas y malla de la UNAL
vendor/                  Firebase 13.5.1 y jsPDF 4.2.1, copiados para funcionar sin conexión
tests/                   Pruebas (no se publican)
```

## Datos en la nube

Todo se guarda primero en el dispositivo y después sube. Ruta: `usuarios/{uid}/{colección}/{id}`.

| Colección | Campos |
|---|---|
| `proyectos` | `nombre`, `tipo` (`personal` o `cliente`), `cliente`, `contacto`, `descripcion`, `fecha`, `fases: [{t, ok}]`, `repuestos: [{desc, cant, valor}]`, `manoObra`, `envio`, `validez`, `notas` |
| `reparaciones` | `fecha`, `equipo`, `falla`, `mediciones`, `solucion` |
| `tiendas` | `nombre`, `tipo`, `zona`, `direccion`, `telefono`, `web`, `buscar`, `cats: []`, `nota` |
| `estado/pensum` | `estados: {codigo: {e, t}}` con `e` = `P`, `C` o `A`; `plan` (solo si lo editaste); `planT` |

Todos los documentos llevan `id`, `t` (hora de edición, en ms) y `sync` (hora del servidor).

- **Pocas lecturas:** cada sincronización pide solo lo que cambió desde la anterior.
- **Conflictos:** gana la edición más reciente. En el pensum se compara materia por materia.
- **Borrados:** queda un documento `{id, t, borrado: true}` para que el borrado llegue a los demás dispositivos.
- **Lo que nunca se sube:** fotos, clave de Gemini, totales y porcentajes (se calculan al mostrarse).

## Pruebas

```
node --test tests/logica.test.mjs
```

`tests/nube.mjs` prueba la sincronización y las reglas con los emuladores de Firebase. Las instrucciones están al inicio del archivo.
