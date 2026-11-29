/**
 * main.js — Bootstrap de Repique Code
 */

import { initHands, detectarManos, calcularGestos, detectarVictoria, lateralidad } from './hands.js';
import { renderFrame } from './render.js';
import { setModoAcordes, sonarAcorde, setRasguido, setEspiral, actualizarEspiral, setComplementoNota, setInvertirTercera, startAudio, startNotas, startSonidos, stopAudio, setVolumen, actualizarBPM, actualizarFiltro, actualizarArea, actualizarNota, resetTracks, setModoTecno, actualizarWow, resetNotaAcid, resumeContextSync, cambiarRitmo, BANCO_PATRONES, CANDOMBE_REAL_IDX, efectoTechnoDrop, efectoRiser, efectoStab, efectoImpacto, efectoArpegio, efectoLaser, efectoShimmer, efectoPluck, efectoSweep, efectoEscaleraSube, efectoEscaleraBaja, armarLooper, pararLooper, onLooperEstado, getLooperEstado, dispararGesto, GESTOS_BAILE, getAsignaciones, setAsignacion, previewSonido, setFamilia, getFamilia, FAMILIAS, getBiblioteca, exportarConfig, importarConfig } from './audio.js';
import { state } from './state.js';
import { TONALIDADES, GRADO_POR_FORMA, GRADO_POR_FORMA_CANTAR, frecuenciasAcorde, nombreAcorde, inversionAplica } from './acordes.js';
import { INSTRUMENTOS, setInstrumento, getInstrumento } from './audio.js';

const video         = document.getElementById('video');
const canvas        = document.getElementById('canvas');
const ctx           = canvas.getContext('2d');
const canvasPaint   = document.getElementById('canvas-paint');
const ctxPaint      = canvasPaint.getContext('2d');
const btnStart      = document.getElementById('btn-start');
const btnPaint      = document.getElementById('btn-paint');
const volInput      = document.getElementById('volume');
const status        = document.getElementById('status');
const lockIndicator = document.getElementById('lock-indicator');
const paleta        = document.getElementById('paleta');
const btnLimpiar    = document.getElementById('btn-limpiar');
const colorBtns     = document.querySelectorAll('.color-btn');
const btnRitmo      = document.getElementById('btn-ritmo');
const menuRitmo     = document.getElementById('menu-ritmo');
const ritmoBtns     = document.querySelectorAll('.ritmo-btn');
const paletaMusica  = document.getElementById('paleta-musica');
const btnNotas      = document.getElementById('btn-notas');
const btnCantar     = document.getElementById('btn-cantar');
const panelEl       = document.getElementById('panel');
const filaTono      = document.getElementById('fila-tono');
const btnTono       = document.getElementById('btn-tono');
const registroNombre = document.getElementById('registro-nombre');
const menuTono      = document.getElementById('menu-tono');
const menuTonoGrilla = document.getElementById('menu-tono-grilla');
const filaInstrumento  = document.getElementById('fila-instrumento');
const btnInstrumento   = document.getElementById('btn-instrumento');
const menuInstrumento  = document.getElementById('menu-instrumento');
const menuInstLista    = document.getElementById('menu-instrumento-lista');
const vinculosCanvas = document.getElementById('vinculos-canvas');
const vinculosCtx    = vinculosCanvas.getContext('2d');

async function init() {
  // Nunca dejar los canvas en 0: si la página carga oculta o dentro de un
  // iframe que todavía no tiene tamaño, innerWidth es 0, y un canvas de ancho 0
  // hace que drawImage lance. Eso rompía guardar en silencio — la excepción
  // mataba el handler antes de abrir el cartel, así que el botón no hacía nada.
  function redimensionar() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    canvas.width          = w;
    canvas.height         = h;
    canvasPaint.width     = w;
    canvasPaint.height    = h;
    vinculosCanvas.width  = w;
    vinculosCanvas.height = h;
  }
  redimensionar();
  window.addEventListener('resize', redimensionar);

  // Webcam
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user', frameRate: { ideal: 30 } },
      audio: false,
    });
    video.srcObject = stream;
    await new Promise((r) => video.addEventListener('loadeddata', r, { once: true }));
    await video.play();
    status.textContent = 'Cargando modelo…';
  } catch (err) {
    status.textContent = 'Error: sin acceso a la cámara';
    console.error('[Repique Code] Webcam:', err);
    return;
  }

  // MediaPipe
  try {
    await initHands();
    status.textContent = '';
    btnStart.disabled = false;
  } catch (err) {
    status.textContent = 'Error cargando MediaPipe';
    console.error('[Repique Code] MediaPipe:', err);
    return;
  }

  // ── Debounce de forma (cuadrilátero) ────────────────────────────────────────
  const FRAMES_FORMA = 4;
  let formaCandidato = null;
  let framesCandidato = 0;
  let formaConfirmada = null;
  let enModoTecno = false;
  let areaHold = 0;
  const AREA_HOLD_MAX = 10;

  // ── Voz de notas sin "Arrancar" ─────────────────────────────────────────────
  // En modo música la nota de la forma suena en cuanto la forma aparece: no hay
  // que pulsar nada. "Arrancar" queda para el ritmo, que es lo que agrega.
  // Los navegadores no abren el audio hasta que el usuario toca algo, así que
  // se intenta desde tres lados: al entrar a música, al primer toque en la
  // página, y en cada intento de forma (con un respiro entre reintentos).
  let notasAuto     = true; // "Parar" lo apaga: silencio es silencio
  let _ultimoIntento = 0;
  const REINTENTO_NOTAS = 400; // ms

  function asegurarNotas() {
    if (state.notasIniciadas || !notasAuto) return;
    const ahora = performance.now();
    if (ahora - _ultimoIntento < REINTENTO_NOTAS) return;
    _ultimoIntento = ahora;
    startNotas();
  }

  // ── Modo acordes ────────────────────────────────────────────────────────────
  // Cada forma es un acorde de la tonalidad, y el tercio de pantalla donde esté
  // el centro de la figura decide el registro.
  // Música ENTRA EN ACORDES. Es lo que la gente quiere hacer con esto —
  // acompañar algo — y la nota suelta es el caso raro, no al revés. El botón de
  // la paleta es el de notas: apagado = acordes.
  let modoAcordes  = true;
  // Modo cantar (19 nov 2026): acordes, pero los de guitarra (GRADO_POR_FORMA_CANTAR)
  // y con rasguido. Sólo existe dentro de acordes: pasar a notas lo apaga.
  let modoCantar   = false;
  let tonalidad    = 'C';
  let registroTono = 'medio';
  let vistaAcordes = null;   // lo que render.js pinta arriba a la derecha

  // Fronteras de los tres tercios (0 = arriba de la pantalla) con MARGEN de
  // histéresis: se sube cruzando por arriba y se baja cruzando por abajo. Sin
  // esto, una mano temblando en la frontera saltaría de registro sin parar.
  const LIM_AGUDO = 0.36;
  const LIM_GRAVE = 0.64;
  const MARGEN    = 0.04;

  function registroDe(cy) {
    if (registroTono === 'agudo' && cy > LIM_AGUDO + MARGEN) registroTono = 'medio';
    else if (registroTono === 'grave' && cy < LIM_GRAVE - MARGEN) registroTono = 'medio';
    if (registroTono === 'medio') {
      if (cy < LIM_AGUDO - MARGEN)      registroTono = 'agudo';
      else if (cy > LIM_GRAVE + MARGEN) registroTono = 'grave';
    }
    return registroTono;
  }

  // Compromiso por TIEMPO y por lecturas, las dos cosas a la vez. Sólo por
  // cuadros, el instrumento respondería distinto en cada máquina (4 cuadros son
  // 60 ms en un portátil y 260 en un teléfono). Sólo por tiempo, en una cámara
  // lenta 100 ms podrían ser UNA lectura, o sea comprometerse con lo primero
  // que se vio. Pidiendo las dos, se comporta igual en las dos máquinas.
  const ACORDE_MS      = 100; // hay que sostener la forma esto
  const ACORDE_LECTURAS = 3;  // ...y verla al menos estas veces
  const ACORDE_GRACIA  = 50;  // si el detector pierde la mano, no cortar el acorde
  // En cantar, una pinza sola espera más: para hacer las dos pinzas casi siempre
  // se cierra una mano antes que la otra, y sin esta espera sonaría un instante
  // el acorde de esa pinza sola antes de la tónica.
  const ACORDE_MS_PINZA = 230;
  // ?diag=1: lectura en pantalla de qué ve el reconocedor (ángulos, pinzas,
  // demora del último acorde), para diagnosticar figuras que no entran.
  const DIAG = new URLSearchParams(location.search).has('diag');
  // Los dedos (mayores, meñique) se comprometen aparte y más rápido que la
  // figura: antes, cualquier cambio del mayor mientras se armaba la figura
  // reiniciaba la espera entera, y un dedo corazón relajado que entraba y salía
  // del umbral podía demorar el acorde varias veces 100 ms.
  const ACORDE_MS_DEDOS = 60;
  const ACORDE_LECTURAS_DEDOS = 2;
  let _acCandidato = null, _acDesde = 0, _acLecturas = 0;
  let _acFigura = null, _acFigDesde = 0, _acFigLecturas = 0;
  let _acVistoEn   = 0;
  // Para la lectura de diagnóstico (?diag=1): lo que tardó en entrar el último
  // acorde, desde que la figura se vio por primera vez.
  let _acDemora = null;
  let _acSonando   = null;
  const mismoAcorde = (a, b) => a && b && a.grado === b.grado
    && a.registro === b.registro && a.complemento === b.complemento
    && a.invertido === b.invertido;

  // Cuándo entró el último cambio DE VERDAD. Lo marcan los dos modos en el
  // punto exacto en que el sonido cambia, así que el brillo de la figura no
  // puede desincronizarse de lo que se oye. Sólo lo usa el dibujo.
  let _registradoEn = -1e9;
  let _complNota    = 0;
  let _invNota      = false;
  // Último instante en que las dos manos formaron una figura de música. Mientras
  // se toca, el puntero no se enciende: con el mayor y el meñique arriba, el
  // anular sube solo y la mano derecha queda «abierta», que es la llave del
  // puntero — sin esto, tocar cerca de los botones haría aparecer la flecha.
  let _formaVistaEn = -1e9;
  const PUNTERO_TRAS_FORMA_MS = 400;

  // ── Cadencia del reconocedor ─────────────────────────────────────────────
  // Cada cuánto se puede cambiar de forma y que el instrumento llegue a
  // tomarla. NO es un tempo musical: es el techo físico del aparato, y hay que
  // MEDIRLO porque depende de la máquina — 3 lecturas son 100 ms en un portátil
  // a 30 fps y 250 en un teléfono a 12. Fijar un número aquí sería mentir en la
  // mitad de los dispositivos, que es justo lo que ACORDE_MS+ACORDE_LECTURAS
  // evita en el reconocimiento.
  const HOLGURA_MS = 260;  // lo que se tarda en LLEVAR las manos a la forma
                           // nueva; el reconocedor sólo cuenta desde que
                           // llegaste, así que sin esto el ciclo iría más rápido
                           // de lo que un brazo puede seguir
  // Ese mínimo es el techo físico: ir más rápido es perder cambios. Pero el
  // latido NO va al techo — al techo se lee como un aparato cargando. Va a un
  // paso humano: 4,8 s son ~12 respiraciones por minuto, el borde tranquilo de
  // una persona en reposo, y a la vez dos compases a 100 bpm, que es la unidad
  // más natural para cambiar de acorde. No queda enganchado al transporte (el
  // ritmo puede estar parado); simplemente dura lo mismo.
  const RESPIRO_MS = 4800;
  let _msCuadro = 33;      // media móvil del cuadro real
  let _faseRespiro = 0;

  /** El latido, en continuo. `dt` en segundos, como lo entrega el loop. */
  function pasoRespiro(dt) {
    const ms = dt * 1000;
    _msCuadro += (ms - _msCuadro) * 0.05;
    // El techo sigue de red: si la máquina fuera tan lenta que el reconocedor
    // no llegara ni a este paso, manda el reconocedor y el latido no puede
    // prometer algo que el aparato no cumple. Hoy no llega a activarse nunca
    // —haría falta una cámara por debajo de 2 fps— pero es gratis dejarlo.
    const techo = (Math.max(ACORDE_MS, ACORDE_LECTURAS * _msCuadro) + HOLGURA_MS) * 2;
    const ciclo = Math.max(RESPIRO_MS, techo);
    _faseRespiro = (_faseRespiro + ms / ciclo) % 1;
    return { fase: _faseRespiro, ms: ciclo };
  }

  function resetAcordes() {
    _acCandidato = null; _acLecturas = 0; _acSonando = null;
    _acFigura = null; _acFigLecturas = 0;
    vistaAcordes = modoAcordes ? { activo: true } : null;
  }

  // ── Espiral: manos cruzadas en acordes ─────────────────────────────────────
  // Entra con 4 lecturas seguidas de los dos triángulos y sale cuando la
  // figura falta ESPIRAL_SALIDA_MS (un parpadeo del detector no la corta).
  const ESPIRAL_LECTURAS   = 4;
  const ESPIRAL_SALIDA_MS  = 220;
  let _espLecturas = 0;
  let _espVistaEn  = 0;
  let _espActiva   = false;

  function pasoEspiral(forma, centroY, ancho, ahora) {
    const cruzadas = forma === 'dos_triangulos';
    if (cruzadas) { _espLecturas++; _espVistaEn = ahora; } else _espLecturas = 0;
    if (!_espActiva && cruzadas && _espLecturas >= ESPIRAL_LECTURAS) {
      // Arpegia el último acorde que sonó; si todavía no sonó ninguno, el I
      const a = _acSonando || { grado: 'I', registro: 'medio', complemento: 0, invertido: false };
      setEspiral(true, frecuenciasAcorde(tonalidad, a.grado, a.registro, a.complemento, a.invertido));
      _espActiva = true;
      _registradoEn = ahora;
      const base = nombreAcorde(tonalidad, a.grado, a.complemento, a.invertido);
      vistaAcordes = { activo: true, cifrado: 'Espiral', nombre: `sobre ${base.cifrado}`, registro: 'más alto, más brillo' };
    } else if (_espActiva && !cruzadas && ahora - _espVistaEn > ESPIRAL_SALIDA_MS) {
      setEspiral(false);
      _espActiva = false;
      if (_acSonando) {
        const n = nombreAcorde(tonalidad, _acSonando.grado, _acSonando.complemento, _acSonando.invertido);
        vistaAcordes = { activo: true, ...n, registro: _acSonando.registro };
      }
    }
    if (_espActiva && cruzadas) actualizarEspiral(centroY, ancho);
  }

  function pasoAcordes(forma, centroY, ahora, complemento, invertido = false) {
    const grado = forma ? (modoCantar ? GRADO_POR_FORMA_CANTAR : GRADO_POR_FORMA)[forma] : null;
    // En un suspendido el meñique no cambia nada (no hay tercera): se descarta
    // para que no cuente como cambio ni destelle sobre un sonido idéntico.
    const inv = !!(grado && invertido && inversionAplica(grado, complemento));
    const lectura = grado ? { grado, registro: registroDe(centroY), complemento, invertido: inv } : null;

    if (lectura) _acVistoEn = ahora;
    // Dentro de la gracia no se toca nada: sostiene lo último que sonaba
    if (!lectura) {
      if (ahora - _acVistoEn >= ACORDE_GRACIA) {
        _acCandidato = null; _acLecturas = 0; _acFigura = null; _acFigLecturas = 0;
      }
      return;
    }

    // Dos esperas a la vez: la FIGURA (grado y registro) con la espera de
    // siempre, y los DEDOS (el acorde entero) con una más corta. Cambiar un
    // dedo no reinicia la espera de la figura.
    if (!_acFigura || _acFigura.grado !== lectura.grado || _acFigura.registro !== lectura.registro) {
      _acFigura = { grado: lectura.grado, registro: lectura.registro };
      _acFigDesde = ahora; _acFigLecturas = 0;
    }
    _acFigLecturas++;
    if (!mismoAcorde(_acCandidato, lectura)) { _acCandidato = lectura; _acDesde = ahora; _acLecturas = 0; }
    _acLecturas++;

    const espera = (modoCantar && (forma === 'la' || forma === 'si')) ? ACORDE_MS_PINZA : ACORDE_MS;
    if (ahora - _acFigDesde < espera || _acFigLecturas < ACORDE_LECTURAS) return;
    if (ahora - _acDesde < Math.min(espera, ACORDE_MS_DEDOS) || _acLecturas < ACORDE_LECTURAS_DEDOS) return;

    // Comparar el ACORDE que va a sonar, no el gesto: si la mano tiembla entre
    // dos posturas que dan lo mismo, no pasa absolutamente nada.
    if (mismoAcorde(_acSonando, lectura)) return;
    if (!_acSonando || _acSonando.grado !== lectura.grado || _acSonando.registro !== lectura.registro) {
      _acDemora = Math.round(ahora - _acFigDesde);
    }
    _acSonando = { ...lectura };
    _registradoEn = ahora;
    sonarAcorde(frecuenciasAcorde(tonalidad, lectura.grado, lectura.registro, lectura.complemento, lectura.invertido));
    const n = nombreAcorde(tonalidad, lectura.grado, lectura.complemento, lectura.invertido);
    vistaAcordes = { activo: true, ...n, registro: lectura.registro };
    registroNombre.textContent = lectura.registro;
  }

  // Cualquier toque en la página vale como permiso para abrir el audio
  ['pointerdown', 'touchend', 'keydown'].forEach(ev =>
    document.addEventListener(ev, () => {
      resumeContextSync();
      if (!state.audioIniciado) asegurarNotas();
    }, { passive: true })
  );

  // ── Lock de tempo/tono ───────────────────────────────────────────────────────
  const FRAMES_DOS_PINZAS = 8;
  const FRAMES_VICTORIA   = 8;
  let locked = false;
  let dosPinzasCount  = 0;
  let dosPinzasActivo = false;
  let victoriaCount   = 0;
  let victoriaActivo  = false;

  // ── Sliders de tempo y filtro ────────────────────────────────────────────────
  let _bpmTarget   = 120;
  let _filtroT     = 0.73; // ≈ 4000 Hz, estado inicial del filtro
  // Tempo y graves ya no tienen candado porque ya no hay nada que trabar: los
  // gestos no los tocan. Solo se mueven arrastrando sus sliders con el ratón.

  // ── Vínculos ─────────────────────────────────────────────────────────────────
  const FRAMES_SHAKA  = 15;
  const SAT_MIN_SPEED  = 420;  // px/s — necesita un flick deliberado y rápido
  const SAT_JERK_RATIO = 3.5;  // speed actual debe ser 3.5× el promedio reciente (contraste claro)
  const SAT_COOLDOWN   = 500;  // ms entre lanzamientos
  let shakaCount      = 0;
  let shakaActivo     = false;
  let vinculosVisible = false;
  let _prevPointers   = []; // [{ x, y, speeds:[] }] — una entrada por mano señalando
  let _lastSatTime    = 0;

  function setLocked(val) {
    locked = val;
    lockIndicator.textContent   = locked ? '🔒' : '';   // sólo el candado: el texto tapaba la nota (19 nov 2026)
    lockIndicator.style.opacity = locked ? '0.7' : '0';
  }

  // ── Modo pintar ──────────────────────────────────────────────────────────────
  // El orden DEBE coincidir con los botones de #fila-colores en index.html
  const COLORES_PINCEL = [
    '#e63946', '#ff6b35', '#f4d03f', '#a3e635', '#27ae60', '#2dd4bf',
    '#38bdf8', '#4a90e2', '#a855f7', '#ec4899', '#ffffff', '#C44A1A',
    // El negro va ÚLTIMO y su botón vive fuera de #fila-colores, junto a
    // «arcoíris»: como está después en el DOM, querySelectorAll('.color-btn')
    // le sigue asignando este índice.
    '#000000',
  ];
  // Versión translúcida para la brocha, derivada del pincel
  const COLORES_BROCHA = COLORES_PINCEL.map(hex => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},0.22)`;
  });

  // ── Estilos, tamaños y espejo ────────────────────────────────────────────────
  const TAM_LINEA    = [3, 6, 12];   // s / m / l
  const TAM_BROCHA   = [20, 32, 52];
  // ── Fractales ────────────────────────────────────────────────────────────────
  // Un botón de una letra por geometría (o h n r c t), como los tamaños s/m/l.
  // El orden DEBE coincidir con los `data-frac` de #fila-fractales en index.html.
  // `paso` es cada cuántos px recorridos se estampa un árbol y `largo` el de la
  // primera rama: el paso es siempre ~2.5× el largo a propósito, porque si se
  // estampa más seguido los árboles se solapan y el trazo se lee como una
  // escalera en vez de como ramas. `tallo` es el grosor de la línea continua
  // respecto al trazo normal: el rayo lo lleva muy fino porque si no el tallo
  // pesa más que el relámpago y lo tapa.
  const FRACTALES = [
    { id: 'circulos',  paso: [34, 52, 80], largo: [ 9, 14, 22], tallo: 0.28 },
    { id: 'helecho',   paso: [30, 48, 76], largo: [12, 20, 32], tallo: 0.35 },
    { id: 'copo',      paso: [34, 54, 84], largo: [10, 16, 26], tallo: 0.30 },
    { id: 'rayo',      paso: [30, 46, 70], largo: [ 8, 13, 20], tallo: 0.14 },
    { id: 'coral',     paso: [24, 38, 58], largo: [11, 17, 27], tallo: 0.30 },
    { id: 'triangulo', paso: [32, 50, 78], largo: [11, 18, 29], tallo: 0.25 },
  ];
  let fractalIdx = 0;
  const BARRIDO_FRACTAL = 0.42;      // ~24° de inclinación hacia atrás, tipo helecho
  let estiloActual = 'linea';        // linea | neon | fractal | arcoiris
  let tamIdx       = 1;
  let espejoModo   = 2;              // 0 = no · 1 = espejo ×2 · 2 = mandala ×6
                                     // Arranca en mandala: el primer garabato ya
                                     // sale simétrico y con forma, sin saber nada.
  let _hue         = 0;              // estado del arcoíris

  // ── Deshacer (snapshots del buffer) ──────────────────────────────────────────
  const SNAPSHOTS_MAX = 4;
  let _snapshots = [];
  function guardarSnapshot() {
    const c = document.createElement('canvas');
    c.width  = bufCanvas.width;
    c.height = bufCanvas.height;
    c.getContext('2d').drawImage(bufCanvas, 0, 0);
    _snapshots.push(c);
    if (_snapshots.length > SNAPSHOTS_MAX) _snapshots.shift();
  }
  let modoPintar     = false;  // la app abre en modo música (19 nov 2026)
  let colorIdx       = 0;
  // Pintura viva: el dibujo late con el beat del secuenciador
  let _pulse         = 0;  // envolvente 1→0 que dispara cada negra
  let _lastStepPulse = -2;

  // ── Modo baile: efectos reactivos al movimiento y al beat ───────────────────
  let modoBaile    = false;
  let efectoActual = 'orbe'; // estela | quetzal | particulas | fuego | rayo | ondas | orbe | galaxia
  let _beatBaile   = false;    // flanco de beat para los efectos (lo consume renderBaile)
  let _hueBaile    = 200;
  let _baileHands  = [];       // [{x, y, vx, vy, speed, trail:[{x,y}]}]
  let _parts       = [];       // partículas vivas
  let _ondas       = [];       // círculos en expansión
  let _estrellas   = [];       // estrellas de la galaxia
  // Gestos-efecto: movimientos de baile que disparan sonidos electrónicos
  let _coolGesto     = { drop: 0, riser: 0, stab: 0, impact: 0, arp: 0, laser: 0, cielo: 0, escalera: 0, derDer: 0, derIzq: 0, izqDer: 0, izqIzq: 0 };
  let _cieloFrames   = 0;             // frames con las dos manos al cielo
  let _halos         = [];            // anillos localizados al disparar un gesto
  let _distManosPrev = null;          // distancia entre palmas en el frame anterior
  let ultimoPtoBuf   = null;
  let ultimoGesture  = null;

  // Offscreen buffer — mismo tamaño que canvas para coords 1:1
  const bufCanvas = document.createElement('canvas');
  const bufCtx    = bufCanvas.getContext('2d');
  function sincBuf() {
    // Sólo redimensionar si cambió (evita borrar el dibujo)
    if (bufCanvas.width !== canvas.width || bufCanvas.height !== canvas.height) {
      // Guardar contenido, redimensionar, restaurar
      const tmp = document.createElement('canvas');
      tmp.width  = bufCanvas.width;
      tmp.height = bufCanvas.height;
      tmp.getContext('2d').drawImage(bufCanvas, 0, 0);
      bufCanvas.width  = canvas.width;
      bufCanvas.height = canvas.height;
      bufCtx.drawImage(tmp, 0, 0);
    }
  }

  /**
   * Detecta el gesto de pintura en una mano.
   * 'dibujar' → solo índice extendido (señalar)
   * 'brocha'  → índice + medio + anular extendidos
   * null      → gesto no reconocido
   */
  function detectarGesturePintura(mano) {
    const ext = (tip, pip) => mano[tip].y < mano[pip].y - 0.025;
    const idxE = ext(8,  6);
    const midE = ext(12, 10);
    const rinE = ext(16, 14);
    const pinE = ext(20, 18);
    if (idxE && midE && rinE && !pinE) return 'brocha';
    if (idxE && !midE && !rinE && !pinE) return 'dibujar';
    return null;
  }

  /** Índice extendido (señalar) — sin importar los demás dedos */
  function indiceApunta(mano) {
    return mano[8].y < mano[6].y - 0.02;
  }

  // ── Puntero de mano: mano abierta → flecha en el índice, pinza → clic ────────
  // La pinza sola no alcanzaba como disparador: ya toca La/Si en modo música. La
  // llave es abrir la mano entera, que no la usa ningún otro gesto.
  const punteroEl = document.getElementById('puntero');
  const PUNTERO_ON_FRAMES  = 3;     // frames de mano abierta para encenderlo
  const PUNTERO_OFF_FRAMES = 12;    // frames sin gesto válido para apagarlo
  const PINZA_CIERRA = 0.055;       // pulgar-índice: por debajo, clic
  const PINZA_ABRE   = 0.080;       // histéresis, si no un clic se repite solo

  // Sólo la mano derecha maneja el puntero. VERIFICADO CON CÁMARA (5 ago 2026):
  // MediaPipe reporta 'Right' para la mano derecha real con el video tal como lo
  // entrega esta app. La documentación dice que la etiqueta supone imagen
  // espejada, lo que hacía esperar lo contrario — no es así. No "corregir" esto
  // por lo que dicen los docs: se probó y responde a la mano correcta.
  const MANO_DERECHA = 'Right';

  // …y sólo cerca de los controles. Fuera de estas cajas el puntero ni aparece,
  // así la mano queda libre para tocar, pintar y bailar en el resto de la pantalla.
  const ZONAS_PUNTERO = [
    'panel', 'tempo-slider-wrap', 'filtro-slider-wrap', 'menu-ritmo',
    'ritmo-viz', 'config-sonidos', 'guia-detalle-panel', 'btn-vinculos',
    // La barra del mapa de manos: para poder cerrarlo con la pinza.
    'mapa-barra', 'acordes-barra',
    // El cartel de guardado va acá o la persona no puede aceptarlo con la mano:
    // en la instalación nadie toca el ordenador, y decidir si se publica su
    // propia imagen es justo lo último que debería obligar a agacharse al teclado.
    'cartel-caja',
    // Y el resultado, por lo mismo: hay que poder cerrarlo y seguir dibujando.
    'res-caja',
  ];
  const MARGEN_ZONA = 45;

  function _enZonaBotones(sx, sy) {
    for (const id of ZONAS_PUNTERO) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue; // oculto → no cuenta
      if (sx >= r.left - MARGEN_ZONA && sx <= r.right  + MARGEN_ZONA &&
          sy >= r.top  - MARGEN_ZONA && sy <= r.bottom + MARGEN_ZONA) return true;
    }
    return false;
  }
  let _punteroActivo = false;
  let _punteroOn     = 0;
  let _punteroOff    = 0;
  let _punteroPinza  = false;
  let _punteroTarget = null;

  const _distPulgarIndice = m => Math.hypot(m[4].x - m[8].x, m[4].y - m[8].y);
  const _ext = (m, tip, pip) => m[tip].y < m[pip].y - 0.02;

  /** Mano abierta: los cuatro dedos extendidos y el pulgar lejos del índice */
  function manoAbierta(m) {
    return _ext(m, 8, 6) && _ext(m, 12, 10) && _ext(m, 16, 14) && _ext(m, 20, 18)
        && _distPulgarIndice(m) > 0.12;
  }

  /** Al hacer la pinza el índice baja, pero medio/anular/meñique siguen arriba */
  function manoSostienePuntero(m) {
    return _ext(m, 12, 10) && _ext(m, 16, 14) && _ext(m, 20, 18);
  }

  function _marcarTarget(el) {
    if (el === _punteroTarget) return;
    if (_punteroTarget) {
      _punteroTarget.classList.remove('puntero-sobre');
      _punteroTarget.dispatchEvent(new MouseEvent('mouseout',   { bubbles: true }));
      _punteroTarget.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    }
    _punteroTarget = el;
    if (el) {
      el.classList.add('puntero-sobre');
      // Varios menús (ritmos, viz) se abren por mouseover, no por :hover de CSS
      el.dispatchEvent(new MouseEvent('mouseover',  { bubbles: true }));
      el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
    }
  }

  function apagarPuntero() {
    _punteroActivo = false;
    _punteroOn = 0; _punteroOff = 0;
    _punteroPinza = false;
    punteroEl.classList.remove('visible', 'pinza');
    _marcarTarget(null);
    _reiniciarPuno();
  }

  /** Primera mano derecha que cumpla `test` y esté sobre la zona de controles */
  function _candidataPuntero(manos, test) {
    for (let i = 0; i < manos.length; i++) {
      if (lateralidad(i) !== MANO_DERECHA) continue;
      const m = manos[i];
      if (!test(m)) continue;
      // Canvas espejado: la X se invierte igual que en el render
      const sx = (1 - m[8].x) * window.innerWidth;
      const sy = m[8].y * window.innerHeight;
      if (!_enZonaBotones(sx, sy)) continue;
      return { m, sx, sy };
    }
    return null;
  }

  /**
   * Actualiza el puntero y devuelve la mano que lo maneja (o null), para que el
   * modo activo la excluya de sus propios gestos.
   */
  function actualizarPuntero(manos) {
    // Encender exige la mano abierta entera; una vez encendido basta con
    // sostener medio/anular/meñique, que son los que quedan arriba al pinzar.
    const c = _candidataPuntero(manos, _punteroActivo ? manoSostienePuntero : manoAbierta);

    if (!_punteroActivo) {
      if (!c) { _punteroOn = 0; return null; }
      // Tocando música no se enciende (ver PUNTERO_TRAS_FORMA_MS)
      if (!modoPintar && !modoBaile && performance.now() - _formaVistaEn < PUNTERO_TRAS_FORMA_MS) {
        _punteroOn = 0; return null;
      }
      if (++_punteroOn < PUNTERO_ON_FRAMES) return null;
      _punteroActivo = true;
      _punteroOff = 0;
      punteroEl.classList.add('visible');
    }

    if (!c) {
      if (++_punteroOff >= PUNTERO_OFF_FRAMES) apagarPuntero();
      return null;
    }
    _punteroOff = 0;

    punteroEl.style.transform = `translate(${c.sx}px, ${c.sy}px)`;

    // El puntero tiene pointer-events:none, así que nunca se encuentra a sí mismo
    const bajo = document.elementFromPoint(c.sx, c.sy);
    _marcarTarget(bajo ? bajo.closest('button, a[href]') : null);

    const d = _distPulgarIndice(c.m);
    if (!_punteroPinza && d < PINZA_CIERRA) {
      _punteroPinza = true;
      punteroEl.classList.add('pinza');
      if (_punteroTarget) _punteroTarget.click();
    } else if (_punteroPinza && d > PINZA_ABRE) {
      _punteroPinza = false;
      punteroEl.classList.remove('pinza');
    }

    // Segunda vía de clic: la mano izquierda abierta que se cierra en puño.
    // La derecha sólo apunta y no tiene que deformarse para clicar, así la
    // flecha no se mueve justo en el momento del clic (con la pinza el índice
    // baja y la flecha se corre).
    _clicConPuno(manos);
    return c.m;
  }

  // ── Clic con la otra mano: 🖐 izquierda abierta → ✊ puño = clic ─────────────
  // Dos estados: «armado» (se vio la mano abierta) y «disparado» (ya hizo clic;
  // hay que volver a abrir la mano para el siguiente). Sin esto, un puño
  // sostenido clicaría en cada fotograma.
  const PUNO_ABIERTA_FRAMES = 3;   // frames de mano abierta para armar
  const PUNO_CERRADA_FRAMES = 2;   // frames de puño para disparar
  let _punoArmado   = false;
  let _punoAbierta  = 0;
  let _punoCerrada  = 0;
  let _manoClicador = null;        // la izquierda, para sacarla del resto

  /** Puño: las cuatro puntas más cerca de la muñeca que su nudillo medio.
   *  Se mide contra la muñeca y no por altura, así vale con la mano girada. */
  function manoPuno(m) {
    const dw = i => Math.hypot(m[i].x - m[0].x, m[i].y - m[0].y);
    return dw(8) < dw(6) && dw(12) < dw(10) && dw(16) < dw(14) && dw(20) < dw(18);
  }

  function _reiniciarPuno() {
    _punoArmado = false; _punoAbierta = 0; _punoCerrada = 0; _manoClicador = null;
  }

  function _clicConPuno(manos) {
    let izq = null;
    for (let i = 0; i < manos.length; i++) {
      if (lateralidad(i) !== MANO_DERECHA) { izq = manos[i]; break; }
    }
    _manoClicador = izq;
    if (!izq) { _punoArmado = false; _punoAbierta = 0; _punoCerrada = 0; return; }

    if (manoAbierta(izq)) {
      _punoCerrada = 0;
      if (++_punoAbierta >= PUNO_ABIERTA_FRAMES) _punoArmado = true;
    } else if (manoPuno(izq)) {
      _punoAbierta = 0;
      if (_punoArmado && ++_punoCerrada >= PUNO_CERRADA_FRAMES) {
        _punoArmado = false;
        _punoCerrada = 0;
        if (_punteroTarget) _punteroTarget.click();
        // Mismo destello rojo que la pinza, para que se vea que clicó
        punteroEl.classList.add('pinza');
        setTimeout(() => { if (!_punteroPinza) punteroEl.classList.remove('pinza'); }, 180);
      }
    } else {
      // A medio camino entre abierta y puño: no arma ni dispara, pero tampoco
      // desarma, porque al cerrar la mano siempre se pasa por acá.
      _punoAbierta = 0; _punoCerrada = 0;
    }
  }

  /** Shaka 🤙: pulgar arriba + meñique arriba, índice/medio/anular cerrados */
  function gestoSurfista(mano) {
    const thumbUp  = mano[4].y  < mano[2].y  - 0.04;
    const pinkyUp  = mano[20].y < mano[18].y - 0.025;
    const idxClose = mano[8].y  >= mano[6].y  - 0.02;
    const midClose = mano[12].y >= mano[10].y - 0.02;
    const rinClose = mano[16].y >= mano[14].y - 0.02;
    return thumbUp && pinkyUp && idxClose && midClose && rinClose;
  }

  /**
   * Dibuja una estrella igual que en Vínculos: núcleo + halo radial.
   * nx, ny: posición normalizada (0-1). mag: magnitud (-1 = satélite brillante).
   */
  function drawVStar(nx, ny, mag, col, tw) {
    const W  = vinculosCanvas.width;
    const H  = vinculosCanvas.height;
    const px = nx * W;
    const py = ny * H;
    const f  = Math.max(0.15, 1 - mag / 6);
    const sz = f * 2.6;
    const a  = Math.min(1, f * 0.92 * tw);
    const gr = vinculosCtx.createRadialGradient(px, py, 0, px, py, sz * 4.5);
    gr.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${(a * 0.22).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    vinculosCtx.fillStyle = gr;
    vinculosCtx.beginPath();
    vinculosCtx.arc(px, py, sz * 4.5, 0, Math.PI * 2);
    vinculosCtx.fill();
    vinculosCtx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(3)})`;
    vinculosCtx.beginPath();
    vinculosCtx.arc(px, py, sz, 0, Math.PI * 2);
    vinculosCtx.fill();
  }

  function aplicarTrazo(mano, gesture) {
    const bx = (1 - mano[8].x) * canvas.width;
    const by = mano[8].y * canvas.height;

    if (gesture !== ultimoGesture) { ultimoPtoBuf = null; ultimoGesture = gesture; }
    if (!ultimoPtoBuf) {
      guardarSnapshot(); // inicio de trazo → punto de restauración para deshacer
      ultimoPtoBuf = { x: bx, y: by };
      return;
    }
    trazarSegmento(ultimoPtoBuf, { x: bx, y: by }, gesture);
    ultimoPtoBuf = { x: bx, y: by };
  }

  function _rotar(p, cx, cy, ang) {
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const dx = p.x - cx, dy = p.y - cy;
    return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
  }

  // ── Fractal: azar reproducible ───────────────────────────────────────────────
  // El árbol se estampa cada `paso` px recorridos, y todas las réplicas de
  // espejo/mandala tienen que salir IDÉNTICAS — por eso el azar va por un LCG con
  // semilla fija por estampa, que cada réplica reinicia antes de dibujar.
  let _fracAcum  = 0;      // px acumulados desde la última estampa
  let _fracEstampa = false;// ¿toca estampar en este segmento?
  let _fracSemilla = 1;    // semilla de la estampa actual
  let _rndEstado   = 1;
  function _rnd() {
    _rndEstado = (_rndEstado * 1664525 + 1013904223) >>> 0;
    return _rndEstado / 4294967296;
  }

  function _tramo(x, y, x2, y2, ancho, alpha) {
    bufCtx.globalAlpha = alpha;
    bufCtx.lineWidth   = Math.max(0.5, ancho); // sin piso, las hojas se evaporan
    _linea({ x, y }, { x: x2, y: y2 });
  }

  /**
   * círculos — cada burbuja engendra burbujas tangentes más chicas.
   * `salida` es la dirección "hacia afuera" (la opuesta a la madre): la raíz
   * reparte cinco hijas en anillo completo y las demás abren un abanico hacia
   * afuera, para no volver sobre la madre ni apelmazar el centro del racimo.
   */
  function _burbuja(x, y, r, prof, ancho, alpha, salida) {
    bufCtx.globalAlpha = alpha;
    bufCtx.lineWidth   = Math.max(0.5, ancho);
    bufCtx.beginPath();
    bufCtx.arc(x, y, r, 0, Math.PI * 2);
    bufCtx.stroke();
    if (prof === 0 || r < 2.5) return;

    const raiz = salida === null;
    const N    = raiz ? 5 : 3;
    const rh   = r * 0.45;
    const dist = r + rh;                  // tangentes exactas
    for (let k = 0; k < N; k++) {
      const a = raiz
        ? (k * 2 * Math.PI) / N
        : salida + (k / (N - 1) - 0.5) * Math.PI * 1.15;   // abanico de ~207°
      _burbuja(x + Math.cos(a) * dist, y + Math.sin(a) * dist,
               rh, prof - 1, ancho * 0.8, alpha * 0.85, a);
    }
  }

  /** helecho — bifurcación binaria con apertura y decaimiento al azar */
  function _ramaHelecho(x, y, ang, largo, prof, ancho, alpha) {
    if (prof === 0 || largo < 1.5) return;
    const x2 = x + Math.cos(ang) * largo;
    const y2 = y + Math.sin(ang) * largo;
    _tramo(x, y, x2, y2, ancho, alpha);
    const abre = 0.34 + _rnd() * 0.38;           // apertura ~20°–41°
    const dec  = 0.62 + _rnd() * 0.12;           // decaimiento del largo
    _ramaHelecho(x2, y2, ang - abre, largo * dec, prof - 1, ancho * 0.66, alpha * 0.86);
    _ramaHelecho(x2, y2, ang + abre, largo * dec, prof - 1, ancho * 0.66, alpha * 0.86);
  }

  /** copo — sin azar: los seis brazos salen calcados, como un cristal de nieve */
  function _ramaCopo(x, y, ang, largo, prof, ancho, alpha) {
    if (prof === 0 || largo < 1.5) return;
    const x2 = x + Math.cos(ang) * largo;
    const y2 = y + Math.sin(ang) * largo;
    _tramo(x, y, x2, y2, ancho, alpha);
    // Las hijas laterales nacen a media altura del tramo y el eje sigue derecho:
    // eso da silueta de cristal en vez de la de arbolito.
    const mx = x + (x2 - x) * 0.55, my = y + (y2 - y) * 0.55;
    _ramaCopo(mx, my, ang - 0.62, largo * 0.5,  prof - 1, ancho * 0.62, alpha * 0.9);
    _ramaCopo(mx, my, ang + 0.62, largo * 0.5,  prof - 1, ancho * 0.62, alpha * 0.9);
    _ramaCopo(x2, y2, ang,        largo * 0.42, prof - 1, ancho * 0.62, alpha * 0.9);
  }

  /** rayo — canal quebrado que zigzaguea sobre un eje, con derivaciones tenues */
  function _ramaRayo(x, y, eje, largo, prof, ancho, alpha) {
    if (prof === 0 || largo < 2) return;
    // El quiebre oscila alrededor del EJE, no del tramo anterior: si se acumulara
    // sobre el ángulo previo el rayo se enrularía en vez de zigzaguear.
    const a2 = eje + (_rnd() - 0.5) * 1.15;
    const x2 = x + Math.cos(a2) * largo;
    const y2 = y + Math.sin(a2) * largo;
    _tramo(x, y, x2, y2, ancho, alpha);
    _ramaRayo(x2, y2, eje, largo * 0.86, prof - 1, ancho * 0.86, alpha * 0.92);
    // Derivación corta y tenue, con eje desviado — sólo a veces
    if (_rnd() < 0.4) {
      const lado = _rnd() < 0.5 ? -1 : 1;
      _ramaRayo(x2, y2, eje + lado * (0.6 + _rnd() * 0.5),
                largo * 0.42, prof - 2, ancho * 0.45, alpha * 0.5);
    }
  }

  /** coral — tres hijas por nudo, muy abiertas y muy cortas: mata tupida, no árbol */
  function _ramaCoral(x, y, ang, largo, prof, ancho, alpha) {
    if (prof === 0 || largo < 1.5) return;
    const x2 = x + Math.cos(ang) * largo;
    const y2 = y + Math.sin(ang) * largo;
    _tramo(x, y, x2, y2, ancho, alpha);
    // Apertura ancha (~50°–80°) y decaimiento fuerte: en vez de estirarse como
    // un árbol, se abre en abanico y se apelmaza como un coral o un liquen.
    const abre = 0.9 + _rnd() * 0.5;
    _ramaCoral(x2, y2, ang - abre, largo * 0.52, prof - 1, ancho * 0.58, alpha * 0.85);
    _ramaCoral(x2, y2, ang + (_rnd() - 0.5) * 0.35, largo * 0.46, prof - 1, ancho * 0.55, alpha * 0.8);
    _ramaCoral(x2, y2, ang + abre, largo * 0.52, prof - 1, ancho * 0.58, alpha * 0.85);
  }

  /** triángulo — Sierpinski: el único fractal geométrico del juego */
  function _sierpinski(p1, p2, p3, prof, ancho, alpha) {
    if (prof === 0) {
      bufCtx.globalAlpha = alpha;
      bufCtx.lineWidth   = ancho;
      bufCtx.beginPath();
      bufCtx.moveTo(p1.x, p1.y);
      bufCtx.lineTo(p2.x, p2.y);
      bufCtx.lineTo(p3.x, p3.y);
      bufCtx.closePath();
      bufCtx.stroke();
      return;
    }
    const m = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const m12 = m(p1, p2), m23 = m(p2, p3), m31 = m(p3, p1);
    _sierpinski(p1, m12, m31, prof - 1, ancho * 0.8, alpha);
    _sierpinski(m12, p2, m23, prof - 1, ancho * 0.8, alpha);
    _sierpinski(m31, m23, p3, prof - 1, ancho * 0.8, alpha);
  }

  /** Estampa el árbol de la variante activa en el punto p, que avanza hacia `ang` */
  function _estamparFractal(p, ang, largo, ancho) {
    switch (FRACTALES[fractalIdx].id) {
      case 'circulos':
        // Racimo de burbujas centrado en el punto del trazo
        _burbuja(p.x, p.y, largo, 3, ancho * 0.7, 0.9, null);
        break;
      case 'copo':
        // Seis brazos radiales desde el punto — simetría hexagonal
        for (let k = 0; k < 6; k++) {
          _ramaCopo(p.x, p.y, ang + (k * Math.PI) / 3, largo, 4, ancho, 0.85);
        }
        break;
      case 'rayo': {
        // Un solo relámpago perpendicular al avance, de un lado o del otro.
        // Tramos cortos y muchos niveles = zigzag nervioso en vez de curva suave.
        const lado = _rnd() < 0.5 ? -1 : 1;
        _ramaRayo(p.x, p.y, ang + lado * Math.PI / 2, largo, 8, ancho * 1.1, 1);
        break;
      }
      case 'coral':
        _ramaCoral(p.x, p.y, ang - Math.PI / 2, largo, 4, ancho, 0.85);
        _ramaCoral(p.x, p.y, ang + Math.PI / 2, largo, 4, ancho, 0.85);
        break;
      case 'triangulo': {
        // Triángulo equilátero centrado en el punto, girado según el avance
        const v = k => ({
          x: p.x + Math.cos(ang + Math.PI / 2 + (k * 2 * Math.PI) / 3) * largo,
          y: p.y + Math.sin(ang + Math.PI / 2 + (k * 2 * Math.PI) / 3) * largo,
        });
        _sierpinski(v(0), v(1), v(2), 3, ancho, 0.9);
        break;
      }
      default: // helecho
        _ramaHelecho(p.x, p.y, ang - Math.PI / 2 - BARRIDO_FRACTAL, largo, 4, ancho, 0.85);
        _ramaHelecho(p.x, p.y, ang + Math.PI / 2 + BARRIDO_FRACTAL, largo, 4, ancho, 0.85);
    }
  }

  /** Replica el segmento según el modo espejo y lo dibuja con el estilo activo */
  function trazarSegmento(p1, p2, gesture) {
    const W = bufCanvas.width, H = bufCanvas.height;
    // La decisión de estampar se toma UNA vez por segmento, antes de replicar:
    // así las 6 hojas del mandala estampan el mismo árbol en el mismo momento.
    if (estiloActual === 'fractal' && gesture !== 'brocha') {
      _fracAcum += Math.hypot(p2.x - p1.x, p2.y - p1.y);
      _fracEstampa = _fracAcum >= FRACTALES[fractalIdx].paso[tamIdx];
      if (_fracEstampa) {
        _fracAcum = 0;
        _fracSemilla = (Math.random() * 4294967295) >>> 0;
      }
    }
    const variantes = [[p1, p2]];
    if (espejoModo === 1) {
      variantes.push([{ x: W - p1.x, y: p1.y }, { x: W - p2.x, y: p2.y }]);
    } else if (espejoModo === 2) {
      const cx = W / 2, cy = H / 2;
      for (let k = 1; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        variantes.push([_rotar(p1, cx, cy, a), _rotar(p2, cx, cy, a)]);
      }
    }
    for (const [a, b] of variantes) _segmentoBase(a, b, gesture);
  }

  function _linea(a, b) {
    bufCtx.beginPath();
    bufCtx.moveTo(a.x, a.y);
    bufCtx.lineTo(b.x, b.y);
    bufCtx.stroke();
  }

  function _segmentoBase(a, b, gesture) {
    bufCtx.save();
    bufCtx.lineCap  = 'round';
    bufCtx.lineJoin = 'round';
    const dist = Math.hypot(b.x - a.x, b.y - a.y);

    if (gesture === 'brocha') {
      bufCtx.strokeStyle = COLORES_BROCHA[colorIdx];
      bufCtx.lineWidth   = TAM_BROCHA[tamIdx];
      _linea(a, b);

    } else if (estiloActual === 'neon') {
      const c = COLORES_PINCEL[colorIdx];
      bufCtx.shadowColor = c;
      bufCtx.shadowBlur  = TAM_LINEA[tamIdx] * 3;
      bufCtx.strokeStyle = c;
      bufCtx.lineWidth   = TAM_LINEA[tamIdx];
      _linea(a, b);
      // núcleo blanco encima — efecto tubo de neón
      bufCtx.shadowBlur  = 0;
      bufCtx.strokeStyle = 'rgba(255,255,255,0.85)';
      bufCtx.lineWidth   = Math.max(1, TAM_LINEA[tamIdx] * 0.4);
      _linea(a, b);

    } else if (estiloActual === 'fractal') {
      // Tallo continuo y fino: hilvana el recorrido de la mano
      bufCtx.strokeStyle = COLORES_PINCEL[colorIdx];
      bufCtx.globalAlpha = 0.45;
      bufCtx.lineWidth   = Math.max(0.8, TAM_LINEA[tamIdx] * FRACTALES[fractalIdx].tallo);
      _linea(a, b);
      // Cada tanto brota un árbol a ambos lados, perpendicular al movimiento
      if (_fracEstampa && dist > 0.001) {
        _rndEstado = _fracSemilla;          // misma semilla → misma forma en cada réplica
        const ang   = Math.atan2(b.y - a.y, b.x - a.x);
        const largo = FRACTALES[fractalIdx].largo[tamIdx] * (0.75 + _rnd() * 0.5);
        const ancho = Math.max(1, TAM_LINEA[tamIdx] * 0.55);
        _estamparFractal(b, ang, largo, ancho);
      }

    } else if (estiloActual === 'arcoiris') {
      _hue = (_hue + dist * 0.45) % 360;
      bufCtx.strokeStyle = `hsl(${_hue}, 90%, 62%)`;
      bufCtx.lineWidth   = TAM_LINEA[tamIdx];
      _linea(a, b);

    } else { // linea
      bufCtx.strokeStyle = COLORES_PINCEL[colorIdx];
      bufCtx.lineWidth   = TAM_LINEA[tamIdx];
      _linea(a, b);
    }
    bufCtx.restore();
  }

  // ── Pintura viva: el dibujo respira con el beat ─────────────────────────────
  function drawBufConPulso() {
    sincBuf();
    if (_pulse > 0.01) {
      const s = 1 + _pulse * 0.014;
      const W = canvasPaint.width;
      const H = canvasPaint.height;
      ctxPaint.save();
      ctxPaint.translate(W / 2, H / 2);
      ctxPaint.scale(s, s);
      ctxPaint.translate(-W / 2, -H / 2);
      ctxPaint.shadowColor = 'rgba(255,255,255,0.55)';
      ctxPaint.shadowBlur  = 16 * _pulse;
      ctxPaint.drawImage(bufCanvas, 0, 0);
      ctxPaint.restore();
    } else {
      ctxPaint.drawImage(bufCanvas, 0, 0);
    }
  }

  function renderPaintCanvas(manos, gestureMano) {
    ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height);
    drawBufConPulso();

    // ── Cursor según gesto activo ─────────────────────────────────────────────
    if (gestureMano) {
      const { mano, gesture } = gestureMano;
      const sx = (1 - mano[8].x) * canvas.width;
      const sy = mano[8].y * canvas.height;
      if (gesture === 'dibujar') {
        ctxPaint.beginPath();
        ctxPaint.arc(sx, sy, Math.max(3, TAM_LINEA[tamIdx] * 0.9), 0, Math.PI * 2);
        ctxPaint.fillStyle = estiloActual === 'arcoiris' ? `hsl(${_hue}, 90%, 62%)` : COLORES_PINCEL[colorIdx];
        ctxPaint.fill();
      } else if (gesture === 'brocha') {
        ctxPaint.beginPath();
        ctxPaint.arc(sx, sy, TAM_BROCHA[tamIdx] / 2, 0, Math.PI * 2);
        ctxPaint.fillStyle = COLORES_BROCHA[colorIdx];
        ctxPaint.fill();
        ctxPaint.strokeStyle = COLORES_PINCEL[colorIdx];
        ctxPaint.lineWidth = 1.5;
        ctxPaint.stroke();
      }
    }
  }

  // ═══ MODO BAILE — efectos reactivos al movimiento ═══════════════════════════

  /** Punto de emisión del superpoder: centro de la palma DESPLAZADO unos
   *  centímetros hacia adelante por la NORMAL 3D de la palma (producto cruz
   *  con la z de MediaPipe). Palma hacia arriba → el efecto flota encima;
   *  palma a la cámara → queda sobre el centro de la palma. */
  function trackBaileHands(manos, dt) {
    const next = [];
    const usadas = new Set();
    const OFF = 85; // ≈ 2 pulgadas en pantalla
    for (const m of manos) {
      const px = (m[0].x + m[5].x + m[9].x + m[13].x + m[17].x) / 5;
      const py = (m[0].y + m[5].y + m[9].y + m[13].y + m[17].y) / 5;
      // Normal de la palma: (5−0) × (17−0) en 3D
      const ax = m[5].x - m[0].x,  ay = m[5].y - m[0].y,  az = (m[5].z || 0) - (m[0].z || 0);
      const bx = m[17].x - m[0].x, by = m[17].y - m[0].y, bz = (m[17].z || 0) - (m[0].z || 0);
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;
      // Siempre hacia el lado visible de la mano (el que mira a la cámara)
      if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
      const n3 = Math.hypot(nx, ny, nz) || 1;
      const x = (1 - px) * canvas.width - (nx / n3) * OFF;
      const y = py * canvas.height + (ny / n3) * OFF;
      let prev = null, best = canvas.width * 0.25;
      for (const h of _baileHands) {
        if (usadas.has(h)) continue;
        const d = Math.hypot(x - h.x, y - h.y);
        if (d < best) { best = d; prev = h; }
      }
      if (prev) usadas.add(prev);
      const vx = prev && dt > 0 ? (x - prev.x) / dt : 0;
      const vy = prev && dt > 0 ? (y - prev.y) / dt : 0;
      const trail = prev ? prev.trail : [];
      trail.push({ x, y });
      if (trail.length > 42) trail.shift();
      next.push({ x, y, vx, vy, speed: Math.hypot(vx, vy), trail });
    }
    // Manos perdidas: la estela se consume sola en vez de cortarse de golpe
    for (const h of _baileHands) {
      if (!usadas.has(h) && h.trail.length > 3) {
        h.trail.splice(0, 3);
        h.speed = 0;
        next.push(h);
      }
    }
    _baileHands = next;
  }

  function _emitPart(x, y, vx, vy, hue, life, sz) {
    _parts.push({ x, y, vx, vy, age: 0, life, hue, sz });
    if (_parts.length > 520) _parts.shift();
  }

  /** Avanza y dibuja todas las partículas (modo aditivo) */
  function _stepParts(dt, gravedad) {
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    _parts = _parts.filter(p => p.age < p.life);
    for (const p of _parts) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += gravedad * dt;
      const k = 1 - p.age / p.life;
      ctxPaint.fillStyle = `hsla(${p.hue},95%,60%,${(k * 0.85).toFixed(3)})`;
      ctxPaint.beginPath();
      ctxPaint.arc(p.x, p.y, Math.max(0.5, p.sz * k), 0, Math.PI * 2);
      ctxPaint.fill();
    }
    ctxPaint.restore();
  }

  /** Estela — COMETA: núcleo incandescente en la palma, cola que se enfría
   *  hacia el color y chispas que se desprenden. Bien distinto del quetzal. */
  function fxEstela(dt) {
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    ctxPaint.lineCap = 'round';
    for (const h of _baileHands) {
      const n = h.trail.length;
      // Cola: color frío atrás → blanco caliente cerca del núcleo
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const a = h.trail[i - 1], b = h.trail[i];
        const luz = 50 + t * 45; // 50% → 95% de luminosidad
        ctxPaint.strokeStyle = `hsla(${_hueBaile}, 100%, ${luz.toFixed(0)}%, ${(t * 0.8).toFixed(3)})`;
        ctxPaint.lineWidth = 1 + t * (15 + _pulse * 13);
        ctxPaint.beginPath();
        ctxPaint.moveTo(a.x, a.y);
        ctxPaint.lineTo(b.x, b.y);
        ctxPaint.stroke();
      }
      // Núcleo incandescente en la palma
      const R = 22 + _pulse * 18;
      const g = ctxPaint.createRadialGradient(h.x, h.y, 0, h.x, h.y, R);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.35, `hsla(${_hueBaile}, 95%, 65%, 0.75)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctxPaint.fillStyle = g;
      ctxPaint.beginPath();
      ctxPaint.arc(h.x, h.y, R, 0, Math.PI * 2);
      ctxPaint.fill();
      // Chispas que se desprenden de la cola
      if (h.speed > 130 && Math.random() < 0.65 && n > 4) {
        const tp = h.trail[Math.max(0, n - 1 - Math.floor(Math.random() * 9))];
        _emitPart(tp.x, tp.y,
          (Math.random() * 2 - 1) * 70 - h.vx * 0.1,
          (Math.random() * 2 - 1) * 70 - h.vy * 0.1,
          _hueBaile, 0.5 + Math.random() * 0.5, 3);
      }
    }
    ctxPaint.restore();
    _stepParts(dt, 70);
    _hueBaile = (_hueBaile + 1.0) % 360;
  }

  /** Quetzal — serpiente emplumada que SERPENTEA: el cuerpo ondula con una
   *  sinusoide viajera alrededor del camino de la mano, esmeralda→oro,
   *  con plumas laterales y cabeza brillante */
  function fxQuetzal() {
    const ahora = performance.now() / 1000;
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    ctxPaint.lineCap = 'round';
    for (const h of _baileHands) {
      const n = h.trail.length;
      if (n < 3) continue;
      // Cuerpo serpenteado: offset senoidal perpendicular que viaja en el tiempo
      const pts = [];
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const p = h.trail[i];
        const q = h.trail[Math.min(i + 1, n - 1)];
        const dx = q.x - p.x, dy = q.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const off = Math.sin(i * 0.55 + ahora * 7) * 18 * t * (1 + _pulse * 0.4);
        pts.push({ x: p.x + (-dy / len) * off, y: p.y + (dx / len) * off, t });
      }
      for (let i = 1; i < pts.length; i++) {
        const { t } = pts[i];
        const a = pts[i - 1], b = pts[i];
        // Cola dorada (45) → cabeza esmeralda (160)
        const hue = 45 + t * 115;
        ctxPaint.strokeStyle = `hsla(${hue}, 90%, 55%, ${(t * 0.85).toFixed(3)})`;
        ctxPaint.lineWidth = (3 + 19 * t) * (1 + _pulse * 0.5);
        ctxPaint.beginPath();
        ctxPaint.moveTo(a.x, a.y);
        ctxPaint.lineTo(b.x, b.y);
        ctxPaint.stroke();
        // Plumas laterales cada 4 puntos
        if (i % 4 === 0) {
          const dx = b.x - a.x, dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const pluma = (12 + 30 * t) * (1 + 0.4 * Math.sin(i * 1.3));
          ctxPaint.strokeStyle = `hsla(${hue + 20}, 95%, 62%, ${(t * 0.5).toFixed(3)})`;
          ctxPaint.lineWidth = 2.4;
          ctxPaint.beginPath();
          ctxPaint.moveTo(b.x - nx * pluma, b.y - ny * pluma);
          ctxPaint.lineTo(b.x + nx * pluma, b.y + ny * pluma);
          ctxPaint.stroke();
        }
      }
      // Cabeza: esmeralda brillante con corona dorada
      const cab = pts[pts.length - 1];
      const gr = ctxPaint.createRadialGradient(cab.x, cab.y, 0, cab.x, cab.y, 18);
      gr.addColorStop(0, 'hsla(160, 95%, 80%, 0.95)');
      gr.addColorStop(0.5, 'hsla(160, 90%, 50%, 0.55)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctxPaint.fillStyle = gr;
      ctxPaint.beginPath();
      ctxPaint.arc(cab.x, cab.y, 18, 0, Math.PI * 2);
      ctxPaint.fill();
    }
    ctxPaint.restore();
  }

  /** Partículas — chispas que salen disparadas con el movimiento */
  function fxParticulas(dt) {
    for (const h of _baileHands) {
      const n = Math.min(10, Math.round(h.speed / 110));
      for (let i = 0; i < n; i++) {
        _emitPart(
          h.x, h.y,
          h.vx * 0.25 + (Math.random() * 2 - 1) * 120,
          h.vy * 0.25 + (Math.random() * 2 - 1) * 120,
          (_hueBaile + h.speed * 0.04 + Math.random() * 40) % 360,
          0.7 + Math.random() * 0.7,
          4 + Math.random() * 5.5
        );
      }
      if (_beatBaile) {
        // Explosión radial en cada beat
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          _emitPart(h.x, h.y, Math.cos(a) * 330, Math.sin(a) * 330,
            (_hueBaile + i * 8) % 360, 0.8, 5.5);
        }
      }
    }
    _hueBaile = (_hueBaile + 0.8) % 360;
    _stepParts(dt, 240);
  }

  /** Fuego — llamas que suben desde las manos */
  function fxFuego(dt) {
    for (const h of _baileHands) {
      const n = 6 + Math.min(8, Math.round(h.speed / 170));
      for (let i = 0; i < n; i++) {
        _emitPart(
          h.x + (Math.random() * 2 - 1) * 44, h.y,
          h.vx * 0.15 + (Math.random() * 2 - 1) * 70,
          -(150 + Math.random() * 260),
          10 + Math.random() * 40,
          0.6 + Math.random() * 0.55,
          16 + Math.random() * 18
        );
      }
      if (_beatBaile) {
        for (let i = 0; i < 28; i++) {
          _emitPart(h.x + (Math.random() * 2 - 1) * 70, h.y,
            (Math.random() * 2 - 1) * 180, -(300 + Math.random() * 300),
            10 + Math.random() * 45, 1.0, 22);
        }
      }
    }
    _stepParts(dt, -130); // gravedad negativa: el fuego acelera hacia arriba
  }

  function _drawBolt(x1, y1, x2, y2, amp) {
    const SEG = 14;
    const pts = [{ x: x1, y: y1 }];
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < SEG; i++) {
      const t = i / SEG;
      const off = (Math.random() * 2 - 1) * amp * Math.sin(t * Math.PI);
      pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off });
    }
    pts.push({ x: x2, y: y2 });
    // Glow celeste + núcleo blanco
    for (const [w, estilo] of [[10, 'rgba(120,200,255,0.32)'], [2.6, 'rgba(255,255,255,0.92)']]) {
      ctxPaint.strokeStyle = estilo;
      ctxPaint.lineWidth = w;
      ctxPaint.beginPath();
      ctxPaint.moveTo(pts[0].x, pts[0].y);
      for (const p of pts) ctxPaint.lineTo(p.x, p.y);
      ctxPaint.stroke();
    }
  }

  /** Rayo — electricidad entre las dos manos (o chispas radiales con una) */
  function fxRayo() {
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    ctxPaint.lineCap = 'round';
    const boltN = _pulse > 0.5 ? 3 : 2;
    if (_baileHands.length >= 2) {
      const [a, b] = _baileHands;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const amp = (14 + dist * 0.1) * (1 + _pulse * 0.8);
      for (let i = 0; i < boltN; i++) _drawBolt(a.x, a.y, b.x, b.y, amp);
    } else if (_baileHands.length === 1) {
      const h = _baileHands[0];
      for (let i = 0; i < boltN + 1; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 120 + Math.random() * 180 * (1 + _pulse);
        _drawBolt(h.x, h.y, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, 22);
      }
    }
    ctxPaint.restore();
  }

  /** Ondas — círculos que nacen con cada beat y con movimientos rápidos */
  function fxOndas(dt) {
    if (_beatBaile) {
      for (const h of _baileHands) _ondas.push({ x: h.x, y: h.y, r: 16, v: 560, alpha: 0.9 });
    }
    for (const h of _baileHands) {
      if (h.speed > 850 && Math.random() < 0.35) {
        _ondas.push({ x: h.x, y: h.y, r: 8, v: 340, alpha: 0.6 });
      }
    }
    if (_ondas.length > 40) _ondas.splice(0, _ondas.length - 40);
    dibujarOndas(dt);
    _hueBaile = (_hueBaile + 0.6) % 360;
  }

  /** Dibuja y avanza las ondas vivas (también las del drop, en cualquier efecto) */
  function dibujarOndas(dt) {
    if (!_ondas.length) return;
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    _ondas = _ondas.filter(o => o.alpha > 0.02);
    for (const o of _ondas) {
      o.r += o.v * dt;
      o.alpha -= dt * 0.45;
      ctxPaint.strokeStyle = `hsla(${(_hueBaile + o.r * 0.15) % 360}, 90%, 62%, ${Math.max(0, o.alpha).toFixed(3)})`;
      ctxPaint.lineWidth = 5;
      ctxPaint.beginPath();
      ctxPaint.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctxPaint.stroke();
    }
    ctxPaint.restore();
  }

  /** ¿La mano estuvo en una zona dada en los últimos ~0.55 s de estela? */
  function _estuvoEn(h, pred) {
    const t = h.trail;
    for (let i = Math.max(0, t.length - 34); i < t.length; i++) {
      if (pred(t[i])) return true;
    }
    return false;
  }

  // Feedback sutil y localizado: un anillo que se expande ~110px y se va
  function _gestoDisparado(tipo, color, pos) {
    _coolGesto[tipo] = performance.now();
    if (pos) _halos.push({ x: pos.x, y: pos.y, r: 16, rMax: 110, color, alpha: 1 });
  }

  function dibujarHalos(dt) {
    if (!_halos.length) return;
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    _halos = _halos.filter(o => o.alpha > 0.03);
    for (const o of _halos) {
      o.r += (o.rMax - o.r) * Math.min(1, dt * 9); // expansión con freno
      o.alpha -= dt * 2.2;                          // se va en ~0.45 s
      ctxPaint.strokeStyle = `rgba(${o.color},${Math.max(0, o.alpha * 0.55).toFixed(3)})`;
      ctxPaint.lineWidth = 1.8;
      ctxPaint.beginPath();
      ctxPaint.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctxPaint.stroke();
    }
    ctxPaint.restore();
  }

  /**
   * Gestos-efecto del baile (estética The Blaze):
   *  · mano IZQ cae arriba→abajo rápido  → drop descendente (flash blanco)
   *  · mano DER sube abajo→arriba rápido → riser ascendente (flash celeste)
   *  · dos manos se SEPARAN de golpe     → stab de acorde (flash violeta)
   *  · dos manos se JUNTAN de golpe      → impacto sub (flash naranja)
   */
  function detectarGestosMusica(dt) {
    const H = canvas.height, W = canvas.width;
    const ahora = performance.now();
    const enCool = (tipo, ms = 900) => ahora - _coolGesto[tipo] < ms;

    // ── Escalerita: las DOS manos suben o bajan juntas. Tiene PRIORIDAD sobre los
    //    gestos de una sola mano (drop/riser/arp/láser) para que no se solapen ──
    let dobleVert = false;
    if (_baileHands.length >= 2) {
      const subenTodas = _baileHands.every(h => h.vy < -800);
      const bajanTodas = _baileHands.every(h => h.vy > 800);
      // Si las dos manos van juntas en vertical SUPRIME los efectos de una sola
      // mano (drop/riser/arp/láser) AUNQUE la escalera esté en cooldown: así al
      // subir o bajar ambas manos suena sólo la escalera, sin sonidos solapados.
      if (subenTodas || bajanTodas) {
        dobleVert = true;
        if (!enCool('escalera')) {
          if (subenTodas && _baileHands.every(h => _estuvoEn(h, p => p.y > H * 0.5))) {
            _coolGesto.escalera = ahora;
            for (const h of _baileHands) _halos.push({ x: h.x, y: h.y, r: 16, rMax: 110, color: '180,140,255', alpha: 1 });
            dispararGesto('ambasSuben');
          } else if (bajanTodas && _baileHands.every(h => _estuvoEn(h, p => p.y < H * 0.5))) {
            _coolGesto.escalera = ahora;
            for (const h of _baileHands) _halos.push({ x: h.x, y: h.y, r: 16, rMax: 110, color: '140,180,255', alpha: 1 });
            dispararGesto('ambasBajan');
          }
        }
      }
    }

    // Mano izquierda cae → drop
    if (!dobleVert && !enCool('drop')) {
      for (const h of _baileHands) {
        if (h.x > W / 2 || h.y < H * 0.6 || h.vy < 900) continue;
        if (!_estuvoEn(h, p => p.y < H * 0.36)) continue;
        _gestoDisparado('drop', '255,255,255', h);
        dispararGesto('izqCae');
        break;
      }
    }

    // Mano derecha sube → riser
    if (!dobleVert && !enCool('riser')) {
      for (const h of _baileHands) {
        if (h.x < W / 2 || h.y > H * 0.4 || h.vy > -900) continue;
        if (!_estuvoEn(h, p => p.y > H * 0.64)) continue;
        _gestoDisparado('riser', '120,210,255', h);
        dispararGesto('derSube');
        break;
      }
    }

    // Mano izquierda sube → arpegio pluck ascendente
    if (!dobleVert && !enCool('arp')) {
      for (const h of _baileHands) {
        if (h.x > W / 2 || h.y > H * 0.4 || h.vy > -900) continue;
        if (!_estuvoEn(h, p => p.y > H * 0.64)) continue;
        _gestoDisparado('arp', '170,255,120', h);
        dispararGesto('izqSube');
        break;
      }
    }

    // Mano derecha cae → láser en picada con eco
    if (!dobleVert && !enCool('laser')) {
      for (const h of _baileHands) {
        if (h.x < W / 2 || h.y < H * 0.6 || h.vy < 900) continue;
        if (!_estuvoEn(h, p => p.y < H * 0.36)) continue;
        _gestoDisparado('laser', '255,80,80', h);
        dispararGesto('derCae');
        break;
      }
    }

    // Si las DOS manos van en horizontal en sentidos opuestos están separándose
    // o juntándose (gesto de dos manos) → SUPRIME los swipes de una sola mano,
    // así separar/juntar suena sólo como stab/impacto, sin sonidos solapados.
    // (Un swipe de una mano, con la otra quieta, NO lo activa: sigue andando.)
    let dobleHoriz = false;
    if (_baileHands.length >= 2) {
      const [a, b] = _baileHands;
      if (Math.abs(a.vx) > 900 && Math.abs(b.vx) > 900 && a.vx * b.vx < 0) dobleHoriz = true;
    }

    // Swipe horizontal de la mano DERECHA — distingue dirección (vx>0 = a la
    // derecha; vx<0 = a la izquierda; el canvas está espejado)
    if (!dobleHoriz) {
      for (const h of _baileHands) {
        if (h.x < W / 2) continue;
        if (Math.abs(h.vx) < 1500 || Math.abs(h.vx) < Math.abs(h.vy) * 1.4) continue;
        if (h.vx > 0 && !enCool('derDer', 700)) {
          _gestoDisparado('derDer', '120,255,200', h);
          dispararGesto('derDer');
        } else if (h.vx < 0 && !enCool('derIzq', 700)) {
          _gestoDisparado('derIzq', '120,255,170', h);
          dispararGesto('derIzq');
        }
        break;
      }
    }

    // Swipe horizontal de la mano IZQUIERDA — distingue dirección
    if (!dobleHoriz) {
      for (const h of _baileHands) {
        if (h.x > W / 2) continue;
        if (Math.abs(h.vx) < 1500 || Math.abs(h.vx) < Math.abs(h.vy) * 1.4) continue;
        if (h.vx > 0 && !enCool('izqDer', 700)) {
          _gestoDisparado('izqDer', '255,210,120', h);
          dispararGesto('izqDer');
        } else if (h.vx < 0 && !enCool('izqIzq', 700)) {
          _gestoDisparado('izqIzq', '255,180,120', h);
          dispararGesto('izqIzq');
        }
        break;
      }
    }

    // Las dos manos al cielo (sostenidas ~10 frames) → shimmer celestial
    if (_baileHands.length >= 2 && _baileHands.every(h => h.y < H * 0.24)) {
      _cieloFrames++;
      if (_cieloFrames >= 10 && !enCool('cielo', 2500)) {
        _coolGesto.cielo = ahora;
        for (const h of _baileHands) {
          _halos.push({ x: h.x, y: h.y, r: 16, rMax: 110, color: '255,215,120', alpha: 1 });
        }
        dispararGesto('cielo');
      }
    } else {
      _cieloFrames = 0;
    }


    // Dos manos: separarse de golpe → acorde · juntarse de golpe → impacto
    if (_baileHands.length >= 2) {
      const [a, b] = _baileHands;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (_distManosPrev !== null && dt > 0) {
        const vel = (dist - _distManosPrev) / dt; // px/s (+ separa, − junta)
        if (!enCool('stab') && vel > 1400 && dist > W * 0.4) {
          _gestoDisparado('stab', '190,130,255', a);
          _halos.push({ x: b.x, y: b.y, r: 16, rMax: 110, color: '190,130,255', alpha: 1 });
          dispararGesto('separar');
        } else if (!enCool('impact') && vel < -1400 && dist < W * 0.22) {
          _gestoDisparado('impact', '255,130,60', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
          dispararGesto('juntar');
        }
      }
      _distManosPrev = dist;
    } else {
      _distManosPrev = null;
    }
  }

  /** Orbe — bola de energía pulsante con arcos orbitando, flotando ante la palma */
  function fxOrbe() {
    const ahora = performance.now() / 1000;
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    ctxPaint.lineCap = 'round';
    for (const h of _baileHands) {
      const R = 30 + _pulse * 26 + Math.min(26, h.speed * 0.02);
      // Núcleo incandescente
      const g = ctxPaint.createRadialGradient(h.x, h.y, 0, h.x, h.y, R);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.4, `hsla(${_hueBaile}, 95%, 62%, 0.7)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctxPaint.fillStyle = g;
      ctxPaint.beginPath();
      ctxPaint.arc(h.x, h.y, R, 0, Math.PI * 2);
      ctxPaint.fill();
      // Tres arcos orbitando a distinta velocidad
      for (let k = 0; k < 3; k++) {
        const a0 = ahora * (2.2 + k * 1.1) + k * 2.1;
        ctxPaint.strokeStyle = `hsla(${(_hueBaile + k * 35) % 360}, 95%, 65%, 0.75)`;
        ctxPaint.lineWidth = 3;
        ctxPaint.beginPath();
        ctxPaint.arc(h.x, h.y, R + 10 + k * 11, a0, a0 + Math.PI * 1.25);
        ctxPaint.stroke();
      }
    }
    ctxPaint.restore();
    _hueBaile = (_hueBaile + 0.9) % 360;
  }

  /** Galaxia — estrellas que orbitan en espiral creciente desde las palmas */
  function fxGalaxia(dt) {
    for (const h of _baileHands) {
      if (Math.random() < 0.6) {
        _estrellas.push({
          cx: h.x, cy: h.y,
          ang: Math.random() * Math.PI * 2,
          rad: 12 + Math.random() * 18,
          vel: 1.6 + Math.random() * 2.6,
          hue: (_hueBaile + Math.random() * 70) % 360,
          age: 0, life: 1.7 + Math.random() * 0.8,
        });
      }
    }
    if (_estrellas.length > 240) _estrellas.splice(0, _estrellas.length - 240);
    ctxPaint.save();
    ctxPaint.globalCompositeOperation = 'lighter';
    _estrellas = _estrellas.filter(e => e.age < e.life);
    for (const e of _estrellas) {
      e.age += dt;
      e.ang += e.vel * dt;
      e.rad += 36 * dt; // espiral hacia afuera
      const k = 1 - e.age / e.life;
      const x = e.cx + Math.cos(e.ang) * e.rad;
      const y = e.cy + Math.sin(e.ang) * e.rad * 0.55; // órbita achatada, galáctica
      ctxPaint.fillStyle = `hsla(${e.hue}, 95%, 72%, ${(k * 0.9).toFixed(3)})`;
      ctxPaint.beginPath();
      ctxPaint.arc(x, y, 1.6 + k * 2.4, 0, Math.PI * 2);
      ctxPaint.fill();
    }
    ctxPaint.restore();
    _hueBaile = (_hueBaile + 0.5) % 360;
  }

  function renderBaile(dt) {
    ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height);
    drawBufConPulso(); // si hay un dibujo pintado, queda de fondo latiendo
    switch (efectoActual) {
      case 'quetzal':    fxQuetzal();       break;
      case 'particulas': fxParticulas(dt);  break;
      case 'fuego':      fxFuego(dt);       break;
      case 'rayo':       fxRayo();          break;
      case 'ondas':      fxOndas(dt);       break;
      case 'orbe':       fxOrbe();          break;
      case 'galaxia':    fxGalaxia(dt);     break;
      default:           fxEstela(dt);
    }
    // Las ondas restantes (del efecto ondas) y los halos de gestos
    if (efectoActual !== 'ondas') dibujarOndas(dt);
    dibujarHalos(dt);
    _beatBaile = false; // flanco consumido
  }

  // Loop principal
  let _lastFrameTime = 0;
  let _vizStep = -1;
  function loop(timestamp) {
    const dt = _lastFrameTime ? Math.min((timestamp - _lastFrameTime) / 1000, 0.05) : 0.016;
    _lastFrameTime = timestamp;
    // Dos comparaciones de enteros por cuadro que se pagan solas: si la página
    // arrancó sin tamaño (iframe oculto) y lo gana después sin disparar
    // `resize`, los canvas se ajustan igual en el cuadro siguiente.
    if (window.innerWidth > 0 &&
        (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight)) {
      redimensionar();
    }
    try {
    // El latido corre siempre, aunque no se dibuje: así no pega un salto de
    // fase al volver a música desde pintura o baile.
    const respiro = pasoRespiro(dt);
    state.respiro = null;
    state.registro = null;

    const manosTodas = detectarManos(video);
    // La mano que maneja el puntero se saca del resto: si no, la misma pinza que
    // hace clic tocaría un La en modo música o soltaría un trazo en pintura.
    const manoPuntero = actualizarPuntero(manosTodas);
    // Con el puntero encendido, la izquierda es el clicador (abierta → puño) y
    // también sale: abierta tiene el índice estirado y dibujaría un trazo.
    const manos = manoPuntero
      ? manosTodas.filter(m => m !== manoPuntero && m !== _manoClicador)
      : manosTodas;

    if (modoPintar) {
      // ── Modo pintar ────────────────────────────────────────────────────────
      // Un índice estirado SIEMPRE dibuja. Antes, un puño en la otra mano abría
      // la selección de color por gesto y cortaba el trazo a mitad de camino.
      // Esa vía se eliminó: los colores se eligen con el ratón o con el puntero
      // de mano (🖐 abierta + pinza), que llega a todos los botones.
      let gestureMano = null;
      for (const m of manos) {
        const g = detectarGesturePintura(m);
        if (g) { gestureMano = { mano: m, gesture: g }; break; }
      }
      if (gestureMano) {
        aplicarTrazo(gestureMano.mano, gestureMano.gesture);
      } else {
        ultimoPtoBuf = null; ultimoGesture = null;
      }
      renderFrame(ctx, video, canvas, [], null, null);
      renderPaintCanvas(manos, gestureMano);
    } else if (modoBaile) {
      // ── Modo baile: las manos generan efectos, no controlan la música ──────
      trackBaileHands(manos, dt);
      detectarGestosMusica(dt);
      renderFrame(ctx, video, canvas, [], null, null);
      renderBaile(dt);
    } else {
      // ── Modo normal ────────────────────────────────────────────────────────
      const { ancho, centroY, area, puntos, forma, dosPinzas, subtipoAcid, mayores, menique, diag } = calcularGestos(manos);
      if (forma && forma !== 'dos_triangulos') _formaVistaEn = performance.now();
      // Meñique derecho arriba = el acorde (o la tercera, en notas) se invierte
      const invertido = !!(menique && menique.arriba);

      // Dos pinzas → bloquea. En modo acordes NO: el VI es la pinza derecha y
      // el VII la izquierda, así que al pasar de uno al otro se atraviesa el
      // gesto de bloqueo y el instrumento se trabaría a cada rato. Además el
      // candado congela tempo y nota, que en acordes no significan nada.
      if (dosPinzas && !modoAcordes) {
        victoriaCount = 0; victoriaActivo = false;
        dosPinzasCount++;
        if (dosPinzasCount >= FRAMES_DOS_PINZAS && !dosPinzasActivo) {
          dosPinzasActivo = true;
          if (!locked) setLocked(true);
        }
      } else {
        dosPinzasCount = 0;
        dosPinzasActivo = false;
      }

      // Victoria → desbloquea
      if (!dosPinzas && detectarVictoria(manos)) {
        victoriaCount++;
        if (victoriaCount >= FRAMES_VICTORIA && !victoriaActivo) {
          victoriaActivo = true;
          if (locked) setLocked(false);
        }
      } else {
        victoriaCount = 0;
        victoriaActivo = false;
      }

      // Lock global (dos pinzas): NADA de los gestos altera cómo suena el ritmo
      // de fondo (filtro, wow, tecno). Antes esto también se disparaba con los
      // dos candados puestos, pero desde que arrancan cerrados ese sería el
      // estado normal y el modo tecno/acid nunca se podría activar.
      const bloqueoTotal = locked;

      // Cuadrilátero → área / nota. Tempo y graves NO se tocan con las manos:
      // van solo con el ratón sobre sus sliders. El acid de los dos triángulos
      // sigue moviendo el filtro porque ahí es un efecto, no un control.
      if (ancho !== null) {
        if (!modoAcordes && formaConfirmada === 'dos_triangulos' && !bloqueoTotal) {
          actualizarWow(centroY, ancho, subtipoAcid);
        }

        // Hay cuadrilátero en pantalla: que la nota suene, con ritmo o sin él
        asegurarNotas();

        // En cantar las dos pinzas son un acorde más. El detector no le da forma
        // (es el gesto del candado), así que se le pone nombre acá. Con las dos
        // pinzas el cuadrilátero se aplasta en una línea y el área daría
        // silencio: el volumen sale de la separación, como si la figura tuviera
        // un tercio de pantalla de alto.
        const dosPinzasCantar = modoAcordes && modoCantar && dosPinzas;
        const formaAc = dosPinzasCantar ? 'dos_pinzas' : forma;

        if (state.notasIniciadas) {
          areaHold = AREA_HOLD_MAX;
          actualizarArea(dosPinzasCantar ? ancho * 0.33 : area);

          // Cuántos mayores están arriba: 0 la tríada, 1 la tensión, 2 el color.
          // La línea entre los mayores muestra el estado sin tener que leer nada.
          const complemento = mayores
            ? (mayores[0].estirado ? 1 : 0) + (mayores[1].estirado ? 1 : 0)
            : 0;

          if (modoAcordes) {
            pasoEspiral(formaAc, centroY, ancho, timestamp);
            pasoAcordes(formaAc, centroY, timestamp, complemento, invertido);
          } else {
            // La quinta entra y sale sola: no necesita debounce porque el
            // estirado del mayor ya trae su propia histéresis. Pero cambia lo
            // que se oye igual que un cambio de nota, así que también se acusa:
            // en acordes el complemento ya va dentro de la lectura comprometida
            // y aquí, sin debounce, hay que mirarlo aparte.
            setComplementoNota(complemento);
            setInvertirTercera(invertido);
            if (complemento !== _complNota) {
              _complNota = complemento;
              _registradoEn = timestamp;
            }
            // El meñique sólo se oye con la tercera sonando (los dos mayores)
            if (invertido !== _invNota) {
              _invNota = invertido;
              if (complemento >= 2) _registradoEn = timestamp;
            }
            if (forma === formaCandidato) {
              framesCandidato++;
              if (framesCandidato >= FRAMES_FORMA && forma !== formaConfirmada) {
                formaConfirmada = forma;
                actualizarNota(forma);
                _registradoEn = timestamp;
              }
            } else {
              formaCandidato  = forma;
              framesCandidato = 1;
            }
          }
        }
      } else if (state.notasIniciadas) {
        if (areaHold > 0) { areaHold--; }
        else { actualizarArea(0); }
        formaCandidato  = null;
        framesCandidato = 0;
        if (modoAcordes) { pasoEspiral(null, null, null, timestamp); pasoAcordes(null, null, timestamp, 0); }
        else setComplementoNota(0);
      }

      // Acá vivía el gesto de «dos dedos pegados» (índice y mayor juntos) para
      // arrastrar tempo y graves. Se retiró: era índice y mayor a menos de 0.08,
      // o sea exactamente la postura que el mayor necesita como modificador de
      // acordes y notas. Tempo y graves se mueven solo con el ratón.

      // Cambio de modo normal ↔ techno/acid — bloqueado con candados puestos
      if (state.notasIniciadas && !modoAcordes) {
        const tecno = formaConfirmada === 'dos_triangulos' && !bloqueoTotal;
        if (tecno !== enModoTecno) {
          setModoTecno(tecno);
          if (!tecno) resetNotaAcid();
          enModoTecno = tecno;
        }
      }

      // ── Shaka (ambas manos) → botón Vínculos ────────────────────────────
      if (manos.length >= 2 && manos.every(m => gestoSurfista(m))) {
        shakaCount++;
        if (shakaCount >= FRAMES_SHAKA && !shakaActivo) {
          shakaActivo = true;
          btnVinculos.classList.add('visible');
        }
      } else {
        shakaCount = 0;
        shakaActivo = false;
      }

      // Se calcula DESPUÉS del bloque de nota/acorde: si no, el brillo llegaría
      // un cuadro tarde respecto al sonido que lo dispara.
      if (state.notasIniciadas) {
        state.respiro  = respiro;
        state.registro = timestamp - _registradoEn;
      }

      // `mayores` sólo se dibuja, todavía no dispara nada: primero hay que
      // afinar el umbral con manos de verdad y ver si el salto cae donde toca.
      state.reservaDerecha = reservaCancionero();
      const _pr = panelEl.getBoundingClientRect();
      state.panel = { top: _pr.top, bottom: _pr.bottom, right: _pr.right };
      renderFrame(ctx, video, canvas, manos, puntos, formaConfirmada, vistaAcordes, mayores, menique,
        DIAG && diag ? { ...diag, leida: forma, demora: _acDemora } : null);
      // Limpiar paint canvas en modo normal
      ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height);
    }

    // ── Satélites (activos cuando Vínculos está abierto) ──────────────────
    if (vinculosVisible) {
      const W      = vinculosCanvas.width  || window.innerWidth;
      const H      = vinculosCanvas.height || window.innerHeight;
      const nowMs  = performance.now();

      // Todas las manos con índice apuntando (solo índice extendido, sin restricción de otros dedos)
      const pointing = manos
        .filter(m => indiceApunta(m))
        .map(m => ({ nx: 1 - m[8].x, ny: m[8].y }));

      const newPointers = [];
      for (const p of pointing) {
        // Buscar coincidencia en el frame anterior (por proximidad espacial)
        let prev = null, bestD = 0.25;
        for (const pp of _prevPointers) {
          const d = Math.hypot(p.nx - pp.x, p.ny - pp.y);
          if (d < bestD) { bestD = d; prev = pp; }
        }

        // speeds empieza vacío (no [0]) — evita falso lanzamiento en el 2.º frame
        let speeds = prev ? [...prev.speeds] : [];
        if (prev && dt > 0.005) {
          const vxPx  = ((p.nx - prev.x) / dt) * W;
          const vyPx  = ((p.ny - prev.y) / dt) * H;
          const speed = Math.hypot(vxPx, vyPx);
          speeds = [...speeds, speed].slice(-5); // ventana de 5 frames (~83 ms a 60fps)

          // Lanzar cuando hay un flick claro: speed actual >> promedio de los frames anteriores
          // Necesita al menos 3 frames previos para tener un "estado base" fiable
          const prevSpeeds = speeds.slice(0, -1);
          if (prevSpeeds.length >= 3) {
            const avg = prevSpeeds.reduce((a, b) => a + b) / prevSpeeds.length;
            if (speed > avg * SAT_JERK_RATIO && speed > SAT_MIN_SPEED && nowMs - _lastSatTime > SAT_COOLDOWN) {
              // Lanzar en la dirección exacta del movimiento del dedo en este frame.
              // El satélite lo crea la página /vinculos/ (iframe): misma obra real,
              // con su voz de sinte, nombre efímero, estela y órbita.
              // Dirección y velocidad en unidades normalizadas (fracción de pantalla/s).
              const vnx = vxPx / W;
              const vny = vyPx / H;
              if (vinculosIframe.contentWindow) {
                vinculosIframe.contentWindow.postMessage({
                  type: 'vinculos-launch',
                  x: p.nx,
                  y: p.ny,
                  dirX: vnx,
                  dirY: vny,
                  rawSpeed: Math.hypot(vnx, vny),
                }, location.origin);
              }
              _lastSatTime = nowMs;
              speeds = []; // reset — requiere acumular estado de nuevo antes del próximo tiro
            }
          }
        }
        newPointers.push({ x: p.nx, y: p.ny, speeds });
      }
      _prevPointers = newPointers;

      // Los satélites viven adentro del iframe (/vinculos/) — acá solo se dibujan
      // las estrellas que siguen a los índices, sobre un canvas transparente.
      vinculosCtx.clearRect(0, 0, vinculosCanvas.width, vinculosCanvas.height);

      // Dibujar estrellas siguiendo cada índice (encima de todo lo demás)
      const tw = 0.80 + 0.20 * Math.sin(nowMs / 180);
      for (const fp of newPointers) {
        drawVStar(fp.x, fp.y, -1, [195, 220, 255], tw * 0.9);
      }
    }

    // ── Pulso del beat (pintura viva + baile) — dispara en cada negra ───────
    if (state.step !== _lastStepPulse) {
      _lastStepPulse = state.step;
      if (state.step >= 0 && state.step % 4 === 0) { _pulse = 1; _beatBaile = true; }
    }
    if (_pulse > 0) _pulse = Math.max(0, _pulse - dt * 4); // decae en ~0.25 s

    // ── Indicador de paso actual en el viz de ritmo ─────────────────────────
    if (ritmoViz.style.display === 'block' && _vizStep !== state.step) {
      _vizStep = state.step;
      ritmoViz.querySelectorAll('.viz-cell').forEach(c => {
        c.classList.toggle('now', +c.dataset.step === _vizStep);
      });
    }

    } catch (err) {
      // Un frame que falla (p. ej. colisión de timing en Tone.js) NO debe matar
      // el loop: se ignora ese frame y se sigue, así la app nunca se congela.
      console.error('[Repique Code] frame ignorado:', err);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ── Controles de audio ────────────────────────────────────────────────────────
  // Un solo botón arranca y para: el ■ suelto desapareció de la fila de modos,
  // que ahora es 🎵 / ✏ / 🕺.
  function pintarStart() {
    btnStart.textContent = state.audioIniciado ? 'Parar' : 'Arrancar';
    btnStart.classList.toggle('activo', state.audioIniciado);
  }

  btnStart.addEventListener('click', async () => {
    resumeContextSync();
    if (state.audioIniciado) {
      stopAudio();
      resetTracks();
      // Parar es parar del todo: las notas no vuelven solas hasta que el
      // usuario pida audio otra vez (Arrancar, o volver a entrar a música)
      notasAuto = false;
      pintarStart();
      return;
    }
    notasAuto = true;
    btnStart.disabled = true;
    btnStart.textContent = 'Cargando…';
    status.textContent = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'Iniciando audio…' : 'Cargando samples…';
    try {
      await startAudio();
      status.textContent = '';
    } catch (err) {
      status.textContent = err.message || 'Error de audio';
      console.error('[Repique Code] Audio:', err);
    }
    btnStart.disabled = false;
    pintarStart();
    if (!state.audioIniciado) btnStart.textContent = 'Reintentar';
  });

  volInput.addEventListener('input', () => setVolumen(parseFloat(volInput.value)));

  // ── Modos: música 🎵 / pintura ✏ / baile 🕺 ───────────────────────────────────
  const btnMusica    = document.getElementById('btn-musica');
  const btnBaile     = document.getElementById('btn-baile');
  const paletaBaile  = document.getElementById('paleta-baile');

  function apagarPintura() {
    // ⚠️ Acá había un `zoomActivo = false` de una función de zoom que ya no
    // existe. Los módulos ES son estrictos, así que asignar a una variable no
    // declarada NO crea un global: lanza ReferenceError. Como la app abre en
    // pintura, esta función es lo primero que corre al tocar 🎵 — y la excepción
    // se llevaba puesto el resto del handler, incluido el pintado de la paleta.
    // Resultado: el primer clic en música no hacía nada y había que darle dos.
    modoPintar = false;
    paleta.classList.remove('visible');
    ultimoPtoBuf   = null;
    ultimoGesture  = null;
    ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height);
  }

  /** Música es el modo base: se está en él cuando no hay pintura ni baile */
  function pintarModos() {
    const enMusica = !modoPintar && !modoBaile;
    avisarModoMapa();
    btnPaint.classList.toggle('activo', modoPintar);
    btnBaile.classList.toggle('activo', modoBaile);
    btnMusica.classList.toggle('activo', enMusica);
    // La paleta de música aparece con el modo, igual que la de colores en
    // pintura y la de efectos en baile
    paletaMusica.classList.toggle('visible', enMusica);
    if (!enMusica) {
      menuTono.classList.remove('visible');
      menuInstrumento.classList.remove('visible');
    }
  }

  function apagarBaile() {
    modoBaile = false;
    paletaBaile.classList.remove('visible');
    // Un loop ya sonando SIGUE aunque salgas del baile (a dibujar, etc.); solo
    // se corta con el botón verde. Si estaba armando/grabando, se cancela.
    if (getLooperEstado() !== 'loop') pararLooper();
    _baileHands = [];
    _parts      = [];
    _ondas      = [];
    _estrellas  = [];
    _halos      = [];
  }

  // Refleja el estado del looper en el botón (hoisteada: la usan varios handlers)
  function pintarLoop(e) {
    const b = document.getElementById('btn-loop');
    if (!b) return;
    b.classList.remove('armado', 'rec', 'loop');
    if (e === 'armado')   { b.classList.add('armado'); b.textContent = '● espera'; }
    else if (e === 'rec') { b.classList.add('rec');    b.textContent = '● rec'; }
    else if (e === 'loop'){ b.classList.add('loop');   b.textContent = '■ loop'; }
    else                  { b.textContent = '🔁 loop'; }
  }

  // 🎵 Música: el modo base, apagar los otros dos alcanza para volver a él
  btnMusica.addEventListener('click', () => {
    resumeContextSync(); // el clic es el permiso que pide el navegador
    if (modoPintar) apagarPintura();
    if (modoBaile)  { apagarBaile(); ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height); }
    notasAuto = true;
    asegurarNotas(); // entrar a música ya deja las notas listas para sonar
    pintarModos();
  });

  // ── Acordes y tonalidad ───────────────────────────────────────────────────────
  function pintarTono() {
    const t = TONALIDADES.find(x => x.id === tonalidad);
    btnTono.textContent = t.nombre;
    btnTono.title = `Tonalidad: ${t.nombre} (${t.cifrado}) — la misma canción en el tono que te venga bien`;
    menuTonoGrilla.querySelectorAll('.tono-btn').forEach(b =>
      b.classList.toggle('activo', b.dataset.tono === tonalidad));
  }

  TONALIDADES.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tono-btn';
    b.dataset.tono = t.id;
    b.innerHTML = `${t.nombre}<small>${t.cifrado}</small>`;
    b.addEventListener('click', () => {
      tonalidad = t.id;
      pintarTono();
      // La tabla de acordes (si está abierta) se muda a la tonalidad nueva
      document.getElementById('acordes-iframe')?.contentWindow?.postMessage({ tipo: 'tono', tono: tonalidad }, '*');
      // Transportar en caliente: el acorde que está sonando se muda al tono
      // nuevo sin que haya que rehacer el gesto
      if (modoAcordes && _acSonando) {
        sonarAcorde(frecuenciasAcorde(tonalidad, _acSonando.grado, _acSonando.registro));
        vistaAcordes = { activo: true, ...nombreAcorde(tonalidad, _acSonando.grado), registro: _acSonando.registro };
      }
      menuTono.classList.remove('visible');
    });
    menuTonoGrilla.appendChild(b);
  });
  pintarTono();

  /** Refleja acordes ↔ notas en la paleta: cada uno muestra su propio control */
  function pintarVozMusica() {
    btnNotas.classList.toggle('activo', !modoAcordes);
    btnCantar.classList.toggle('activo', modoCantar);
    filaTono.classList.toggle('visible', modoAcordes);
    filaInstrumento.classList.toggle('visible', !modoAcordes);
    if (modoAcordes) menuInstrumento.classList.remove('visible');
    else             menuTono.classList.remove('visible');
  }

  btnNotas.addEventListener('click', () => {
    resumeContextSync(); // el clic es el permiso que pide el navegador
    modoAcordes = !modoAcordes;
    // Las notas sueltas no tienen modo cantar: se apaga y vuelve la guía normal
    if (!modoAcordes && modoCantar) { modoCantar = false; setRasguido(false); avisarModoMapa(); }
    registroNombre.textContent = '';
    resetAcordes();
    setModoAcordes(modoAcordes);
    pintarVozMusica();
    notasAuto = true;
    asegurarNotas();
  });

  // 🎤 Modo cantar: los acordes de guitarra, con rasguido, y el cancionero arriba de la guía
  btnCantar.addEventListener('click', () => {
    resumeContextSync();
    modoCantar = !modoCantar;
    if (modoCantar && !modoAcordes) {
      modoAcordes = true;
      setModoAcordes(true);
    }
    setRasguido(modoCantar);
    registroNombre.textContent = '';
    resetAcordes();
    pintarVozMusica();
    avisarModoMapa();
    if (modoCantar) abrirMapa();          // la guía de cantar, con el cancionero arriba
    notasAuto = true;
    asegurarNotas();
  });

  btnTono.addEventListener('click', (e) => {
    e.stopPropagation();
    menuTono.classList.toggle('visible');
  });
  btnTono.addEventListener('mouseenter', () => {
    if (modoAcordes) menuTono.classList.add('visible');
  });

  // ── Instrumento de la voz de notas ────────────────────────────────────────────
  function pintarInstrumento() {
    const i = INSTRUMENTOS.find(x => x.id === getInstrumento());
    btnInstrumento.textContent = i.nombre;
    menuInstLista.querySelectorAll('.inst-btn').forEach(b =>
      b.classList.toggle('activo', b.dataset.inst === i.id));
  }

  INSTRUMENTOS.forEach(inst => {
    const b = document.createElement('button');
    b.className = 'inst-btn';
    b.dataset.inst = inst.id;
    b.textContent = inst.nombre;
    b.addEventListener('click', () => {
      setInstrumento(inst.id);
      pintarInstrumento();
      menuInstrumento.classList.remove('visible');
    });
    menuInstLista.appendChild(b);
  });
  pintarInstrumento();

  btnInstrumento.addEventListener('click', (e) => {
    e.stopPropagation();
    menuInstrumento.classList.toggle('visible');
  });
  btnInstrumento.addEventListener('mouseenter', () => {
    if (!modoAcordes) menuInstrumento.classList.add('visible');
  });

  // Estado inicial de la voz de música: acordes encendidos de entrada
  setModoAcordes(modoAcordes);
  resetAcordes();
  pintarVozMusica();

  btnPaint.addEventListener('click', () => {
    resumeContextSync();
    // Volver a tocar ✏ estando en pintura devuelve a música
    modoPintar = !modoPintar;
    if (modoPintar) {
      if (modoBaile) apagarBaile();
      paleta.classList.add('visible');
    } else {
      apagarPintura();
      notasAuto = true;
      asegurarNotas(); // se vuelve a música: las notas quedan listas
    }
    pintarModos();
  });

  // ── Modo baile ────────────────────────────────────────────────────────────────
  btnBaile.addEventListener('click', async () => {
    resumeContextSync(); // iOS: reanudar el contexto en el gesto del usuario (sin await antes)
    if (modoBaile) {
      apagarBaile();
      ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height);
      pintarModos();
      return;
    }
    if (modoPintar) apagarPintura();
    modoBaile = true;
    paletaBaile.classList.add('visible');
    pintarModos();
    pintarLoop(getLooperEstado()); // si un loop quedó sonando, el botón verde lo refleja
    // Los gestos suenan solos, pero el ritmo NO arranca: queda parado hasta
    // que se toque "Arrancar". La base tapaba los sonidos del baile.
    if (!state.sonidosIniciados) {
      const ok = await startSonidos();
      // Si el navegador todavía no abrió el audio, se reintenta al próximo toque
      if (!ok) document.addEventListener('pointerdown', () => startSonidos(), { once: true });
    }
  });

  const efectoBtns = document.querySelectorAll('.efecto-btn');
  efectoBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      efectoActual = btn.dataset.efecto;
      efectoBtns.forEach(b => b.classList.toggle('activo', b === btn));
      _parts = []; _ondas = []; _estrellas = []; // no mezclar partículas de efectos distintos
    });
  });

  // ── Looper de efectos: graba 2 compases de efectos y los deja en loop ─────────
  const btnLoop = document.getElementById('btn-loop');
  if (btnLoop) {
    btnLoop.addEventListener('click', () => {
      if (getLooperEstado() === 'idle') armarLooper();
      else pararLooper();
    });
    onLooperEstado(pintarLoop);
  }

  // ── Configurador: familia + qué sonido dispara cada gesto del baile ───────────
  const LS_SONIDOS = 'repique_baile_config';
  (function cargarConfigGuardada() {
    try {
      const raw = localStorage.getItem(LS_SONIDOS);
      if (raw) importarConfig(JSON.parse(raw));
    } catch (_) { /* sin persistencia, se usan los defaults */ }
  })();
  function guardarConfig() {
    try { localStorage.setItem(LS_SONIDOS, JSON.stringify(exportarConfig())); } catch (_) {}
  }
  function pintarFamilia() {
    const actual = getFamilia();
    document.querySelectorAll('.fam-btn').forEach(b => {
      b.classList.toggle('activo', b.dataset.fam === actual);
    });
  }
  function construirConfigSonidos() {
    const cont = document.getElementById('config-sonidos-rows');
    if (!cont) return;
    const asig = getAsignaciones();
    const lib  = getBiblioteca();
    cont.innerHTML = '';
    GESTOS_BAILE.forEach(g => {
      const row = document.createElement('div');
      row.className = 'cfg-row';
      const label = document.createElement('span');
      label.className = 'cfg-gesto';
      label.textContent = g.nombre;
      const sel = document.createElement('select');
      sel.className = 'cfg-select';
      lib.forEach(s => {
        const o = document.createElement('option');
        o.value = s.id;
        o.textContent = `${s.emoji} ${s.nombre}`;
        if (s.id === asig[g.slot]) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => {
        setAsignacion(g.slot, sel.value);
        guardarConfig();
        previewSonido(sel.value); // escuchá lo que acabás de elegir
      });
      const prev = document.createElement('button');
      prev.className = 'cfg-prev tool-btn';
      prev.textContent = '▶';
      prev.title = 'Escuchar';
      prev.addEventListener('click', () => previewSonido(sel.value));
      row.append(label, sel, prev);
      cont.appendChild(row);
    });
  }
  document.querySelectorAll('.fam-btn').forEach(b => {
    b.addEventListener('click', () => {
      setFamilia(b.dataset.fam);
      guardarConfig();
      pintarFamilia();
      construirConfigSonidos(); // repuebla los desplegables con la paleta de la familia
    });
  });
  pintarFamilia();
  const btnSonidos   = document.getElementById('btn-sonidos');
  const panelSonidos = document.getElementById('config-sonidos');
  if (btnSonidos && panelSonidos) {
    btnSonidos.addEventListener('click', () => {
      const vis = panelSonidos.classList.toggle('visible');
      btnSonidos.classList.toggle('activo', vis);
      if (vis) { pintarFamilia(); construirConfigSonidos(); }
    });
    document.getElementById('config-sonidos-cerrar')?.addEventListener('click', () => {
      panelSonidos.classList.remove('visible');
      btnSonidos.classList.remove('activo');
    });
  }

  colorBtns.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      colorIdx = i;
      colorBtns.forEach((b, j) => b.classList.toggle('activo', j === i));
    });
  });
  // Activar color rojo por defecto
  colorBtns[0]?.classList.add('activo');

  btnLimpiar.addEventListener('click', () => {
    guardarSnapshot(); // deshacer recupera el dibujo limpiado
    bufCtx.clearRect(0, 0, bufCanvas.width, bufCanvas.height);
    ultimoPtoBuf  = null;
    ultimoGesture = null;
    ctxPaint.clearRect(0, 0, canvasPaint.width, canvasPaint.height);
  });

  // ── Herramientas de pintura: estilo, tamaño, espejo, deshacer ────────────────
  const estiloBtns  = document.querySelectorAll('.estilo-btn');
  const tamBtns     = document.querySelectorAll('.tam-btn');
  const btnEspejo   = document.getElementById('btn-espejo');
  const btnMandala  = document.getElementById('btn-mandala');
  const btnDeshacer = document.getElementById('btn-deshacer');

  // Estilos y fractales son dos filas pero UN solo estilo activo: elegir un
  // fractal apaga línea/neón/arcoíris y viceversa.
  const fracBtns = document.querySelectorAll('.frac-btn');

  function pintarEstilos() {
    const esFractal = estiloActual === 'fractal';
    estiloBtns.forEach(b => b.classList.toggle('activo', !esFractal && b.dataset.estilo === estiloActual));
    fracBtns.forEach(b => b.classList.toggle('activo', esFractal && +b.dataset.frac === fractalIdx));
  }

  estiloBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      estiloActual = btn.dataset.estilo;
      pintarEstilos();
    });
  });

  fracBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      estiloActual = 'fractal';
      fractalIdx   = +btn.dataset.frac;
      _fracAcum    = 0; // que el primer árbol del fractal nuevo no salga pegado
      pintarEstilos();
    });
  });
  pintarEstilos();

  tamBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tamIdx = parseInt(btn.dataset.tam, 10);
      tamBtns.forEach(b => b.classList.toggle('activo', b === btn));
    });
  });

  // Espejo y mandala son botones independientes pero excluyentes entre sí:
  // son dos geometrías de réplica distintas, no se pueden encadenar.
  function pintarEspejo() {
    btnEspejo.classList.toggle('activo', espejoModo === 1);
    btnMandala.classList.toggle('activo', espejoModo === 2);
  }
  btnEspejo.addEventListener('click', () => {
    espejoModo = espejoModo === 1 ? 0 : 1;
    pintarEspejo();
  });
  btnMandala.addEventListener('click', () => {
    espejoModo = espejoModo === 2 ? 0 : 2;
    pintarEspejo();
  });
  pintarEspejo(); // que el estado inicial mande, y no la clase escrita en el HTML

  btnDeshacer.addEventListener('click', () => {
    const prev = _snapshots.pop();
    if (!prev) return;
    bufCtx.clearRect(0, 0, bufCanvas.width, bufCanvas.height);
    bufCtx.drawImage(prev, 0, 0);
    ultimoPtoBuf  = null;
    ultimoGesture = null;
  });

  // ── Componer la imagen final: cámara en gris + el dibujo encima ──────────────
  // Dos usos con dos criterios distintos:
  //  · descarga local  → cámara NÍTIDA. La imagen se la queda la persona, no sale
  //    de su dispositivo, y se tiene que reconocer.
  //  · imagen publicada (QR) → cámara DESENFOCADA. Ahí se sabe que estuvo alguien
  //    pero no quién: presencia sí, identidad no.
  //
  // El desenfoque se hace achicando y volviendo a agrandar, NO con ctx.filter,
  // por dos motivos: un ctx.filter no soportado se ignora EN SILENCIO y saldría
  // la cara nítida sin que nadie se entere; y así la fuerza escala sola con la
  // resolución (un blur en px fijos desenfoca menos cuanto más grande la
  // pantalla). El grisado sí va por ctx.filter: si falla sale en color, que es un
  // problema estético, no de privacidad.
  // Ancho al que se reduce la cámara antes de reagrandarla, referido a un guardado
  // de 1920 px. Cuanto más bajo, más fuerte el desenfoque.
  //
  // Estuvo en 137, elegido por el owner mirando caras reales en un banco de pruebas.
  // Bajado a 110 el 5 ago 2026 después de ver dibujos publicados de verdad: lo
  // identificable no depende solo de este número, depende de CUÁNTO OCUPA LA CABEZA
  // dentro del encuadre, y en una instalación la gente se acerca a la cámara. Con la
  // cara ocupando medio cuadro, 137 se quedaba corto.
  const ANCHO_DESENFOQUE = 110;

  /** @param {number} desenfoque 0 = nítida · >0 = ancho reducido de referencia */
  function componerImagen(desenfoque = 0) {
    const W = canvas.width, H = canvas.height;
    const out = document.createElement('canvas');
    out.width  = W;
    out.height = H;
    const octx = out.getContext('2d');
    octx.fillStyle = '#000';
    octx.fillRect(0, 0, W, H);
    try {
      if (desenfoque > 0) {
        const aw = Math.max(2, Math.round(W * desenfoque / 1920));
        const ah = Math.max(2, Math.round(aw * H / W));
        const chico = document.createElement('canvas');
        chico.width  = aw;
        chico.height = ah;
        const cctx = chico.getContext('2d');
        cctx.save();
        cctx.scale(-1, 1);
        cctx.translate(-aw, 0);
        cctx.filter = 'grayscale(1)';
        cctx.imageSmoothingEnabled = true;
        cctx.drawImage(video, 0, 0, aw, ah);
        cctx.restore();
        octx.imageSmoothingEnabled = true;
        octx.drawImage(chico, 0, 0, aw, ah, 0, 0, W, H);
      } else {
        octx.save();
        octx.scale(-1, 1);
        octx.translate(-W, 0);
        octx.filter = 'grayscale(1)';
        octx.drawImage(video, 0, 0, W, H);
        octx.restore();
        octx.filter = 'none';
      }
    } catch (_) { /* sin cámara: queda el fondo negro */ }
    octx.drawImage(bufCanvas, 0, 0); // los trazos siempre nítidos y a color
    return out;
  }

  // ── Guardar: cartel → publicar o descargar ────────────────────────────────
  //
  // El botón guardar ya no baja el archivo directo. Abre un cartel que muestra
  // LA IMAGEN REAL que se publicaría (cámara desenfocada + trazos nítidos) y
  // deja elegir. Ver la imagen explica el desenfoque mejor que cualquier texto,
  // que es justamente el motivo de que el cartel pueda ser tan corto.
  //
  // Dos rutas distintas a propósito:
  //   publicar        → sube la versión DESENFOCADA, que queda pública
  //   solo descargar  → baja la versión NÍTIDA al dispositivo, sin publicar nada
  //
  // El endpoint NO está en /api/ y no es un descuido: Vercel acapara ese espacio
  // de nombres en el sitio que lo aloja, y además su plan no admite más funciones.
  // Vaciar esta constante deshabilita publicar y deja solo la descarga local, que
  // es también lo que hace el plan B cuando no hay red.
  const ENDPOINT_GUARDAR = 'https://estudioprompt.com/rc/publicar';
  const BASE_PAGINAS     = 'https://estudioprompt.com/rc';
  const TIMEOUT_SUBIDA   = 12000; // ms — pasado esto asumimos que no hay red

  const btnGuardar      = document.getElementById('btn-guardar');
  const cartel          = document.getElementById('cartel-guardar');
  const cartelPreview   = document.getElementById('cartel-preview');
  const cartelEstado    = document.getElementById('cartel-estado');
  const btnPublicar     = document.getElementById('btn-publicar');
  const btnSoloDescarga = document.getElementById('btn-solo-descargar');
  const btnCartelCerrar = document.getElementById('btn-cartel-cerrar');

  const resultado   = document.getElementById('resultado-guardado');
  const resNombreA  = document.getElementById('res-nombre-a');
  const resNombreB  = document.getElementById('res-nombre-b');
  const resQR       = document.getElementById('res-qr');
  const resUrl      = document.getElementById('res-url');
  const btnResCerrar = document.getElementById('btn-res-cerrar');

  function descargarPNG(canvasImg, nombre) {
    const a = document.createElement('a');
    a.download = nombre;
    a.href = canvasImg.toDataURL('image/png');
    a.click();
  }

  // ⚠️ LAS IMÁGENES SE CONGELAN AL ABRIR EL CARTEL, Y ES LO MÁS IMPORTANTE DE ACÁ.
  //
  // Antes se componían dos veces: una para la vista previa y otra al pulsar
  // publicar. Como la cámara nunca deja de correr, eran DOS FOTOGRAMAS DISTINTOS:
  // la persona aceptaba una imagen y se publicaba otra. Eso vacía de sentido el
  // cartel entero — el trato es «esto es exactamente lo que se va a publicar».
  //
  // Se capturan las dos versiones en el mismo instante (sin await entre medias,
  // así que leen el mismo fotograma de `video`) y a partir de ahí NO SE VUELVE A
  // MIRAR LA CÁMARA: publicar y descargar usan estas.
  let imagenPublicar = null;  // desenfocada — la que se sube
  let imagenDescargar = null; // nítida — la que baja al dispositivo

  function cerrarCartel() {
    cartel.classList.remove('visible');
    cartelEstado.textContent = '';
    cartelEstado.classList.remove('error');
    btnPublicar.disabled = false;
    imagenPublicar = null;
    imagenDescargar = null;
  }

  btnGuardar.addEventListener('click', () => {
    // Las dos, del mismo fotograma. No separar estas dos líneas ni meter nada
    // asíncrono entre ellas.
    imagenPublicar  = componerImagen(ANCHO_DESENFOQUE);
    imagenDescargar = componerImagen(0);

    cartelEstado.textContent = '';
    cartelEstado.classList.remove('error');

    // La vista previa es literalmente el canvas que se va a subir, no otro.
    // Va en try: si la previa falla, el cartel TIENE que abrirse igual. Antes
    // una excepción acá dejaba el botón guardar sin hacer nada visible.
    try {
      cartelPreview.width  = imagenPublicar.width;
      cartelPreview.height = imagenPublicar.height;
      cartelPreview.getContext('2d').drawImage(imagenPublicar, 0, 0);
    } catch (err) {
      console.error('[Repique Code] vista previa:', err);
      cartelEstado.textContent = 'No se pudo mostrar la vista previa.';
    }

    if (!ENDPOINT_GUARDAR) {
      btnPublicar.disabled = true;
      cartelEstado.textContent = 'Publicar todavía no está disponible.';
    } else {
      btnPublicar.disabled = false;
    }

    cartel.classList.add('visible');
  });

  btnSoloDescarga.addEventListener('click', () => {
    if (!imagenDescargar) return;
    descargarPNG(imagenDescargar, 'repique-code-pintura.png'); // nítida, mismo fotograma
    cerrarCartel();
  });

  btnCartelCerrar.addEventListener('click', cerrarCartel);

  btnResCerrar.addEventListener('click', () => {
    resultado.classList.remove('visible');
    cerrarCartel();
  });

  btnPublicar.addEventListener('click', async () => {
    if (!ENDPOINT_GUARDAR || !imagenPublicar) return;

    // Guardadas aparte: cerrarCartel() las pone a null, y el plan B de más abajo
    // corre después de que eso pueda haber pasado.
    const paraSubir = imagenPublicar;
    const paraBajar = imagenDescargar;

    btnPublicar.disabled = true;
    cartelEstado.classList.remove('error');
    cartelEstado.textContent = 'Subiendo…';

    try {
      // ESTA es la imagen que vio la persona en el cartel, no una nueva.
      const blob = await new Promise((res, rej) => {
        paraSubir.toBlob(b => (b ? res(b) : rej(new Error('sin blob'))), 'image/png');
      });

      // AbortController y no solo el timeout del fetch: la wifi de un centro
      // cívico puede aceptar la conexión y después no contestar nunca.
      const corte = new AbortController();
      const reloj = setTimeout(() => corte.abort(), TIMEOUT_SUBIDA);

      const r = await fetch(ENDPOINT_GUARDAR, {
        method: 'POST',
        body: blob,
        headers: { 'Content-Type': 'image/png' },
        signal: corte.signal,
      });
      clearTimeout(reloj);

      if (!r.ok) throw new Error(`servidor respondió ${r.status}`);
      const { slug, k } = await r.json();
      if (!slug) throw new Error('el servidor no devolvió nombre');

      await mostrarResultado(slug, k);
    } catch (_) {
      // PLAN B. Nunca dejar a la persona con las manos vacías delante del
      // público: si la subida falla, se lleva el archivo igual y se le dice.
      // También el fotograma congelado: para cuando esto corre pueden haber
      // pasado 12 segundos de timeout y la cámara está en otra cosa.
      if (paraBajar) descargarPNG(paraBajar, 'repique-code-pintura.png');
      cartelEstado.classList.add('error');
      cartelEstado.textContent =
        'No se pudo publicar (sin conexión). Te descargamos el dibujo al dispositivo.';
      btnPublicar.disabled = false;
    }
  });

  // ── La pantalla del resultado ─────────────────────────────────────────────
  //
  // LA PALABRA VA MÁS GRANDE QUE EL QR, y no es una decisión estética.
  // El QR exige tener el teléfono en la mano, con batería y cámara, en ese
  // momento exacto. La palabra te la podés acordar, anotar, o decírsela a
  // alguien, y tipearla a la noche desde tu casa. Eso es lo que hace que el
  // sistema de nombres trabaje de verdad en vez de ser un adorno.
  async function mostrarResultado(slug, k) {
    const url = `${BASE_PAGINAS}/${slug}?k=${k}`;
    const [a, b] = slug.split('-');

    resNombreA.textContent = a;
    resNombreB.textContent = b;
    resUrl.textContent = `${BASE_PAGINAS.replace('https://', '')}/${slug}`;

    try {
      // La librería va EMPAQUETADA, no desde un CDN: la wifi del centro cívico
      // puede fallar, y el modelo de MediaPipe ya depende de la red. No sumar
      // otra dependencia externa justo en el momento del resultado.
      const { default: QRCode } = await import('qrcode');
      await QRCode.toCanvas(resQR, url, {
        width: 220,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      });
      resQR.style.display = 'block';
    } catch (_) {
      // Sin QR la palabra sigue sirviendo, que era justamente la idea.
      resQR.style.display = 'none';
    }

    cartel.classList.remove('visible');
    resultado.classList.add('visible');
  }

  // ── Slider lineal de tempo ────────────────────────────────────────────────────
  const sliderTrack = document.getElementById('tempo-slider-track');
  const sliderFill  = document.getElementById('tempo-slider-fill');
  const sliderThumb = document.getElementById('tempo-slider-thumb');
  const tempoBpmLabel = document.getElementById('tempo-bpm-label');
  const TRACK_H = 150; // px, debe coincidir con CSS

  function actualizarSlider(bpm) {
    const t = (bpm - 80) / 100;
    const fillH = t * TRACK_H;
    const thumbTop = (1 - t) * TRACK_H - 2; // centrar el thumb
    sliderFill.style.height = fillH + 'px';
    sliderThumb.style.top   = thumbTop + 'px';
    tempoBpmLabel.textContent = Math.round(bpm);
  }

  // ── Slider de filtro (graves/agudos) ─────────────────────────────────────────
  const filtroTrack = document.getElementById('filtro-slider-track');
  const filtroFill  = document.getElementById('filtro-slider-fill');
  const filtroThumb = document.getElementById('filtro-slider-thumb');
  const filtroLabel = document.getElementById('filtro-label');

  function actualizarSliderFiltro(t) {
    filtroFill.style.height = t * TRACK_H + 'px';
    filtroThumb.style.top   = (1 - t) * TRACK_H - 2 + 'px';
    filtroLabel.textContent = t > 0.66 ? 'agudos' : t > 0.33 ? 'medios' : 'graves';
  }

  // Arrastre con el ratón sobre el track: la ÚNICA vía para tempo y graves
  let _mouseDrag = null;
  let _mouseDragFiltro = null;
  sliderTrack.addEventListener('mousedown', (e) => {
    _mouseDrag = { startY: e.clientY, startBPM: _bpmTarget };
    e.preventDefault();
  });
  filtroTrack.addEventListener('mousedown', (e) => {
    _mouseDragFiltro = { startY: e.clientY, startT: _filtroT };
    e.preventDefault();
  });
  document.addEventListener('mousemove', (e) => {
    if (_mouseDrag) {
      const delta = _mouseDrag.startY - e.clientY;
      _bpmTarget = Math.max(80, Math.min(180, _mouseDrag.startBPM + delta * 0.8));
      actualizarBPM(_bpmTarget);
      actualizarSlider(_bpmTarget);
    }
    if (_mouseDragFiltro) {
      const delta = _mouseDragFiltro.startY - e.clientY;
      _filtroT = Math.max(0, Math.min(1, _mouseDragFiltro.startT + delta / TRACK_H));
      actualizarFiltro(_filtroT);
      actualizarSliderFiltro(_filtroT);
    }
  });
  document.addEventListener('mouseup', () => { _mouseDrag = null; _mouseDragFiltro = null; });

  // Los candados de los sliders se fueron con el gesto que bloqueaban. Un
  // candado que no traba nada es peor que no tenerlo: promete un estado que ya
  // no existe.

  actualizarSlider(_bpmTarget);
  actualizarSliderFiltro(_filtroT);

  // ── Selector de ritmo ────────────────────────────────────────────────────────
  const ritmoViz      = document.getElementById('ritmo-viz');
  const vizTitulo     = document.getElementById('ritmo-viz-titulo');
  const ritmoNombreEl = document.getElementById('ritmo-nombre');
  let ritmoActivoIdx  = 5; // CANDOMByte por defecto

  const VIZ_TRACKS = [
    { key: 'chico',   label: '🪘 chico',   color: 'rgba(255,255,255,0.82)' },
    { key: 'repique', label: '🥁 piano',   color: '#e63946' },
    { key: 'piano',   label: '🛢 repique', color: '#e67e22' },
    { key: 'madera',  label: '🥢 madera',  color: '#1abc9c' },
    { key: 'bombo',   label: '💥 bombo',   color: '#4a90e2' },
  ];

  let _vizRect   = null;  // rect del botón que abrió el viz (para re-render)
  let _vizIdx    = null;  // qué ritmo muestra el viz
  let _vizOpener = null;  // quién abrió el viz: índice de ritmo o 'rit' (♩)

  function ocultarViz() {
    ritmoViz.style.display = '';
    _vizOpener = null;
  }

  // Aplica una edición de patrón en tiempo real: re-arma las secuencias
  // (Tone.Sequence NO relee el array mutado) y activa ese ritmo para escucharlo
  function aplicarEdicion(idx) {
    cambiarRitmo(idx);
    ritmoActivoIdx = idx;
    ritmoNombreEl.textContent = ritmoBtns[idx].textContent;
    ritmoBtns.forEach((b, j) => b.classList.toggle('activo', j === idx));
    mostrarViz(idx, _vizRect);
  }

  function mostrarViz(idx, btnRect) {
    const patron   = BANCO_PATRONES[idx];
    const editable = idx !== CANDOMBE_REAL_IDX; // el loop grabado no se edita
    _vizIdx  = idx;
    _vizRect = btnRect;
    vizTitulo.textContent = ritmoBtns[idx].textContent;
    while (ritmoViz.children.length > 1) ritmoViz.removeChild(ritmoViz.lastChild);
    ritmoViz.classList.toggle('editable', editable);

    VIZ_TRACKS.forEach(track => {
      const fila = document.createElement('div');
      fila.className = 'viz-track';

      const label = document.createElement('span');
      label.className = 'viz-label';
      label.textContent = track.label;
      fila.appendChild(label);

      const celdas = document.createElement('div');
      celdas.className = 'viz-cells';

      patron[track.key].forEach((hit, paso) => {
        if (paso > 0 && paso % 4 === 0) {
          const gap = document.createElement('div');
          gap.className = 'viz-gap';
          celdas.appendChild(gap);
        }
        const celda = document.createElement('div');
        celda.className = 'viz-cell' + (hit ? ' hit' : '');
        celda.dataset.step = paso;
        if (hit) celda.style.background = track.color;

        if (editable) {
          celda.addEventListener('click', (e) => {
            e.stopPropagation();
            BANCO_PATRONES[idx][track.key][paso] = hit ? null : 1;
            // En tiempo real: re-arma las secuencias y suena en la próxima pasada
            aplicarEdicion(idx);
          });
        }

        celdas.appendChild(celda);
      });

      fila.appendChild(celdas);
      ritmoViz.appendChild(fila);
    });

    if (editable) {
      const footer = document.createElement('div');
      footer.id = 'viz-footer';

      const hint = document.createElement('span');
      hint.id = 'viz-edit-hint';
      hint.textContent = 'clic para editar · en tiempo real';

      const btns = document.createElement('div');
      btns.id = 'viz-footer-btns';

      const btnReset = document.createElement('button');
      btnReset.id = 'viz-reset-btn';
      btnReset.textContent = '↺ limpiar';
      btnReset.addEventListener('click', (e) => {
        e.stopPropagation();
        ['piano', 'repique', 'chico', 'madera', 'bombo'].forEach(key => {
          BANCO_PATRONES[idx][key].fill(null);
        });
        aplicarEdicion(idx);
      });

      btns.appendChild(btnReset);
      footer.appendChild(hint);
      footer.appendChild(btns);
      ritmoViz.appendChild(footer);
    }

    // Posición inteligente: derecha del botón, ajustada para no salirse de pantalla
    ritmoViz.style.visibility = 'hidden';
    ritmoViz.style.display = 'block';
    const vw  = window.innerWidth;
    const vh  = window.innerHeight;
    const vw2 = ritmoViz.offsetWidth;
    const vh2 = ritmoViz.offsetHeight;
    const left = (btnRect.right + 10 + vw2 < vw) ? btnRect.right + 10 : btnRect.left - vw2 - 10;
    const top  = Math.min(Math.max(8, btnRect.top - 4), vh - vh2 - 8);
    ritmoViz.style.left       = left + 'px';
    ritmoViz.style.top        = top + 'px';
    ritmoViz.style.bottom     = 'auto';
    ritmoViz.style.visibility = '';
  }

  // El viz NUNCA se cierra solo (ni mouseleave ni clic afuera) — solo lo cierra
  // un nuevo clic en el mismo botón que lo abrió, o el ♩.

  // ♩ hover → abre viz del ritmo activo (solo si no hay otro viz abierto)
  btnRitmo.addEventListener('mouseenter', () => {
    if (ritmoViz.style.display === 'block') return;
    mostrarViz(ritmoActivoIdx, btnRitmo.getBoundingClientRect());
    _vizOpener = 'rit';
  });

  // ♩ click → si el viz está abierto: lo cierra; si está cerrado: abre el menú de ritmos
  btnRitmo.addEventListener('click', (e) => {
    e.stopPropagation();
    if (ritmoViz.style.display === 'block') {
      ocultarViz();
      menuRitmo.classList.remove('visible');
    } else {
      menuRitmo.classList.toggle('visible');
    }
  });

  ritmoBtns.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      cambiarRitmo(i);
      ritmoActivoIdx = i;
      ritmoNombreEl.textContent = btn.textContent;
      ritmoBtns.forEach((b, j) => b.classList.toggle('activo', j === i));
      // Toggle: el mismo botón que abrió el viz lo cierra; otro botón lo muestra.
      // El menú queda abierto para poder re-clickear el mismo botón.
      if (ritmoViz.style.display === 'block' && _vizOpener === i) {
        ocultarViz();
      } else {
        mostrarViz(i, btn.getBoundingClientRect());
        _vizOpener = i;
      }
    });
    btn.addEventListener('mouseenter', () => {
      // Hover solo abre si no hay un viz ya abierto — no pisa al editor
      if (ritmoViz.style.display === 'block') return;
      mostrarViz(i, btn.getBoundingClientRect());
      _vizOpener = i;
    });
  });

  // ── Guía desplegable ──────────────────────────────────────────────────────────
  const btnGuia       = document.getElementById('btn-guia');
  const guia          = document.getElementById('guia');
  const guiaDetalle   = document.getElementById('guia-detalle');
  const btnGuiaDetalle   = document.getElementById('btn-guia-detalle');
  const btnCerrarDetalle = document.getElementById('btn-cerrar-detalle');

  // El «?» despliega el mapa de manos (dibujos de cada forma con su acorde).
  // La tabla rápida #guia queda en el HTML pero ya no se abre desde acá; la
  // guía completa de texto sigue a un clic, desde la barra del mapa.
  const mapaOverlay   = document.getElementById('mapa-overlay');
  const mapaIframe    = document.getElementById('mapa-iframe');
  // La lámina muestra sólo lo del modo activo (#pintar, #musica, #baile), y
  // siempre arriba cómo se usan los botones con las manos.
  const modoDelMapa = () => modoPintar ? 'pintar' : modoBaile ? 'baile' : modoCantar ? 'cantar' : 'musica';
  // Ojo: pintarModos() la llama desde arriba del archivo, antes de que existan
  // las const de acá (zona muerta temporal). Por eso busca el iframe ella misma.
  function avisarModoMapa() {
    const fr = document.getElementById('mapa-iframe');
    actualizarCancionero();
    if (!fr || !fr.getAttribute('src')) return;
    const m = modoPintar ? 'pintar' : modoBaile ? 'baile' : modoCantar ? 'cantar' : 'musica';
    try { fr.contentWindow.location.hash = m; } catch (_) {}
    actualizarCancionero();
  }
  // ── El cancionero, arriba de la guía, sólo en modo cantar ────────────────────
  // Es otra página del mismo build (cancionero.html): se pega una canción con
  // acordes y sale con las manos de cada acorde. Se carga la primera vez que se
  // entra a cantar. Busca los nodos por id porque, como avisarModoMapa, puede
  // correr antes de que existan las const de esta parte.
  /** Cuánto ancho tapa el cancionero arriba a la derecha (0 si no está a la vista) */
  function reservaCancionero() {
    const ov = document.getElementById('mapa-overlay');
    if (!ov || !ov.classList.contains('visible') || !ov.classList.contains('cantar')) return 0;
    const r = ov.getBoundingClientRect();
    return r.top < 140 ? window.innerWidth - r.left + 12 : 0;
  }

  function actualizarCancionero() {
    const ov = document.getElementById('mapa-overlay');
    const fr = document.getElementById('cancionero-iframe');
    if (!ov || !fr) return;
    const cantar = modoCantar && !modoPintar && !modoBaile;
    ov.classList.toggle('cantar', cantar);
    if (!cantar) document.getElementById('acordes-overlay')?.classList.remove('visible');
    const bg = document.getElementById('btn-mapa-guia');
    if (bg) bg.textContent = cantar ? 'Acordes →' : 'Guía →';
    if (cantar && !fr.getAttribute('src')) fr.setAttribute('src', 'cancionero.html?modo=cantar&guia');
  }
  // El cancionero deduce la tonalidad de la canción y se la pasa al instrumento
  window.addEventListener('message', (e) => {
    const d = e.data;
    const fr = document.getElementById('cancionero-iframe');
    const fa = document.getElementById('acordes-iframe');
    const deAca = (fr && e.source === fr.contentWindow) || (fa && e.source === fa.contentWindow);
    if (!deAca || !d || d.tipo !== 'cancionero-tono') return;
    if (typeof d.tono === 'string' && /^[A-G][#b♯♭]?$/.test(d.tono) && d.tono !== tonalidad)
      menuTonoGrilla.querySelector(`[data-tono="${d.tono}"]`)?.click();
  });
  // El cancionero avisa cuánto mide y si ya tiene una canción: con canción, la
  // guía pasa a ser la canción (la lámina se esconde y la columna se ensancha)
  window.addEventListener('message', (e) => {
    const d = e.data;
    const fr = document.getElementById('cancionero-iframe');
    if (!fr || e.source !== fr.contentWindow || !d || d.tipo !== 'cancionero-alto') return;
    document.getElementById('mapa-overlay').classList.toggle('con-cancion', !!d.conCancion);
    document.getElementById('mapa-overlay').classList.toggle('libro', !!d.libro);
    // 29 nov 2026: el panel mide lo que mide la canción (sin aire a la derecha)
    const ov = document.getElementById('mapa-overlay');
    ov.style.width = (d.conCancion && d.ancho) ? Math.max(220, Math.min(Number(d.ancho), window.innerWidth * 0.62)) + 'px' : '';
    const tope = window.innerHeight - 64;   // la barra del mapa y un margen
    fr.style.height = Math.max(60, Math.min(Number(d.alto) || 0, tope)) + 'px';
  });

  // La lámina avisa cuánto mide en cada modo: el panel toma esa forma
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (e.source === mapaIframe.contentWindow && d && d.tipo === 'mapa-medida' && d.ancho && d.alto) {
      mapaIframe.style.aspectRatio = `${d.ancho} / ${d.alto}`;
    }
  });
  const abrirMapa  = () => {
    if (!mapaIframe.getAttribute('src')) mapaIframe.setAttribute('src', 'mapa-de-manos.html?compacto#' + modoDelMapa());
    else avisarModoMapa();
    actualizarCancionero();
    guia.classList.remove('visible');
    mapaOverlay.classList.add('visible');
  };
  const cerrarMapa = () => mapaOverlay.classList.remove('visible');

  btnGuia.addEventListener('click', (e) => {
    e.stopPropagation();
    mapaOverlay.classList.contains('visible') ? cerrarMapa() : abrirMapa();
  });
  document.getElementById('btn-cerrar-mapa').addEventListener('click', cerrarMapa);
  // Se entra en música con el mapa ya abierto: lo primero que se ve es qué
  // figura da cada acorde (Do, Re, Mi…). Pedido de Damián, 19 nov 2026.
  pintarModos();
  abrirMapa();
  // En cantar, «Guía →» abre todos los acordes con sus manos, que es lo que
  // necesita quien canta; en los otros modos, la guía de texto de siempre.
  const acordesOverlay = document.getElementById('acordes-overlay');
  const acordesIframe  = document.getElementById('acordes-iframe');
  const cerrarAcordes  = () => acordesOverlay.classList.remove('visible');
  function abrirAcordes() {
    if (!acordesIframe.getAttribute('src')) acordesIframe.setAttribute('src', `acordes.html?tono=${encodeURIComponent(tonalidad)}`);
    else acordesIframe.contentWindow?.postMessage({ tipo: 'tono', tono: tonalidad }, '*');
    acordesOverlay.classList.add('visible');
  }
  document.getElementById('btn-cerrar-acordes').addEventListener('click', cerrarAcordes);
  document.getElementById('btn-acordes-mapa').addEventListener('click', (e) => {
    e.stopPropagation(); cerrarAcordes(); abrirMapa();
  });
  document.getElementById('btn-mapa-guia').addEventListener('click', (e) => {
    e.stopPropagation();
    cerrarMapa();
    if (modoCantar && !modoPintar && !modoBaile) abrirAcordes();
    else guiaDetalle.classList.add('visible');
  });

  btnGuiaDetalle.addEventListener('click', (e) => {
    e.stopPropagation();
    guia.classList.remove('visible');
    guiaDetalle.classList.add('visible');
  });
  btnCerrarDetalle.addEventListener('click', () => guiaDetalle.classList.remove('visible'));
  guiaDetalle.addEventListener('click', (e) => {
    if (e.target === guiaDetalle) guiaDetalle.classList.remove('visible');
  });

  document.addEventListener('click', (e) => {
    if (!guia.contains(e.target) && e.target !== btnGuia) guia.classList.remove('visible');
    // El clic afuera cierra solo el menú — el viz queda hasta que lo cierre su botón
    if (!menuRitmo.contains(e.target) && e.target !== btnRitmo && !ritmoViz.contains(e.target)) {
      menuRitmo.classList.remove('visible');
    }
    if (!menuTono.contains(e.target) && e.target !== btnTono) {
      menuTono.classList.remove('visible');
    }
    if (!menuInstrumento.contains(e.target) && e.target !== btnInstrumento) {
      menuInstrumento.classList.remove('visible');
    }
  });

  // ── Vínculos ──────────────────────────────────────────────────────────────
  const btnVinculos       = document.getElementById('btn-vinculos');
  const vinculosOverlay   = document.getElementById('vinculos-overlay');
  const vinculosIframe    = document.getElementById('vinculos-iframe');
  const btnCerrarVinculos = document.getElementById('btn-cerrar-vinculos');
  const btnFsVinculos     = document.getElementById('btn-fs-vinculos');

  // Pantalla completa del overlay de Vínculos. La obra (/vinculos/, en el
  // iframe) no dibuja su propio botón ahí adentro — nos manda el pedido por
  // postMessage con el mismo contrato que usa /vinculos-indice.
  const fsHabilitado = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const fsElementoActual = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsEntrar  = () => (document.documentElement.requestFullscreen
    ? document.documentElement.requestFullscreen() : document.documentElement.webkitRequestFullscreen?.());
  const fsSalir   = () => (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen?.());
  const fsAlternar = () => {
    try {
      const p = fsElementoActual() ? fsSalir() : fsEntrar();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignorar */ }
  };
  if (btnFsVinculos) {
    if (fsHabilitado) {
      const pintarFs = () => {
        const activo = !!fsElementoActual();
        btnFsVinculos.textContent = activo ? '⤢' : '⛶';
        btnFsVinculos.title = activo ? 'Salir de pantalla completa' : 'Pantalla completa';
      };
      document.addEventListener('fullscreenchange', pintarFs);
      document.addEventListener('webkitfullscreenchange', pintarFs);
      btnFsVinculos.addEventListener('click', fsAlternar);
      pintarFs();
    } else {
      btnFsVinculos.style.display = 'none'; // Safari de iPhone
    }
  }
  window.addEventListener('message', (e) => {
    if (!vinculosVisible || e.origin !== location.origin || !e.data || e.data.tipo !== 'ep-fs') return;
    if (e.data.accion === 'alternar') fsAlternar();
  });
  window.addEventListener('keydown', (e) => {
    if (!vinculosVisible) return;
    if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) fsAlternar();
  });

  btnVinculos.addEventListener('click', () => {
    vinculosIframe.src = '/vinculos/';
    vinculosOverlay.classList.add('visible');
    vinculosVisible = true;
    btnVinculos.classList.remove('visible');
    shakaCount  = 0;
    shakaActivo = false;
  });

  btnCerrarVinculos.addEventListener('click', () => {
    vinculosOverlay.classList.remove('visible');
    vinculosVisible    = false;
    vinculosIframe.src = '';
    _prevPointers = [];
    vinculosCtx.clearRect(0, 0, vinculosCanvas.width, vinculosCanvas.height);
    if (fsElementoActual()) fsAlternar(); // no dejar la app en pantalla completa al cerrar la obra
  });
}

init();
