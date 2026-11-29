/**
 * hands.js — Inicialización, detección y clasificación geométrica de la mano
 */

import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export const PUNTA_IDS = [4, 8, 12, 16, 20];

let handLandmarker = null;
let ultimoTimestamp = -1;
let ultimaLateralidad = []; // paralelo a los landmarks de la última detección

export async function initHands() {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
  );
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
      delegate: 'GPU',
    },
    runningMode: 'VIDEO',
    numHands: 2,
  });
}

export function detectarManos(video) {
  if (!handLandmarker || video.readyState < 2) return [];
  const ahora = performance.now();
  if (ahora <= ultimoTimestamp) return [];
  ultimoTimestamp = ahora;
  const resultado = handLandmarker.detectForVideo(video, ahora);
  ultimaLateralidad = (resultado.handedness ?? []).map(h => h[0]?.categoryName ?? '');
  return resultado.landmarks ?? [];
}

/**
 * 'Left' | 'Right' de la mano i de la última detección, tal cual lo reporta
 * MediaPipe. Probado con cámara (5 ago 2026): con el video tal como lo entrega
 * esta app la etiqueta coincide con la mano REAL — 'Right' es la derecha. La
 * documentación sugiere lo contrario (dice que asume imagen espejada); en la
 * práctica no hay que invertir nada.
 */
export function lateralidad(i) {
  return ultimaLateralidad[i] ?? '';
}

// índice, medio, anular, meñique  →  tracks: madera, chico, repique, piano
const PARES_DEDOS = [[8, 6], [12, 10], [16, 14], [20, 18]];

/**
 * Devuelve [bool,bool,bool,bool] con qué dedos están extendidos (mano 0),
 * o null si no hay mano detectada.
 */
export function detectarDedos(manos) {
  if (!manos.length) return null;
  const lm = manos[0];
  if (!lm || lm.length < 21) return null;
  return PARES_DEDOS.map(([tip, pip]) => lm[tip].y < lm[pip].y);
}

/**
 * Devuelve true cuando se hace señal de victoria (✌️) con una sola mano visible:
 * índice y medio arriba, anular y meñique abajo.
 */
export function detectarVictoria(manos) {
  if (manos.length !== 1) return false;
  const lm = manos[0];
  if (!lm || lm.length < 21) return false;
  const indice  = lm[8].y  < lm[6].y;
  const medio   = lm[12].y < lm[10].y;
  const anular  = lm[16].y < lm[14].y;
  const menique = lm[20].y < lm[18].y;
  return indice && medio && !anular && !menique;
}

/**
 * Devuelve true cuando todos los dedos están juntos en un punto
 * (la expansión del bounding box de las 5 puntas es pequeña).
 */
export function detectarDedosJuntos(manos) {
  if (!manos.length) return false;
  const lm = manos[0];
  if (!lm || lm.length < 21) return false;
  const tips = [4, 8, 12, 16, 20].map(i => lm[i]);
  const xs = tips.map(p => p.x);
  const ys = tips.map(p => p.y);
  const spread = (Math.max(...xs) - Math.min(...xs)) + (Math.max(...ys) - Math.min(...ys));
  return spread < 0.22;
}

// ─── Dedo mayor: recogido o estirado ─────────────────────────────────────────
//
// Se mide la distancia de la PUNTA (12) a la muñeca (0) dividida por la del
// NUDILLO (9) a la muñeca. Estirado, la punta se va casi al doble; recogido,
// vuelve hacia la palma y la razón cae a ~1.
//
// ⚠️ NO se mide por altura de la punta, que es como lo hace el resto del código
// viejo: eso se rompe en cuanto se inclina la mano. Esto es una proporción entre
// dos medidas de la MISMA mano, así que no le afecta ni la rotación ni la
// distancia a la cámara — igual que la clasificación de formas.
//
// De paso, la misma cuenta da los dos anclajes de la línea: el nudillo cuando
// está recogido, la punta cuando sale.
const MAYOR_FUERA  = 1.65; // por encima → estirado
const MAYOR_DENTRO = 1.35; // por debajo → recogido
// Histéresis por ranura (0 = izquierda, 1 = derecha): entre los dos umbrales se
// mantiene el estado anterior, si no la línea parpadea en la frontera.
const _mayorEstirado = [false, false];

function medirMayor(mano, ranura) {
  const d = (a, b) => Math.hypot(mano[a].x - mano[b].x, mano[a].y - mano[b].y);
  const palma = d(0, 9);
  const razon = palma > 0.001 ? d(0, 12) / palma : 0;
  if (razon > MAYOR_FUERA)       _mayorEstirado[ranura] = true;
  else if (razon < MAYOR_DENTRO) _mayorEstirado[ranura] = false;
  const estirado = _mayorEstirado[ranura];
  return { estirado, razon, punto: estirado ? mano[12] : mano[9] };
}

// ─── Meñique derecho: invierte el acorde (mayor ↔ menor) ──────────────────────
//
// La misma cuenta que el mayor —punta sobre nudillo, medidas desde la muñeca—
// pero con el nudillo del PROPIO meñique (17), que está más cerca de la muñeca
// que el del mayor: así la razón no depende del largo de cada dedo.
//
// ⚠️ NO se exige que el anular quede abajo. El anular y el meñique comparten
// tendón y casi nadie levanta el meñique solo: si se pidiera el anular abajo,
// el gesto sólo le saldría a quien toca la guitarra.
//
// ⚠️ Umbrales PROVISORIOS, sin calibrar con manos de verdad. La lectura en
// pantalla («meñique der …») está para afinarlos.
const MENIQUE_FUERA  = 1.65; // por encima → arriba
const MENIQUE_DENTRO = 1.40; // por debajo → recogido
let _meniqueArriba = false;

function medirMenique(mano) {
  const d = (a, b) => Math.hypot(mano[a].x - mano[b].x, mano[a].y - mano[b].y);
  const base  = d(0, 17);
  const razon = base > 0.001 ? d(0, 20) / base : 0;
  if (razon > MENIQUE_FUERA)       _meniqueArriba = true;
  else if (razon < MENIQUE_DENTRO) _meniqueArriba = false;
  return { arriba: _meniqueArriba, razon, punto: mano[20], base: mano[17] };
}

// ─── Pinza: pulgar contra índice, en proporción a la mano ─────────────────────
//
// La distancia de las yemas (4–8) dividida por el largo de la palma (0–9) de la
// MISMA mano: así no depende de lo cerca que esté la mano de la cámara.
// Calibrado para coincidir con el umbral viejo (0,07) a la distancia de siempre,
// con la palma en ~0,18 de la imagen. Con histéresis por ranura, como el mayor:
// cerrar exige juntar bien, abrir exige separar, y en el medio se mantiene.
const PINZA_CIERRA = 0.38; // por debajo → pinza
const PINZA_ABRE   = 0.50; // por encima → suelta
const _pinzaCerrada = [false, false];

function medirPinza(mano, ranura) {
  const d = (a, b) => Math.hypot(mano[a].x - mano[b].x, mano[a].y - mano[b].y);
  const palma = d(0, 9);
  const razon = palma > 0.001 ? d(4, 8) / palma : 9;
  if (razon < PINZA_CIERRA)     _pinzaCerrada[ranura] = true;
  else if (razon > PINZA_ABRE)  _pinzaCerrada[ranura] = false;
  return { cerrada: _pinzaCerrada[ranura], razon };
}

/**
 * Calcula parámetros gestuales a partir de las dos manos.
 * @returns {{ ancho, centroY, area, puntos, forma, mayores, menique }}
 */
export function calcularGestos(manos) {
  if (manos.length < 2) {
    return { ancho: null, centroY: null, area: null, puntos: null, forma: null, mayores: null, menique: null };
  }

  const ordenadas = [...manos].sort((a, b) => {
    const centroA = (a[4].x + a[8].x) / 2;
    const centroB = (b[4].x + b[8].x) / 2;
    return centroB - centroA;
  });

  const [manoIzq, manoDer] = ordenadas;

  // Los dos mayores, en el mismo orden que el cuadrilátero (izquierda, derecha)
  const mayores = [medirMayor(manoIzq, 0), medirMayor(manoDer, 1)];
  // El meñique de la mano derecha (la de la derecha en la pantalla espejada)
  const menique = medirMenique(manoDer);

  // Vértices del cuadrilátero: pulgIzq → indIzq → indDer → pulgDer
  const puntos = [
    manoIzq[4],
    manoIzq[8],
    manoDer[8],
    manoDer[4],
  ];

  const centroIzqX = (manoIzq[4].x + manoIzq[8].x) / 2;
  const centroDerX = (manoDer[4].x + manoDer[8].x) / 2;
  const ancho = Math.abs(centroIzqX - centroDerX);

  const centroY = puntos.reduce((s, p) => s + p.y, 0) / 4;

  // Área: bounding box de pulgares e índices de ambas manos, sin importar orientación
  const ptsArea = [manoIzq[4], manoIzq[8], manoDer[4], manoDer[8]];
  const xsA = ptsArea.map(p => p.x);
  const ysA = ptsArea.map(p => p.y);
  const area = (Math.max(...xsA) - Math.min(...xsA)) * (Math.max(...ysA) - Math.min(...ysA));

  // Pinza: pulgar e índice muy juntos en una mano → La / Si.
  // Medida en proporción a la palma de esa mano (ver medirPinza): antes era una
  // distancia fija (0,07 de la imagen), que cerca de la cámara no se alcanzaba
  // nunca y lejos se cumplía sola.
  const pinzaIzq = medirPinza(manoIzq, 0);
  const pinzaDer = medirPinza(manoDer, 1);
  const derPinza = pinzaDer.cerrada;
  const izqPinza = pinzaIzq.cerrada;

  // Do₂: pulgares significativamente más altos que índices en ambas manos
  const derPulgarArriba = manoDer[4].y < manoDer[8].y - 0.10;
  const izqPulgarArriba = manoIzq[4].y < manoIzq[8].y - 0.10;

  // Dos triángulos: cuadrilátero auto-intersectante (manos cruzadas)
  const esCruzado = !derPinza && !izqPinza && esSelfIntersecting(puntos);

  const dosPinzas = derPinza && izqPinza;

  // Subtipo del modo acid (solo cuando hay dos triángulos)
  let subtipoAcid = null;
  if (esCruzado) {
    const yIzq = manoIzq[0].y; // muñeca izquierda
    const yDer = manoDer[0].y; // muñeca derecha
    const yMin = Math.min(yIzq, yDer);
    const yMax = Math.max(yIzq, yDer);
    if (yMin < 0.33 && yMax > 0.67) {
      subtipoAcid = 'split';
    } else if (manoIzq[8].y > manoDer[8].y + 0.08) {
      subtipoAcid = 'izq_abajo';
    } else {
      subtipoAcid = 'der_abajo';
    }
  }

  let forma;
  if (esCruzado) {
    forma = FORMAS.DOS_TRIANGULOS;
  } else if (derPulgarArriba && izqPulgarArriba && !derPinza && !izqPinza) {
    forma = FORMAS.DO_ALTO;
  } else if (dosPinzas) {
    forma = null; // gesto de bloqueo — se maneja en main.js
  } else if (derPinza && !izqPinza) {
    forma = FORMAS.LA;
  } else if (izqPinza && !derPinza) {
    forma = FORMAS.SI;
  } else {
    forma = clasificarForma(puntos);
  }

  const diag = { ...angulosForma(puntos), pinzaIzq: pinzaIzq.razon, pinzaDer: pinzaDer.razon };
  return { ancho, centroY, area, puntos, forma, dosPinzas, subtipoAcid, mayores, menique, diag };
}

// ─── Clasificación geométrica ────────────────────────────────────────────────

// Nombres de formas exportados para que render y audio los usen como constantes
export const FORMAS = {
  RECTANGULO:     'rectangulo',     // Do
  TRAPECIO_PISO:  'trapecio_piso',  // Re
  TRAPECIO_TECHO: 'trapecio_techo', // Mi
  TRAPECIO_IZQ:   'trapecio_izq',   // Fa
  TRAPECIO_DER:   'trapecio_der',   // Sol
  LA:             'la',             // La — pinza mano derecha
  SI:             'si',             // Si — pinza mano izquierda
  DO_ALTO:        'do_alto',        // Do₂ — pulgares arriba, índices abajo (ambas manos)
  DOS_TRIANGULOS: 'dos_triangulos', // Modo techno — cuadrilátero auto-intersectante
};

function vec(a, b)       { return { x: b.x - a.x, y: b.y - a.y }; }
function cross2(v, w)    { return v.x * w.y - v.y * w.x; }
function len2(v)         { return Math.sqrt(v.x * v.x + v.y * v.y); }

// ¿Dos segmentos p1-p2 y p3-p4 se cruzan (excluyendo extremos)?
function segmentosCruzan(p1, p2, p3, p4) {
  const v = vec(p1, p2);
  const w = vec(p3, p4);
  const d = cross2(v, w);
  if (Math.abs(d) < 1e-9) return false; // paralelos
  const t = cross2(vec(p1, p3), w) / d;
  const u = cross2(vec(p1, p3), v) / d;
  return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98;
}

// ¿El cuadrilátero se auto-intersecta? (lados no adyacentes se cruzan)
function esSelfIntersecting(pts) {
  return (
    segmentosCruzan(pts[0], pts[1], pts[2], pts[3]) ||
    segmentosCruzan(pts[1], pts[2], pts[3], pts[0])
  );
}

// ¿El cuadrilátero es cóncavo? (productos cruzados con signos opuestos)
function esConcavo(pts) {
  const n = pts.length;
  let signo = 0;
  for (let i = 0; i < n; i++) {
    const v1 = vec(pts[i], pts[(i + 1) % n]);
    const v2 = vec(pts[(i + 1) % n], pts[(i + 2) % n]);
    const c  = cross2(v1, v2);
    if (Math.abs(c) < 1e-7) continue;
    const s = c > 0 ? 1 : -1;
    if (signo === 0) signo = s;
    else if (s !== signo) return true;
  }
  return false;
}

// ¿Dos vectores son aproximadamente paralelos?
function sonParalelos(v1, v2, tol = 0.22) {
  const l1 = len2(v1), l2 = len2(v2);
  if (l1 < 1e-6 || l2 < 1e-6) return false;
  return Math.abs(cross2(v1, v2)) / (l1 * l2) < tol;
}

// ¿Los cuatro lados tienen longitud aproximadamente igual?
function sonLadosIguales(pts, tol = 0.28) {
  const lados = [
    len2(vec(pts[0], pts[1])),
    len2(vec(pts[1], pts[2])),
    len2(vec(pts[2], pts[3])),
    len2(vec(pts[3], pts[0])),
  ];
  const avg = lados.reduce((a, b) => a + b, 0) / 4;
  return lados.every(l => Math.abs(l - avg) / avg < tol);
}

// Para la lectura de diagnóstico: cuánto se apartan de ser paralelos los dos
// pares de lados, en grados. La tolerancia de sonParalelos (0,22) son ~12,7°.
export const GRADOS_TOLERANCIA = Math.asin(0.22) * 180 / Math.PI;
function angulosForma(pts) {
  if (!pts || pts.length !== 4) return { bases: null, lados: null };
  const ang = (v1, v2) => {
    const l1 = len2(v1), l2 = len2(v2);
    if (l1 < 1e-6 || l2 < 1e-6) return null;
    return Math.asin(Math.min(1, Math.abs(cross2(v1, v2)) / (l1 * l2))) * 180 / Math.PI;
  };
  const [p0, p1, p2, p3] = pts;
  return { bases: ang(vec(p1, p2), vec(p3, p0)), lados: ang(vec(p0, p1), vec(p2, p3)) };
}

/**
 * Clasifica el cuadrilátero en una de 6 formas.
 * Orden de puntos: [pulgIzq, indIzq, indDer, pulgDer]
 *
 * @param {Array<{x,y}>} puntos
 * @returns {string} clave de FORMAS
 */
export function clasificarForma(puntos) {
  if (!puntos || puntos.length !== 4) return null;

  // 1. Auto-intersección o concavidad → sin forma
  if (esSelfIntersecting(puntos)) return null;
  if (esConcavo(puntos)) return null;

  // 2. Paralelismo de pares opuestos
  const [p0, p1, p2, p3] = puntos;
  const v01 = vec(p0, p1); // lado izquierdo
  const v12 = vec(p1, p2); // conexión entre índices
  const v23 = vec(p2, p3); // lado derecho
  const v30 = vec(p3, p0); // conexión entre pulgares

  const parLados  = sonParalelos(v01, v23); // lados izq/der paralelos
  const parBases  = sonParalelos(v12, v30); // bases sup/inf paralelas

  if (parLados && parBases) return FORMAS.RECTANGULO;

  if (parBases) {
    const techoLen = len2(vec(p1, p2));
    const pisoLen  = len2(vec(p0, p3));
    return techoLen >= pisoLen ? FORMAS.TRAPECIO_TECHO : FORMAS.TRAPECIO_PISO;
  }

  if (parLados) {
    const izqLen = len2(vec(p0, p1));
    const derLen = len2(vec(p3, p2));
    return izqLen >= derLen ? FORMAS.TRAPECIO_IZQ : FORMAS.TRAPECIO_DER;
  }

  return null;
}
