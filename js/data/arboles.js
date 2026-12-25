// Árbol de diagnóstico offline.
// Pregunta: { texto, medir?: { con, puntas, ajuste, espera }, cuidado?, op: [[respuesta, siguiente], ...] }
// Resultado (id empieza por "r_"): { falla, causa, solucion, repuestos: [] }
// Los valores de red suponen 120 V / 60 Hz (Colombia): el condensador principal queda cerca de 170 V DC.

const DMM = 'FNIRSI 2C53T en modo multímetro';
const OSC = 'FNIRSI 2C53T en modo osciloscopio';
const GEN = 'FNIRSI 2C53T: generador + osciloscopio';
const LAB = 'Mini fuente de laboratorio';
const VOHM = 'Punta roja en el conector V/Ω, punta negra en COM.';
const RED = 'Tensión de red: puede matar. Una mano en el bolsillo, puntas aisladas y conecta primero la negra. No uses el osciloscopio en el lado primario: su GND quedaría a tensión de red.';
const DESCARGA = 'Desenchufa y descarga el condensador principal con una resistencia de 2.2 kΩ / 5 W entre sus terminales. Verifica menos de 10 V DC antes de tocar.';

const NOAISLADA = 'Muchas tarjetas de electrodomésticos no tienen transformador: su GND está unido a la red de 120 V. Si es el caso, usa solo el multímetro y no conectes el osciloscopio ni la fuente de laboratorio con el equipo enchufado.';

export const TIPOS = [
  { id: 'fuente', nombre: 'Fuente, cargador, TV o monitor', inicio: 's0' },
  { id: 'audio', nombre: 'Audio: amplificador, parlante, consola', inicio: 'a0' },
  { id: 'tarjeta', nombre: 'Tarjeta de control o instrumento', inicio: 't0' },
  { id: 'electro', nombre: 'Pequeño electrodoméstico', inicio: 'e0' },
  { id: 'otro', nombre: 'Otro equipo (portátil, a batería, etc.)', inicio: 'g0' },
];

export const NODOS = {
  // ---------- Otro equipo ----------
  g0: { texto: '¿Cómo se alimenta el equipo?', op: [['Directo a la toma de 120 V', 's0'], ['Con adaptador DC, USB o batería', 'g1']] },
  g1: {
    texto: 'Reemplaza el adaptador o la batería por la fuente de laboratorio y mira el consumo.',
    medir: { con: LAB, puntas: 'Positivo de la fuente al positivo de entrada del equipo, negativo a su GND. Retira antes la batería o el adaptador.', ajuste: 'Voltaje nominal del equipo (por ejemplo 5.0 V, 12.0 V o 3.7 V por celda de litio). Límite de corriente en 0.3 A para empezar; súbelo si el equipo necesita más para arrancar.', espera: 'Reposo: pocos mA. Encendido: un valor razonable frente a lo que dice la placa del equipo.' },
    cuidado: 'Confirma la polaridad con el multímetro antes de conectar. Invertirla daña el equipo.',
    op: [['0 mA, no consume nada', 'g2'], ['Se clava en el límite y cae el voltaje', 't2'], ['Consume algo, pero no enciende', 't1'], ['Enciende normal con la fuente', 'r_adaptador']],
  },
  g2: {
    texto: 'Sigue el camino de la entrada: conector, fusible, diodo o MOSFET de protección y botón de encendido.',
    medir: { con: DMM, puntas: `${VOHM} Negra fija en GND del equipo; ve moviendo la roja desde el conector hacia el regulador.`, ajuste: 'Voltaje DC (V⎓), autorrango. Equipo conectado a la fuente de laboratorio.', espera: 'El voltaje de entrada debe llegar hasta el regulador, con máximo 0.7 V de caída en un diodo.' },
    op: [['El voltaje se pierde en el camino', 'r_entradadc'], ['Llega completo hasta el regulador', 't1']],
  },

  // ---------- Fuentes conmutadas ----------
  s0: { texto: '¿Qué hace la fuente al conectarla?', op: [['Nada, está muerta', 's1'], ['Quema el fusible o dispara el breaker', 's_corto'], ['Arranca y se apaga, o titila', 's_hipo'], ['Funciona, pero con voltaje bajo o ruido', 's_rizo']] },
  s1: {
    texto: 'Revisa el fusible de entrada.', cuidado: DESCARGA,
    medir: { con: DMM, puntas: `${VOHM} Una punta en cada extremo del fusible, con el equipo desenchufado.`, ajuste: 'Continuidad (símbolo de sonido).', espera: 'Pita y marca menos de 1 Ω.' },
    op: [['Pita, el fusible está bien', 's2'], ['No pita, está abierto', 's_corto']],
  },
  s2: {
    texto: 'Mide el voltaje en el condensador principal (el electrolítico grande de 200 V o 400 V).', cuidado: RED,
    medir: { con: DMM, puntas: `${VOHM} Negra en el terminal (−) del condensador y roja en el (+).`, ajuste: 'Voltaje DC (V⎓). El multímetro admite hasta 1000 V DC.', espera: 'Cerca de 170 V DC con red de 120 V. Con PFC activo, entre 380 y 400 V DC.' },
    op: [['Valor esperado', 's3'], ['0 V', 's2b'], ['Bastante menos (por debajo de 140 V)', 'r_bulk']],
  },
  s2b: {
    texto: 'La tensión no llega al condensador. Revisa puente rectificador, termistor NTC y filtro de entrada.', cuidado: DESCARGA,
    medir: { con: DMM, puntas: `${VOHM} En el puente: roja en cada entrada (~) y negra en (+), luego roja en (−) y negra en cada (~).`, ajuste: 'Prueba de diodo. Luego continuidad para el NTC, la bobina de filtro y las pistas.', espera: 'Cada diodo: 0.4 a 0.7 V en un sentido y OL en el otro. NTC frío: entre 2 y 20 Ω.' },
    op: [['Un diodo o el NTC está abierto', 'r_puente'], ['Todo mide bien', 'r_entradaac']],
  },
  s3: {
    texto: 'Mide la salida del secundario.',
    medir: { con: DMM, puntas: `${VOHM} Negra en el GND de salida, roja en el positivo de salida.`, ajuste: 'Voltaje DC (V⎓), autorrango.', espera: 'El voltaje que indica la etiqueta, ±5%.' },
    op: [['Voltaje correcto', 'r_carga'], ['0 V', 's4'], ['Sube y baja', 's_hipo'], ['Estable, pero bajo', 's_rizo']],
  },
  s4: {
    texto: 'Revisa la alimentación VCC del controlador PWM. Busca su hoja de datos para ubicar VCC y GND.', cuidado: RED,
    medir: { con: DMM, puntas: `${VOHM} Negra en el (−) del condensador principal (GND del primario), roja en el pin VCC del controlador.`, ajuste: 'Voltaje DC (V⎓).', espera: 'Normalmente entre 10 y 20 V DC, según la hoja de datos.' },
    op: [['0 V o casi', 'r_arranque'], ['Sube y cae todo el tiempo', 'r_vcc'], ['Estable y correcto', 's5']],
  },
  s5: {
    texto: 'Revisa el MOSFET de conmutación, si es externo al controlador.', cuidado: DESCARGA,
    medir: { con: DMM, puntas: `${VOHM} Roja en source y negra en drain; después al contrario. Repite entre gate y source.`, ajuste: 'Prueba de diodo.', espera: '0.4 a 0.7 V de source a drain y OL al revés. Gate a source sin corto.' },
    op: [['Mide mal o está abierto', 'r_mosfet'], ['Mide bien', 'r_pwm']],
  },
  s_corto: {
    texto: 'Hay un corto en el primario. No cambies el fusible todavía. Busca primero el componente en corto.', cuidado: DESCARGA,
    medir: { con: DMM, puntas: `${VOHM} Entre drain y source del MOSFET, después en cada diodo del puente y por último en el varistor.`, ajuste: 'Continuidad o resistencia.', espera: 'Ninguno debe pitar. Un corto marca menos de 5 Ω en ambos sentidos.' },
    op: [['MOSFET en corto', 'r_mosfet'], ['Puente rectificador en corto', 'r_puentecorto'], ['Varistor en corto o quemado', 'r_varistor'], ['Ninguno está en corto', 'r_cortootro']],
  },
  s_hipo: {
    texto: 'La fuente entra en protección. Desconecta la carga de la salida y vuelve a encender.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND de salida, roja en el positivo de salida.`, ajuste: 'Voltaje DC (V⎓).', espera: 'Sin carga debe quedar fija en su valor nominal.' },
    op: [['Sin carga queda estable', 'r_cargacorto'], ['Sigue titilando', 's_sec'], ['Algunas fuentes no arrancan sin carga, no estoy seguro', 's_sec']],
  },
  s_sec: {
    texto: 'Revisa los diodos rectificadores del secundario (Schottky, suelen ir en un disipador).', cuidado: DESCARGA,
    medir: { con: DMM, puntas: `${VOHM} Roja en ánodo y negra en cátodo, luego al contrario.`, ajuste: 'Prueba de diodo.', espera: '0.15 a 0.4 V en directa y OL en inversa.' },
    op: [['En corto en ambos sentidos', 'r_schottky'], ['Miden bien', 'r_vcc']],
  },
  s_rizo: {
    texto: 'Mira el rizado de la salida con la carga conectada.',
    medir: { con: OSC, puntas: 'Sonda en CH1 con su interruptor en 10X. Pinza de GND al negativo de salida y punta al positivo de salida. Solo en el secundario.', ajuste: 'CH1 en 10X, acople AC, 50 mV/div. Base de tiempo 5 ms/div para ver 120 Hz y luego 10 µs/div para ver la conmutación.', espera: 'Menos de unos 100 mVpp en una fuente de 5 a 12 V.' },
    op: [['Rizado alto a alta frecuencia (kHz)', 'r_capsec'], ['Rizado alto a 120 Hz', 'r_bulk'], ['Rizado bajo, pero voltaje bajo', 's_fb']],
  },
  s_fb: {
    texto: 'Revisa la referencia del lazo de realimentación. Casi siempre es un TL431.',
    medir: { con: DMM, puntas: `${VOHM} Negra en el ánodo del TL431 (GND del secundario), roja en su pin de referencia.`, ajuste: 'Voltaje DC (V⎓).', espera: '2.5 V.' },
    op: [['Cerca de 2.5 V', 'r_divisorfb'], ['Lejos de 2.5 V', 'r_fb']],
  },

  // ---------- Audio ----------
  a0: { texto: '¿Cuál es el síntoma?', op: [['No enciende', 'g0'], ['Enciende, pero sin sonido', 'a1'], ['Un canal no suena', 'a_canal'], ['Suena distorsionado', 'a_dist'], ['Zumbido o ruido de fondo', 'a_zumb'], ['Entra en protección o calienta', 'a_prot']] },
  a1: {
    texto: 'Mide los rieles de alimentación de la etapa de potencia.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND, roja en +V. Si la fuente es simétrica, mide también −V.`, ajuste: 'Voltaje DC (V⎓).', espera: 'El valor de la hoja de datos. En fuentes simétricas, ambos rieles iguales (diferencia menor a 5%).' },
    op: [['Falta un riel o está muy bajo', 'r_rieles'], ['Los rieles están bien', 'a2']],
  },
  a2: {
    texto: 'Comprueba el parlante por separado.',
    medir: { con: DMM, puntas: `${VOHM} Una punta en cada terminal del parlante, desconectado del amplificador.`, ajuste: 'Resistencia (Ω).', espera: 'Algo menos que su impedancia: 3 a 3.8 Ω para uno de 4 Ω y 6 a 7.5 Ω para uno de 8 Ω. Debe hacer un leve clic.' },
    op: [['Abierto (OL)', 'r_parlante'], ['Mide bien', 'a3']],
  },
  a3: {
    texto: 'Revisa los pines MUTE y STANDBY del integrado de potencia. Ubícalos en la hoja de datos.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND, roja en el pin MUTE y luego en STANDBY.`, ajuste: 'Voltaje DC (V⎓).', espera: 'El nivel que la hoja de datos indica para "activo".' },
    op: [['Está en mute o standby', 'r_mute'], ['Está activo', 'a4'], ['No tiene esos pines', 'a4']],
  },
  a4: {
    texto: 'Inyecta una señal en la entrada del amplificador de potencia y mira si sale amplificada.',
    medir: { con: GEN, puntas: 'Salida del generador en serie con un condensador de 1 µF hacia la entrada del amplificador, y su GND al GND del circuito. Sonda CH1 en 10X desde GND del circuito hacia la salida del amplificador.', ajuste: 'Generador: seno, 1 kHz, 0.1 V. Osciloscopio: CH1 en 10X, 200 µs/div.', espera: 'Un seno limpio de 1 kHz y mayor amplitud que la entrada. En clase D verás además la portadora de alta frecuencia.' },
    cuidado: 'Generador y osciloscopio comparten GND. En salidas en puente (BTL) no conectes la pinza de GND a ninguna salida del parlante: mide cada salida contra el GND del circuito.',
    op: [['Sale la señal amplificada', 'r_previo'], ['No sale nada', 'r_ampli']],
  },
  a_canal: { texto: 'Intercambia los cables de entrada izquierdo y derecho. ¿Qué pasa?', op: [['El canal mudo cambia de lado', 'r_fuenteaudio'], ['Sigue mudo el mismo canal', 'a2']] },
  a_dist: {
    texto: 'Mira la forma de onda en la salida con una señal de prueba y volumen bajo.',
    medir: { con: GEN, puntas: 'Generador en serie con 1 µF a la entrada de audio, GND con GND. Sonda CH1 en 10X entre GND del circuito y la salida.', ajuste: 'Generador: seno, 1 kHz, 0.1 V. Osciloscopio: CH1 en 10X, 200 µs/div.', espera: 'Seno simétrico, sin recortes ni escalones en el cruce por cero.' },
    cuidado: 'En salidas en puente (BTL) mide cada salida contra el GND del circuito, nunca con la pinza en el parlante.',
    op: [['Recortado de un solo lado', 'r_salida'], ['Con escalón en el cruce por cero', 'r_bias'], ['Se ve limpio', 'r_conorroto']],
  },
  a_zumb: { texto: 'Desconecta la fuente de audio y pon en corto la entrada (señal con GND). ¿El zumbido desaparece?', op: [['Sí, desaparece', 'r_lazo'], ['No, continúa', 'a_zumb2']] },
  a_zumb2: {
    texto: 'Mide el rizado en los rieles.',
    medir: { con: OSC, puntas: 'Sonda CH1 en 10X: pinza a GND del circuito y punta al riel +V. Repite en −V.', ajuste: 'Acople AC, 200 mV/div, 5 ms/div.', espera: 'Rizado de 120 Hz bajo, de unas decenas a pocos cientos de mV según la carga.' },
    cuidado: 'Solo si el equipo tiene transformador de aislamiento. Si la tarjeta está unida a la red, no conectes la pinza de GND.',
    op: [['Rizado alto a 120 Hz', 'r_filtro'], ['Rizado bajo', 'r_masas']],
  },
  a_prot: {
    texto: 'Sin parlante conectado, mide el voltaje DC en la salida.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND y roja en la salida del canal. En BTL, una punta en cada salida.`, ajuste: 'Voltaje DC (V⎓).', espera: 'Menos de 50 mV en salida simétrica o BTL. En salida con condensador de acople, la mitad de la alimentación antes del condensador.' },
    op: [['Hay DC en la salida', 'r_salida'], ['Está bien', 'r_termica']],
  },

  // ---------- Tarjetas de control ----------
  t0: { texto: '¿Qué le pasa a la tarjeta?', op: [['No da señales de vida', 't1'], ['Se reinicia o se cuelga', 't_reset'], ['Una salida no actúa (relé, motor, LED)', 't_sal'], ['Un sensor lee mal', 't_sens']] },
  t1: {
    texto: 'Mide la entrada y la salida del regulador (5 V, 3.3 V).', cuidado: NOAISLADA,
    medir: { con: DMM, puntas: `${VOHM} Negra en GND. Roja en el pin de entrada del regulador y luego en el de salida.`, ajuste: 'Voltaje DC (V⎓).', espera: 'Entrada al menos 1 o 2 V por encima de la salida. Salida en 5.0 V o 3.3 V, ±5%.' },
    op: [['No llega voltaje a la entrada', 'r_alim'], ['Entrada bien, salida en 0 o baja', 't2'], ['Ambas bien', 't3']],
  },
  t2: {
    texto: 'Busca un corto en el riel de alimentación, con todo desconectado.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND y roja en el riel de 5 V o 3.3 V. Tarjeta sin energía.`, ajuste: 'Resistencia (Ω). Espera a que se carguen los condensadores.', espera: 'Cientos de ohmios o más. Menos de unos 10 Ω indica corto (algunos procesadores potentes miden bajo sin estar dañados).' },
    op: [['Menos de 10 Ω', 't_iny'], ['Valor normal', 'r_regulador']],
  },
  t_iny: {
    texto: 'Inyecta corriente limitada en el riel en corto y busca qué se calienta.',
    medir: { con: LAB, puntas: 'Positivo de la fuente al riel en corto y negativo a GND. Retira antes el regulador si puedes.', ajuste: 'Empieza en 1.0 V con límite de 0.5 A. Sube la corriente poco a poco hasta 1.5 A. Nunca pases el voltaje nominal del riel.', espera: 'El componente en corto se calienta. Aplica alcohol isopropílico: se evapora primero sobre él.' },
    cuidado: 'No dejes la inyección más de unos segundos seguidos. Apaga la fuente antes de aplicar más alcohol y ventila.',
    op: [['Encontré el componente caliente', 'r_corto'], ['Nada se calienta', 'r_cortooculto']],
  },
  t3: {
    texto: 'Comprueba el oscilador del microcontrolador, si usa cristal externo.', cuidado: NOAISLADA,
    medir: { con: OSC, puntas: 'Sonda CH1 en 10X (en 1X puede detener el cristal). Pinza a GND, punta en un pin del cristal y luego en el otro.', ajuste: 'CH1 en 10X, 1 V/div, 50 ns/div para cristales de 8 a 16 MHz.', espera: 'Onda senoidal estable a la frecuencia marcada en el cristal.' },
    op: [['Oscila', 't4'], ['No oscila', 'r_cristal'], ['No tiene cristal externo', 't4']],
  },
  t4: {
    texto: 'Mide el pin de RESET.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND y roja en el pin RESET (NRST, MCLR o EN).`, ajuste: 'Voltaje DC (V⎓).', espera: 'Igual a VCC si el reset es activo en bajo, que es lo habitual.' },
    op: [['Se queda en el nivel de reset', 'r_reset'], ['Está bien', 'r_firmware']],
  },
  t_reset: {
    texto: 'Vigila la alimentación mientras ocurre la falla.', cuidado: NOAISLADA,
    medir: { con: OSC, puntas: 'Sonda CH1 en 10X: pinza a GND y punta en VCC del microcontrolador, lo más cerca posible del pin.', ajuste: 'Acople DC, 1 V/div, 10 ms/div. Disparo Normal, flanco de bajada, nivel 10% por debajo de VCC (4.5 V o 3.0 V).', espera: 'El disparo no debe saltar cuando actúan relés o motores.' },
    op: [['Captura caídas de voltaje', 'r_condreg'], ['La alimentación es estable', 't4']],
  },
  t_sal: {
    texto: 'Ordena activar la salida y mide el pin del microcontrolador que la maneja.',
    medir: { con: DMM, puntas: `${VOHM} Negra en GND y roja en el pin de control, o en la entrada del transistor o driver.`, ajuste: 'Voltaje DC (V⎓).', espera: 'Cambia entre 0 V y VCC al activar y desactivar.' },
    op: [['Sí cambia', 't_sal2'], ['No cambia', 'r_pin']],
  },
  t_sal2: {
    texto: 'Mide directamente en la bobina del relé o en la carga.',
    medir: { con: DMM, puntas: `${VOHM} Una punta en cada terminal de la bobina o la carga.`, ajuste: 'Voltaje DC (V⎓).', espera: 'El voltaje nominal de la bobina (5, 12 o 24 V) al activar.' },
    cuidado: 'Los contactos del relé pueden tener 120 V aunque la bobina sea de 5 V.',
    op: [['No llega voltaje', 'r_driver'], ['Llega voltaje y no hace clic', 'r_rele'], ['Hace clic, pero la carga no enciende', 'r_contacto']],
  },
  t_sens: {
    texto: 'Mide el sensor: primero su alimentación y luego su señal mientras cambias la variable.', cuidado: NOAISLADA,
    medir: { con: DMM, puntas: `${VOHM} Negra en GND del sensor. Roja en VCC y luego en la salida de señal.`, ajuste: 'Voltaje DC (V⎓). Si es digital o de pulsos, usa el osciloscopio con CH1 en 10X.', espera: 'VCC estable y una señal que cambia al calentar, mover o iluminar el sensor.' },
    op: [['No tiene alimentación', 'r_alimsens'], ['La señal no cambia', 'r_sensor'], ['La señal cambia bien', 'r_adc']],
  },

  // ---------- Pequeños electrodomésticos ----------
  e0: {
    texto: '¿Cuál es la falla?',
    cuidado: 'Microondas: no lo abras. Su condensador guarda más de 2000 V aun desenchufado y supera por mucho el límite del 2C53T.',
    op: [['No enciende', 'e1'], ['No calienta o calienta poco', 'e_res'], ['El motor zumba o no gira', 'e_mot'], ['Dispara el breaker o da corriente', 'e_fuga'], ['Funciona a ratos', 'e_int']],
  },
  e1: {
    texto: 'Prueba el cable de alimentación, desenchufado.',
    medir: { con: DMM, puntas: `${VOHM} Una punta en una pata del enchufe y la otra donde ese conductor llega dentro del equipo. Repite con el otro.`, ajuste: 'Continuidad. Dobla el cable mientras mides.', espera: 'Pita de forma continua en ambos conductores.' },
    op: [['Uno está abierto o se corta al doblarlo', 'r_cable'], ['Ambos están bien', 'e2']],
  },
  e2: {
    texto: 'Prueba el fusible térmico y el interruptor.',
    medir: { con: DMM, puntas: `${VOHM} En los extremos del fusible térmico. Luego en los terminales del interruptor en posición encendido.`, ajuste: 'Continuidad, equipo desenchufado.', espera: 'Ambos pitan.' },
    op: [['El fusible térmico está abierto', 'r_termico'], ['El interruptor no cierra', 'r_interruptor'], ['Ambos bien y tiene tarjeta electrónica', 't1'], ['Ambos bien y solo tiene motor', 'e_mot'], ['Ambos bien y solo tiene resistencia', 'e_res']],
  },
  e_res: {
    texto: 'Mide la resistencia calefactora.',
    medir: { con: DMM, puntas: `${VOHM} En los dos terminales de la resistencia, con al menos un cable desconectado. Desenchufado.`, ajuste: 'Resistencia (Ω).', espera: 'R = V² / P. A 120 V: 14.4 Ω para 1000 W, 9.6 Ω para 1500 W, 28.8 Ω para 500 W.' },
    op: [['Abierta (OL)', 'r_resistencia'], ['Cerca del valor esperado', 'e_term']],
  },
  e_term: {
    texto: 'Mide el termostato en frío y ajustado al máximo.',
    medir: { con: DMM, puntas: `${VOHM} En los dos terminales del termostato, desenchufado.`, ajuste: 'Continuidad.', espera: 'Pita, menos de 1 Ω.' },
    op: [['Abierto o con varios ohmios', 'r_termostato'], ['Cerrado', 'r_conexion']],
  },
  e_mot: { texto: 'Con el equipo desenchufado, gira el eje a mano.', op: [['Está trabado o muy duro', 'r_mecanico'], ['Gira libre', 'e_mot2']] },
  e_mot2: {
    texto: 'Mide el devanado del motor.',
    medir: { con: DMM, puntas: `${VOHM} En los dos cables del motor. Si es universal (con escobillas), gira el eje despacio mientras mides.`, ajuste: 'Resistencia (Ω), desenchufado.', espera: 'De unos pocos ohmios a unos cientos, sin saltos a OL al girar.' },
    op: [['Abierto o se corta al girar', 'r_escobillas'], ['Mide bien y tiene condensador', 'e_cap'], ['Mide bien y no tiene condensador', 'r_controlmotor']],
  },
  e_cap: {
    texto: 'Mide el condensador del motor.', cuidado: 'Descárgalo con una resistencia de 2.2 kΩ / 5 W y desconecta un terminal antes de medir.',
    medir: { con: DMM, puntas: `${VOHM} En los terminales del condensador, fuera del circuito.`, ajuste: 'Capacitancia (F).', espera: 'El valor impreso, dentro de su tolerancia (normalmente ±5 o ±10%).' },
    op: [['Por debajo de la tolerancia', 'r_capmotor'], ['Está bien', 'r_bobinado']],
  },
  e_fuga: {
    texto: 'Mide el aislamiento entre la alimentación y la carcasa metálica.', cuidado: 'Desenchufa el equipo. No vuelvas a usarlo hasta corregir la fuga.',
    medir: { con: DMM, puntas: `${VOHM} Una punta en una pata del enchufe y la otra en metal sin pintura de la carcasa. Repite con la otra pata. Interruptor encendido.`, ajuste: 'Resistencia (Ω), el rango más alto (20 MΩ).', espera: 'OL, es decir más de 20 MΩ.' },
    op: [['Marca un valor menor a 2 MΩ', 'r_aislamiento'], ['OL en ambas', 'e_fuga2']],
  },
  e_fuga2: {
    texto: 'Mide entre las dos patas del enchufe, con el interruptor encendido.',
    medir: { con: DMM, puntas: `${VOHM} Una punta en cada pata del enchufe.`, ajuste: 'Resistencia (Ω).', espera: 'Varios ohmios o más. Menos de 1 Ω es un corto.' },
    op: [['Menos de 1 Ω', 'r_cortoentrada'], ['Valor normal', 'r_breaker']],
  },
  e_int: {
    texto: 'Mueve cable, conectores e interruptor mientras mides.',
    medir: { con: DMM, puntas: `${VOHM} Una punta en la pata del enchufe y la otra en el punto interno donde llega la línea.`, ajuste: 'Continuidad, desenchufado.', espera: 'El pitido no se corta al mover nada.' },
    op: [['Se corta al mover algo', 'r_cable'], ['Nunca se corta', 'r_soldadura']],
  },

  // ---------- Resultados ----------
  r_adaptador: { falla: 'Adaptador o batería', causa: 'El equipo funciona con la fuente de laboratorio, así que el fallo está en su alimentación externa.', solucion: 'Mide el adaptador con carga y la batería en reposo. Reemplaza el que no sostenga su voltaje nominal.', repuestos: ['adaptador DC', 'batería litio 18650'] },
  r_entradadc: { falla: 'Entrada DC abierta', causa: 'Conector flojo, fusible SMD abierto, diodo o MOSFET de protección dañado.', solucion: 'Resuelda el conector y cambia el componente donde se pierde el voltaje. Revisa el riel siguiente antes de energizar: algo pudo quemar el fusible.', repuestos: ['conector DC jack', 'fusible SMD', 'diodo SS34'] },
  r_bulk: { falla: 'Condensador principal agotado', causa: 'Capacitancia baja o ESR alta en el electrolítico de entrada, o un diodo del puente abierto.', solucion: 'Cámbialo por uno de igual o mayor voltaje, misma capacitancia y 105 °C. Aprovecha para probar los cuatro diodos del puente.', repuestos: ['condensador electrolítico 200V 105C', 'puente rectificador'] },
  r_puente: { falla: 'Puente rectificador o NTC abierto', causa: 'Un pico de corriente abrió el diodo o el termistor.', solucion: 'Cambia la pieza y enciende la primera vez con una bombilla incandescente de 60 a 100 W en serie, para limitar la corriente si queda un corto.', repuestos: ['puente rectificador KBP206', 'termistor NTC 5D-9'] },
  r_puentecorto: { falla: 'Puente rectificador en corto', causa: 'Sobretensión o MOSFET dañado que arrastró al puente.', solucion: 'Cambia el puente y el fusible por uno del mismo valor. Mide el MOSFET antes de energizar y haz la primera prueba con una bombilla en serie.', repuestos: ['puente rectificador KBP206', 'fusible 250V'] },
  r_entradaac: { falla: 'Camino de entrada AC abierto', causa: 'Cable, interruptor, bobina de filtro o pista cortada antes del puente.', solucion: 'Sigue con continuidad desde el enchufe hasta la entrada (~) del puente y repara donde se corte.', repuestos: ['cable de poder', 'interruptor basculante'] },
  r_carga: { falla: 'La fuente está bien', causa: 'El voltaje de salida es correcto, así que el problema está en lo que alimenta.', solucion: 'Inicia otro diagnóstico eligiendo "Tarjeta de control" para la parte alimentada.', repuestos: [] },
  r_arranque: { falla: 'Circuito de arranque abierto', causa: 'La resistencia de arranque, de valor alto, se abrió y el controlador nunca recibe VCC.', solucion: 'Mide las resistencias entre el positivo del condensador principal y VCC, que suelen ser de 100 kΩ a 1 MΩ. Cambia la que esté abierta por una de igual potencia y voltaje.', repuestos: ['resistencia 1M 1W', 'resistencia 330k 1W'] },
  r_vcc: { falla: 'VCC del controlador inestable', causa: 'El electrolítico pequeño junto al controlador perdió capacitancia, o hay sobrecarga en el secundario.', solucion: 'Cambia el condensador de VCC (10 a 47 µF, 50 V, 105 °C). Si continúa, revisa los condensadores del secundario y el diodo del devanado auxiliar.', repuestos: ['condensador 47uF 50V 105C', 'diodo FR107'] },
  r_mosfet: { falla: 'MOSFET de conmutación dañado', causa: 'Corto entre drain y source, que suele quemar también el fusible y la resistencia de sensado.', solucion: 'Cambia el MOSFET, la resistencia de source (de bajo valor), la de gate y el fusible. Verifica el controlador PWM. Primera prueba con bombilla en serie.', repuestos: ['MOSFET 600V 10N60', 'resistencia 0.33 ohm 2W', 'fusible 250V'] },
  r_pwm: { falla: 'Controlador PWM u optoacoplador', causa: 'Con VCC estable y MOSFET sano, el controlador no entrega pulsos o la realimentación lo bloquea.', solucion: 'Prueba el optoacoplador (LED con prueba de diodo, alrededor de 1.1 V) y cámbialo si falla. Después reemplaza el controlador por la misma referencia.', repuestos: ['optoacoplador PC817', 'controlador PWM'] },
  r_varistor: { falla: 'Varistor en corto', causa: 'Absorbió una sobretensión de la red.', solucion: 'Cambia el varistor y el fusible. No lo dejes sin varistor: es la protección contra picos.', repuestos: ['varistor 14D241K', 'fusible 250V'] },
  r_cortootro: { falla: 'Fusible abierto sin corto evidente', causa: 'Pico de encendido, condensador X en corto parcial o fusible envejecido.', solucion: 'Revisa el condensador X y el principal. Instala un fusible igual y enciende con una bombilla de 60 a 100 W en serie: si queda brillante, hay un corto.', repuestos: ['fusible 250V', 'condensador X2 275V'] },
  r_cargacorto: { falla: 'Sobrecarga en lo que alimenta la fuente', causa: 'La fuente se estabiliza al quitar la carga: hay un corto o consumo excesivo después de ella.', solucion: 'Alimenta esa carga con la fuente de laboratorio y corriente limitada. Inicia un diagnóstico de "Tarjeta de control".', repuestos: [] },
  r_schottky: { falla: 'Diodo Schottky del secundario en corto', causa: 'Exceso de corriente o temperatura.', solucion: 'Cámbialo por uno de igual o mayor voltaje y corriente. Renueva la pasta térmica y revisa los condensadores de salida.', repuestos: ['diodo schottky MBR20100', 'pasta térmica'] },
  r_capsec: { falla: 'Condensadores del secundario agotados', causa: 'ESR alta: dejan pasar el rizado de conmutación.', solucion: 'Cambia todos los electrolíticos de salida por baja ESR, 105 °C, igual capacitancia e igual o mayor voltaje.', repuestos: ['condensador low ESR 1000uF 16V 105C', 'condensador low ESR 470uF 25V'] },
  r_divisorfb: { falla: 'Divisor de realimentación alterado', causa: 'La referencia regula, pero una resistencia del divisor cambió de valor.', solucion: 'Mide las dos resistencias que llegan al pin de referencia. Vout = 2.5 × (1 + Rarriba / Rabajo). Cambia la que no cumpla.', repuestos: ['resistencias película metálica 1%'] },
  r_fb: { falla: 'Lazo de realimentación dañado', causa: 'TL431 u optoacoplador defectuoso.', solucion: 'Cambia ambos, son económicos. Al encender, mide primero la salida sin carga para descartar sobrevoltaje.', repuestos: ['TL431', 'optoacoplador PC817'] },

  r_rieles: { falla: 'Falta un riel de alimentación', causa: 'Fusible interno, puente o regulador de ese riel.', solucion: 'Mide desde el transformador hacia adelante. Antes de cambiar el fusible busca un corto en los transistores de salida.', repuestos: ['puente rectificador', 'fusible 250V', 'regulador LM7815'] },
  r_parlante: { falla: 'Bobina del parlante abierta', causa: 'Exceso de potencia o hilo cortado en el terminal.', solucion: 'Revisa el hilo flexible del cono, que se puede soldar. Si la bobina está abierta, cambia el parlante por uno de igual impedancia y potencia.', repuestos: ['parlante 4 ohm', 'parlante 8 ohm'] },
  r_mute: { falla: 'Amplificador en mute o standby', causa: 'La señal de control no libera la salida: transistor de mute, condensador o detección de audífonos.', solucion: 'Sigue el pin hasta su transistor o microcontrolador. Limpia el conector de audífonos, cuyo interruptor suele dejar el equipo en mute.', repuestos: ['transistor 2N3904', 'jack 3.5mm'] },
  r_previo: { falla: 'Falla antes de la etapa de potencia', causa: 'Potenciómetro, preamplificador, selector de entradas o módulo Bluetooth.', solucion: 'Repite la inyección de 1 kHz un paso más atrás cada vez. La etapa dañada es donde la señal deja de pasar. Limpia los potenciómetros con limpiacontactos.', repuestos: ['potenciómetro 50k', 'NE5532', 'limpiacontactos'] },
  r_ampli: { falla: 'Etapa de potencia dañada', causa: 'Integrado o transistores de salida sin amplificar, teniendo alimentación.', solucion: 'Revisa los condensadores de acople y bootstrap. Si están bien, cambia el integrado por la misma referencia y revisa su disipador.', repuestos: ['TDA2030', 'TPA3116', 'pasta térmica'] },
  r_fuenteaudio: { falla: 'Cable o fuente de audio', causa: 'El fallo sigue a la señal de entrada, no al amplificador.', solucion: 'Cambia el cable y revisa el conector de salida del equipo que reproduce.', repuestos: ['cable RCA', 'jack 3.5mm'] },
  r_salida: { falla: 'Transistor de salida o integrado con DC', causa: 'Uno de los lados de la salida está en corto o abierto.', solucion: 'No conectes el parlante: la DC lo quema. Prueba los transistores de salida con prueba de diodo, cámbialos por parejas y revisa sus drivers y resistencias de emisor.', repuestos: ['transistores TIP41C TIP42C', 'resistencia 0.22 ohm 5W'] },
  r_bias: { falla: 'Polarización de la etapa de salida', causa: 'Corriente de reposo muy baja: distorsión de cruce.', solucion: 'Revisa los diodos de polarización y el trimmer de bias. Ajusta la corriente de reposo según el manual, con el equipo caliente.', repuestos: ['trimmer 1k', 'diodo 1N4148'] },
  r_conorroto: { falla: 'Parlante deteriorado', causa: 'La señal eléctrica es limpia: el cono, la suspensión o la bobina rozan.', solucion: 'Presiona el cono con cuidado y de forma pareja. Si roza o la suspensión está rota, repara la suspensión o cambia el parlante.', repuestos: ['suspensión parlante', 'parlante 8 ohm'] },
  r_lazo: { falla: 'Zumbido externo', causa: 'Lazo de tierra o cable sin blindaje.', solucion: 'Conecta los equipos a la misma toma y usa cable blindado. Si persiste, usa un transformador aislador de audio. No elimines la tierra de protección.', repuestos: ['aislador de audio 3.5mm', 'cable blindado RCA'] },
  r_filtro: { falla: 'Filtrado de la fuente insuficiente', causa: 'Electrolíticos principales secos o un diodo del puente abierto.', solucion: 'Cambia los condensadores de filtro por igual o mayor voltaje y prueba el puente.', repuestos: ['condensador 4700uF 50V', 'puente rectificador'] },
  r_masas: { falla: 'Masa interna deficiente', causa: 'Soldadura fría o tornillo de masa flojo, o blindaje del potenciómetro suelto.', solucion: 'Resuelda los puntos de GND de entrada y potenciómetros. Aprieta y limpia el tornillo de masa del chasis.', repuestos: ['soldadura 60/40', 'flux'] },
  r_termica: { falla: 'Protección térmica o por impedancia', causa: 'Disipador suelto, ventilador detenido o parlantes de impedancia menor a la permitida.', solucion: 'Renueva la pasta térmica, prueba el ventilador con la fuente de laboratorio y mide la impedancia total conectada.', repuestos: ['pasta térmica', 'ventilador 12V'] },

  r_alim: { falla: 'Sin alimentación en la tarjeta', causa: 'Fuente, conector, fusible o diodo de protección antes del regulador.', solucion: 'Alimenta la tarjeta con la fuente de laboratorio en su entrada DC y corriente limitada. Si revive, repara la fuente original.', repuestos: ['conector JST', 'fusible SMD', 'diodo 1N4007'] },
  r_regulador: { falla: 'Regulador dañado', causa: 'Tiene entrada, no hay corto a la salida y no entrega voltaje.', solucion: 'Cámbialo por la misma referencia. Comprueba los condensadores de entrada y salida y, si es conmutado, su bobina.', repuestos: ['AMS1117 3.3V', 'LM7805', 'LM2596'] },
  r_corto: { falla: 'Componente en corto en el riel', causa: 'Casi siempre un condensador cerámico o un integrado.', solucion: 'Retira el componente y vuelve a medir la resistencia del riel. Si el corto desaparece, reemplázalo y prueba con corriente limitada.', repuestos: ['condensador cerámico 100nF', 'condensador cerámico 10uF'] },
  r_cortooculto: { falla: 'Corto sin punto caliente', causa: 'Corto de muy baja resistencia o repartido entre capas.', solucion: 'Mide la caída en mV entre puntos del riel mientras inyectas: el corto está donde el voltaje a GND es menor. Si no aparece, separa secciones levantando bobinas o ferritas.', repuestos: ['malla desoldadora', 'flux'] },
  r_cristal: { falla: 'Oscilador detenido', causa: 'Cristal golpeado, condensadores de carga abiertos o microcontrolador sin programa.', solucion: 'Cambia el cristal y sus dos condensadores. Si sigue sin oscilar, el microcontrolador puede estar dañado o configurado con reloj interno.', repuestos: ['cristal 16MHz', 'condensador cerámico 22pF'] },
  r_reset: { falla: 'Reset retenido', causa: 'Botón pegado, condensador con fuga o supervisor de voltaje activo.', solucion: 'Retira el botón o el condensador del pin RESET y mide de nuevo. Verifica la resistencia de pull-up, normalmente de 10 kΩ.', repuestos: ['pulsador táctil 6x6', 'resistencia 10k'] },
  r_firmware: { falla: 'Microcontrolador o firmware', causa: 'Alimentación, reloj y reset correctos: queda el programa o el propio chip.', solucion: 'Intenta reprogramarlo si tienes el firmware. Mira con el osciloscopio si hay actividad en TX o en el bus I2C. Sin firmware, conviene cambiar la tarjeta.', repuestos: ['programador ST-Link', 'adaptador USB TTL'] },
  r_condreg: { falla: 'Caídas en la alimentación', causa: 'Condensadores secos, fuente sin margen o cargas inductivas sin diodo de rueda libre.', solucion: 'Cambia los electrolíticos del riel, agrega 100 nF junto al microcontrolador y revisa el diodo en paralelo con cada relé o motor.', repuestos: ['condensador 470uF 25V', 'condensador cerámico 100nF', 'diodo 1N4007'] },
  r_pin: { falla: 'El microcontrolador no ordena la salida', causa: 'Pin dañado, condición de seguridad activa o una entrada (puerta, sensor) que bloquea la acción.', solucion: 'Revisa primero los sensores que autorizan la salida. Si todo lo permite y el pin no cambia, el pin está dañado.', repuestos: ['microswitch'] },
  r_driver: { falla: 'Driver o transistor de salida', causa: 'La orden llega, pero el transistor no conduce, o falta el voltaje común de los relés.', solucion: 'Mide el voltaje común de la bobina. Si existe, cambia el transistor o el ULN2003 y revisa el diodo de protección.', repuestos: ['ULN2003', 'transistor S8050', 'diodo 1N4148'] },
  r_rele: { falla: 'Bobina del relé abierta', causa: 'Recibe voltaje y no actúa.', solucion: 'Confirma la bobina en ohmios (unos 70 Ω para 5 V y 400 Ω para 12 V en relés pequeños). Cámbialo por igual voltaje, corriente y distribución de pines.', repuestos: ['relé 5V 10A', 'relé 12V 10A'] },
  r_contacto: { falla: 'Contactos del relé quemados', causa: 'Hacen clic, pero no conducen por el desgaste.', solucion: 'Cambia el relé. Si maneja motores o resistencias, elige uno con mayor corriente nominal.', repuestos: ['relé 12V 20A', 'relé 12V 30A'] },
  r_alimsens: { falla: 'Sensor sin alimentación', causa: 'Cable, conector o pista cortada.', solucion: 'Comprueba continuidad del cable y limpia el conector.', repuestos: ['conector JST', 'cable siliconado'] },
  r_sensor: { falla: 'Sensor dañado', causa: 'Tiene alimentación y su señal no responde.', solucion: 'Compara con la hoja de datos. Un NTC de 10 kΩ mide 10 kΩ a 25 °C y baja al calentarlo.', repuestos: ['termistor NTC 10k', 'sensor hall A3144'] },
  r_adc: { falla: 'Acondicionamiento o entrada del microcontrolador', causa: 'El sensor está bien, pero la lectura se altera entre él y el microcontrolador.', solucion: 'Mide el divisor, el pull-up y el condensador de filtro en la entrada. Verifica también la referencia de voltaje.', repuestos: ['resistencia 10k 1%', 'condensador cerámico 100nF'] },

  r_cable: { falla: 'Cable de alimentación partido', causa: 'Conductor cortado, casi siempre junto al enchufe o a la entrada del equipo.', solucion: 'Cambia el cable por uno de igual calibre, con prensaestopa. No lo empalmes con cinta.', repuestos: ['cable encauchetado 3x16', 'enchufe con polo a tierra'] },
  r_termico: { falla: 'Fusible térmico abierto', causa: 'Exceso de temperatura: termostato pegado, ventilación tapada o motor forzado.', solucion: 'Busca primero qué causó el calor. Cámbialo por la misma temperatura y corriente, con terminales a presión: si lo sueldas, se abre. No lo puentees.', repuestos: ['fusible térmico 192C 10A', 'fusible térmico 240C 10A'] },
  r_interruptor: { falla: 'Interruptor dañado', causa: 'Contactos quemados.', solucion: 'Cámbialo por uno de igual o mayor corriente a 125 V AC.', repuestos: ['interruptor basculante 15A 125V'] },
  r_resistencia: { falla: 'Resistencia calefactora abierta', causa: 'Fin de vida o punto caliente.', solucion: 'Cámbiala por una de igual voltaje, potencia y forma. Revisa los terminales, que suelen quedar quemados.', repuestos: ['resistencia calefactora 120V', 'terminal cerámico'] },
  r_termostato: { falla: 'Termostato abierto o sucio', causa: 'Contactos carbonizados.', solucion: 'Limpia los contactos con lija muy fina o cámbialo por uno de igual temperatura y corriente. No lo puentees.', repuestos: ['termostato KSD301'] },
  r_conexion: { falla: 'Conexión con alta resistencia', causa: 'Terminal flojo o recalentado entre el interruptor y la resistencia.', solucion: 'Busca terminales oscuros o plástico derretido. Cambia el terminal y el tramo de cable siliconado.', repuestos: ['terminal faston', 'cable siliconado alta temperatura'] },
  r_mecanico: { falla: 'Bloqueo mecánico', causa: 'Bujes secos, rodamiento dañado u objeto atascado.', solucion: 'Desarma, limpia y lubrica bujes con aceite liviano para máquinas. Cambia el rodamiento si tiene juego.', repuestos: ['rodamiento 608zz', 'aceite para bujes'] },
  r_escobillas: { falla: 'Escobillas gastadas o devanado abierto', causa: 'El carbón no hace contacto con el colector.', solucion: 'Cambia las escobillas si miden menos de 5 mm y limpia el colector. Si el devanado está abierto, busca un fusible térmico dentro del bobinado.', repuestos: ['escobillas carbón motor'] },
  r_capmotor: { falla: 'Condensador del motor agotado', causa: 'Perdió capacitancia y no hay par de arranque.', solucion: 'Cámbialo por igual capacitancia e igual o mayor voltaje AC.', repuestos: ['condensador ventilador 1.5uF 250V', 'condensador motor 450VAC'] },
  r_controlmotor: { falla: 'Control de velocidad', causa: 'El motor mide bien: falla el selector, el triac o el diodo de velocidades.', solucion: 'Mide el voltaje AC que llega al motor. Si no llega, prueba el selector y el triac.', repuestos: ['triac BT136', 'diac DB3', 'selector de velocidades'] },
  r_bobinado: { falla: 'Espiras en corto en el motor', causa: 'Mide continuidad, pero zumba, calienta y no arranca.', solucion: 'Compara la resistencia con la de un motor igual. Si es claramente menor o huele a quemado, cambia el motor.', repuestos: ['motor de repuesto'] },
  r_aislamiento: { falla: 'Fuga a la carcasa', causa: 'Humedad, resistencia blindada perforada o cable pelado contra el metal.', solucion: 'Desconecta secciones y repite la medida hasta ubicar la que tiene fuga. Una resistencia blindada con fuga se cambia, no se repara. Confirma que la tierra esté conectada.', repuestos: ['resistencia blindada 120V', 'cable siliconado', 'termoencogible'] },
  r_cortoentrada: { falla: 'Corto en la entrada', causa: 'Cable pelado, varistor o condensador de filtro en corto.', solucion: 'Desconecta el cable por dentro y mide de nuevo. Si el corto queda en el cable, cámbialo; si queda en el equipo, revisa varistor, condensador X y triac.', repuestos: ['varistor 14D241K', 'condensador X2 275V'] },
  r_breaker: { falla: 'Consumo de arranque o circuito cargado', causa: 'El equipo no tiene corto ni fuga medible con multímetro.', solucion: 'Pruébalo solo en otro circuito. Si dispara un GFCI, puede haber una fuga que solo aparece con 120 V y requiere un medidor de aislamiento.', repuestos: [] },
  r_soldadura: { falla: 'Falla térmica o soldadura fría', causa: 'Se abre al calentarse y vuelve al enfriarse.', solucion: 'Revisa con lupa las soldaduras de relés, conectores y componentes grandes. Resuelda las que tengan un anillo oscuro y prueba en caliente.', repuestos: ['soldadura 60/40', 'flux'] },
};

// Guía rápida que se muestra en el módulo.
export const EQUIPO = [
  ['Multímetro', 'Roja en V/Ω para voltaje, resistencia, diodo, continuidad y capacitancia. Cámbiala a mA o 10A solo para corriente y devuélvela al terminar. Máximo 1000 V DC o 750 V AC.'],
  ['Osciloscopio', 'Usa 10X en la sonda y en el canal. En 1X no pases de 80 V. En 10X el manual indica hasta 800 V, con un tope de ±400 V en el conector BNC. Las dos pinzas de GND están unidas por dentro: conéctalas al mismo punto.'],
  ['Generador', '1 Hz a 50 kHz y 0.1 a 3.0 V. Ponle un condensador de 1 µF en serie si el punto tiene voltaje DC.'],
  ['Fuente de laboratorio', 'Ajusta voltaje y límite de corriente antes de conectar. Empieza con el límite bajo y súbelo si hace falta.'],
];
