// Cancionero de Repique Code — ver el comentario de cancionero.html.
//
// Lee una canción en formato cancionero (acordes en su línea, encima de la
// letra) y le pone al lado de cada acorde el dibujo de las manos que lo tocan en
// Repique Code. La figura sale del mapa INVERSO de acordes.js: para cada
// tonalidad se recorren las ocho figuras × 0/1/2 dedos mayores × meñique y se
// anota qué acorde da cada combinación, quedándose con la que menos dedos pide.

import { TONALIDADES, GRADO_POR_FORMA, GRADO_POR_FORMA_CANTAR, nombreAcorde } from './acordes.js';
import { MANOS } from './manos-cancionero.js';

const CANTAR = /[?&]modo=cantar/.test(location.search);
const FIGURAS = CANTAR ? GRADO_POR_FORMA_CANTAR : GRADO_POR_FORMA;
const GUIA = /[?&]guia/.test(location.search);

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── Leer acordes ──────────────────────────────────────────────────────────────
const LETRA_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LATINO_A = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' };
const alter = (a) => (a === '#' || a === '♯') ? 1 : (a === 'b' || a === '♭') ? -1 : 0;
// Cómo los escribe la gente → cómo los nombra acordes.js
const EXACTOS = {
  '': '', 'M': '', 'maj': '',
  'm': 'm', 'min': 'm', 'mi': 'm', '-': 'm',
  'dim': 'dim', '°': 'dim', 'º': 'dim', 'o': 'dim',
  '7': '7',
  'maj7': 'maj7', 'M7': 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', '7M': 'maj7', 'ma7': 'maj7', 'j7': 'maj7', '7+': 'maj7',
  'm7': 'm7', 'min7': 'm7', 'mi7': 'm7', '-7': 'm7',
  'm7b5': 'm7♭5', 'm7♭5': 'm7♭5', 'ø': 'm7♭5', 'ø7': 'm7♭5', '-7b5': 'm7♭5', 'm7(b5)': 'm7♭5',
  'sus4': 'sus4', 'sus': 'sus4', '4': 'sus4', 'sus2': 'sus2', '2': 'sus2',
  '9': '9', 'm9': 'm9', 'm11': 'm11', 'm11b5': 'm11♭5',
};
// Los que Repique Code no tiene: suena la tríada de la misma raíz (≈)
const APROX = new Set(['6', '69', '6/9', 'add9', 'add2', 'add4', 'maj9', 'M9', '11', '13', '7sus4', '7sus2', '9sus4',
  'aug', '+', '5', 'dim7', '°7', 'º7', 'm6', 'madd9', 'm(add9)', '7b9', '7#9', '7b5', '7#5', 'm(maj7)', 'mM7',
  'm13', 'maj13', '7(9)', '7(b9)', '7(13)', '7(#9)', 'sus9', '(9)', '(add9)', 'm(9)', '7M(9)']);
function triadaDe(suf) {
  if (/^(dim|°|º)/.test(suf)) return 'dim';
  if (/^(m|min|mi|-)(?!aj)/.test(suf)) return 'm';
  return '';
}
// Primero los nombres latinos (28 nov 2026): antes «Do» se leía como D con
// sufijo «o» (= disminuido) y «DOm» de LaCuerda no se leía. En mayúsculas o no:
// Do, DO, Sol, SOL, Lam, LAm, Sib. Si como latino no da un acorde (Fadd9 no es
// «Fa» + «dd9»), se prueba en cifrado americano.
function leerAcorde(tok) {
  const lat = tok.match(/^(Do|Re|Mi|Fa|Sol|La|Si)([#b♯♭]?)(.*)$/i);
  if (lat) {
    const letra = LATINO_A[lat[1][0].toUpperCase() + lat[1].slice(1).toLowerCase()];
    const r = acordeDe(letra, lat[2], lat[3]);
    if (r) return r;
  }
  const m = tok.match(/^([A-G])([#b♯♭]?)(.*)$/);
  return m ? acordeDe(m[1], m[2], m[3]) : null;
}
function acordeDe(letra, acc, suf) {
  suf = suf.replace(/\/.*$/, '');           // el bajo no cambia la figura
  const pc = ((LETRA_PC[letra] + alter(acc)) % 12 + 12) % 12;
  if (suf in EXACTOS) return { pc, tipo: EXACTOS[suf], exacto: true };
  if (APROX.has(suf)) return { pc, tipo: triadaDe(suf), exacto: false };
  return sufijoRaro(suf, pc);
}
// Nov 2026: Cifra Club escribe las notas agregadas entre paréntesis — F#m7(11),
// Bm7(5-), A7(9), C7M(9) — y antes no se leían: la línea entera pasaba por letra
// y se quedaba sin manos, también en los acordes que sí se entendían. Ahora se
// lee lo de afuera del paréntesis (≈, porque la nota agregada no suena) y la
// quinta bajada pasa a su acorde exacto. Lo demás que parezca acorde (sólo
// números, alteraciones y m/maj/dim/sus/add/aug) sale como su tríada, con ≈.
// Una palabra («Dame», «Ambos») no pasa el filtro y sigue siendo letra.
const SUFIJO_ACORDE = /^(?:maj|min|dim|sus|add|aug|mi|m|M|[0-9()#b♭♯+\-°ºøΔ,.])*$/;
function sufijoRaro(suf, pc) {
  if (!SUFIJO_ACORDE.test(suf)) return null;
  const dentro = (suf.match(/\(([^)]*)\)?/g) || []).join(' ');
  const base = suf.replace(/\([^)]*\)?/g, '');
  if (/5-|-5|b5|♭5/.test(dentro)) {
    if (/^(m7|min7|mi7|-7)$/.test(base)) return { pc, tipo: 'm7♭5', exacto: true };
    if (/^(m|min|mi|-)$/.test(base)) return { pc, tipo: 'dim', exacto: true };
  }
  if (base !== suf && base in EXACTOS) return { pc, tipo: EXACTOS[base], exacto: false };
  return { pc, tipo: triadaDe(base), exacto: false };
}
// Lo que puede acompañar a los acordes en su línea sin que deje de serlo
const NO_ACORDE = /^(\||\|\||\/|-|–|%|\.|,|\(|\)|\(?x\d+\)?|\(?\d+x\)?|\(?\d+|x\)?|:\|\|?|\|\|?:|\[[^\]]*\]:?|\w+:)$/i;
function tokensDeAcordes(linea) {
  if (!linea.trim()) return null;
  const toks = []; const re = /\S+/g; let m, alguno = false;
  while ((m = re.exec(linea))) {
    const pre = m[0].startsWith('(') ? 1 : 0;
    let raw = m[0].replace(/^\(/, '').replace(/[,;.]+$/, '');
    // El «)» final se saca sólo si sobra: el de «F#m7(11)» es del acorde
    while (raw.endsWith(')') && (raw.match(/\(/g) || []).length < (raw.match(/\)/g) || []).length) raw = raw.slice(0, -1);
    const ac = leerAcorde(raw);
    if (ac) { toks.push({ texto: raw, col: m.index + pre, ac }); alguno = true; }
    else if (NO_ACORDE.test(m[0])) toks.push({ texto: m[0], col: m.index, ac: null });
    else return null;
  }
  return alguno ? toks : null;
}

// El acorde de la canción escrito como lo escribe Repique Code (♯/♭, sufijo
// normalizado), para saber si los dos nombres coinciden. «Lam» y «Am» son el
// mismo nombre en dos idiomas: eso no cuenta como diferencia.
function cifradoDe(texto, ac) {
  // Sostenido o bemol según como venga escrito; la nota sale de ac.pc, que ya
  // resolvió «Do», «Sol♯», «Bb»…
  const nombres = /^[^\s(]{1,3}?[#♯]/.test(texto) ? CIFRA_S : /^(?:[A-G]|Do|Re|Mi|Fa|Sol|La|Si)[b♭]/.test(texto) ? CIFRA_B : CIFRA_S;
  return nombres[ac.pc] + ac.tipo;
}
const CIFRA_S = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const CIFRA_B = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// ── El mapa inverso: qué figura da cada acorde, en cada tonalidad ────────────
function pcSuf(c) {
  const alt = c[1] === '♯' || c[1] === '♭';
  return { pc: ((LETRA_PC[c[0]] + (c[1] === '♯' ? 1 : c[1] === '♭' ? -1 : 0)) + 12) % 12, suf: c.slice(alt ? 2 : 1) };
}
const MAPAS = {};
for (const t of TONALIDADES) {
  const mapa = {};
  for (const [figura, grado] of Object.entries(FIGURAS)) for (const comp of [0, 1, 2]) for (const inv of [false, true]) {
    const n = nombreAcorde(t.id, grado, comp, inv);
    if (!n) continue;
    const { pc, suf } = pcSuf(n.cifrado);
    const costo = comp + (inv ? 1 : 0);
    const k = pc + '|' + suf;
    if (!mapa[k] || mapa[k].costo > costo) mapa[k] = { figura, comp, inv, costo, cifrado: n.cifrado };
  }
  MAPAS[t.id] = mapa;
}
function resolver(ac, tono) {
  const mapa = MAPAS[tono];
  const ex = mapa[ac.pc + '|' + ac.tipo];
  if (ex) return { ...ex, aprox: !ac.exacto };
  // Sin el acorde exacto: el de la misma raíz más parecido (un C7 en un modo que no lo tiene → C)
  const parecidos = { '7': ['', 'm'], 'm7': ['m', ''], 'maj7': ['', 'm'], '9': ['7', ''], 'm9': ['m7', 'm'] }[ac.tipo] || [];
  for (const tri of [...parecidos, triadaDe(ac.tipo), '', 'm', 'dim']) {
    const r = mapa[ac.pc + '|' + tri];
    if (r) return { ...r, aprox: true };
  }
  return { fuera: true };
}
/** La tonalidad donde más acordes salen exactos (el meñique resta: saca de la escala) */
function deducirTono(acordes) {
  let mejor = null;
  for (const t of TONALIDADES) {
    let p = 0;
    for (const a of acordes) {
      const r = resolver(a, t.id);
      if (!r.fuera) p += (r.aprox ? 1 : 3) - (r.inv ? 1.6 : 0);
    }
    for (const a of [acordes[0], acordes.at(-1)]) {
      const r = a && resolver(a, t.id);
      // Las canciones suelen empezar y terminar en la tónica o en su relativa menor (vi)
      if (r && !r.fuera && ['I', 'VI', 'I8'].includes(FIGURAS[r.figura])) p += 2;
    }
    if (!mejor || p > mejor.p) mejor = { id: t.id, p };
  }
  return mejor ? mejor.id : 'C';
}

// ── Pintar ────────────────────────────────────────────────────────────────────
let cancion = '';
let tonoAvisado = null;

function anchoCaracter() {
  const s = document.createElement('span');
  s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
  s.textContent = 'x'.repeat(100);
  $('cancion').appendChild(s);
  const w = s.getBoundingClientRect().width / 100; s.remove();
  return w || 9;
}

// «← guía» esconde la canción y vuelve a la lámina sin perderla; «canción →» la
// trae de vuelta. Escribir en la caja también la vuelve a mostrar.
let oculta = false;

function pintar() {
  pintarCancion();
  const hay = !!$('cancion').querySelector('.fila-ac');
  $('cancion').style.display = (hay && oculta) ? 'none' : '';
  $('b-guia').classList.toggle('visible', hay && !oculta);
  $('b-cancion').classList.toggle('visible', hay && oculta);
  avisarAlto();
}
$('b-guia').addEventListener('click', () => { oculta = true; pintar(); });
$('b-cancion').addEventListener('click', () => { oculta = false; pintar(); });

// Dentro de la guía: le cuenta al instrumento cuánto mide y si ya hay canción,
// para que la guía pase a ser la canción (y vuelva a ser la guía al borrarla)
function avisarAlto() {
  if (!GUIA || window.parent === window) return;
  const conCancion = !!$('cancion').querySelector('.fila-ac') && !oculta;
  // Se mide el contenido (main), no el documento: el documento nunca es más bajo
  // que el iframe, y así la caja no se achicaría al borrar la canción
  const alto = Math.ceil(document.querySelector('main').getBoundingClientRect().height);
  window.parent.postMessage({ tipo: 'cancionero-alto', alto, conCancion, libro: conCancion && libro }, '*');
}

function pintarCancion() {
  // Los cancioneros meten caracteres invisibles (Cifra Club pone un espacio de
  // ancho cero al principio de cada línea) y espacios duros: fuera, o «​D» no es «D»
  const texto = cancion.replace(/[​-‍⁠﻿]/g, '').replace(/[   ]/g, ' ')
    .replace(/\*\*|`/g, '').replace(/\r/g, '').replace(/\t/g, '    ');
  if (!texto.trim()) { $('cancion').innerHTML = ''; return; }
  const filas = texto.split('\n').map(l => ({ l, toks: tokensDeAcordes(l) }));
  const todos = filas.flatMap(f => f.toks ? f.toks.filter(t => t.ac).map(t => t.ac) : []);
  if (!todos.length) { $('estado').textContent = 'No encontré acordes en ese texto.'; $('cancion').innerHTML = ''; return; }
  const tono = deducirTono(todos);
  const t = TONALIDADES.find(x => x.id === tono);
  $('estado').textContent = '';
  if (window.parent !== window && tono !== tonoAvisado) {
    tonoAvisado = tono;
    window.parent.postMessage({ tipo: 'cancionero-tono', tono }, '*');
  }

  const ch = anchoCaracter();
  const MANO = GUIA ? 54 : 80;
  document.documentElement.style.setProperty('--mano', MANO + 'px');
  const cabeza = `<div class="tono">${CANTAR ? 'Modo cantar · ' : ''}Tonalidad en Repique Code: <b>${t.nombre} (${t.cifrado})</b></div>`;

  // 29 nov 2026 (pedido de Damián: «me cuesta tener que bajar»): las manos ya no
  // van encima de cada acorde, que hacía cada renglón de acordes tres veces más
  // alto que uno de letra. Van UNA vez por acorde en una LEYENDA arriba, en el
  // orden en que aparecen; abajo queda la canción como un cancionero de papel.
  // Si el nombre de la canción no coincide con el de Repique Code (A# / B♭,
  // F#m7(11) que suena F♯m7), en la leyenda va el de la canción en AZUL y el que
  // suena en NARANJA; en la letra, el de la canción en azul.
  const vistos = new Map();
  for (const f of filas) for (const tok of (f.toks || [])) {
    if (!tok.ac || vistos.has(tok.texto)) continue;
    const r = resolver(tok.ac, tono);
    if (r.fuera) continue;
    vistos.set(tok.texto, { r, distinto: r.aprox || cifradoDe(tok.texto, tok.ac) !== r.cifrado });
  }
  const leyenda = `<div class="leyenda">${[...vistos].map(([texto, { r, distinto }]) =>
    `<div class="ley">${MANOS[`${r.figura}|${r.comp}|${r.inv ? 1 : 0}`]}`
    + (distinto ? `<span class="ley-c">${esc(texto)}</span>` : '')
    + `<span class="ley-rc">${esc(r.cifrado)}</span></div>`).join('')}</div>`;

  // Cada renglón de acordes va pegado a su letra (.par), para que al partir en
  // dos columnas no queden separados
  const bloques = [];
  for (let i = 0; i < filas.length; i++) {
    const f = filas[i];
    if (!f.toks) { bloques.push(`<div class="linea">${esc(f.l) || ' '}</div>`); continue; }
    const piezas = f.toks.map(tok => {
      const x = (tok.col * ch).toFixed(1);
      if (!tok.ac) return `<span class="txt" style="left:${x}px">${esc(tok.texto)}</span>`;
      const v = vistos.get(tok.texto);
      if (!v) return `<span class="ac fuera" style="left:${x}px" title="No está en ${t.nombre}"><span class="nom">${esc(tok.texto)}</span></span>`;
      return `<span class="ac${v.distinto ? ' distinto' : ''}" style="left:${x}px"${v.distinto ? ` title="Suena ${esc(v.r.cifrado)}"` : ''}><span class="nom">${esc(tok.texto)}</span></span>`;
    }).join('');
    let html = `<div class="fila-ac">${piezas}</div>`;
    const sig = filas[i + 1];
    if (sig && !sig.toks && sig.l.trim()) { html += `<div class="linea">${esc(sig.l)}</div>`; i++; }
    bloques.push(`<div class="par">${html}</div>`);
  }
  $('cancion').innerHTML = cabeza + leyenda + `<div class="cuerpo">${bloques.join('')}</div>`;
  decidirLibro();
}

// Dos columnas «como un libro» sólo si en una columna no entra en la pantalla
// del instrumento. Se decide una vez por canción (si no, ensanchar y volver a
// medir podría ir y venir).
let libro = false, libroPara = null;
function decidirLibro() {
  if (!GUIA || window.parent === window) return;
  if (libroPara === cancion) return;
  libroPara = cancion;
  libro = false;
  document.documentElement.classList.remove('libro');
  let tope = 0;
  try { tope = window.parent.innerHeight - 64; } catch { return; }
  const alto = document.querySelector('main').getBoundingClientRect().height;
  if (alto > tope) { libro = true; document.documentElement.classList.add('libro'); }
}

// ── Una sola caja: enlace, captura o texto ───────────────────────────────────
async function leer(cuerpo, aviso) {
  $('estado').textContent = aviso;
  try {
    const r = await fetch('/lab/cancionero/leer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.texto) { $('estado').textContent = d.error || 'Aquí sólo se puede pegar el texto de la canción.'; return; }
    cancion = (d.titulo ? d.titulo + '\n\n' : '') + d.texto;
    oculta = false;
    pintar();
  } catch { $('estado').textContent = 'No hay conexión con el lector. Pega el texto de la canción.'; }
}
function imagenADataURL(archivo) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 2000 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(archivo);
  });
}
async function leerCaptura(archivo) {
  if (!archivo || !archivo.type.startsWith('image/')) return;
  $('caja').value = '(captura)';
  leer({ imagen: await imagenADataURL(archivo) }, 'Leyendo la captura…');
}
function desdeCaja() {
  const v = $('caja').value.trim();
  if (!v || v === '(captura)') return;
  if (/^https?:\/\/\S+$/.test(v)) { leer({ url: v }, 'Leyendo la página…'); return; }
  cancion = $('caja').value;
  oculta = false;
  pintar();
}

let espera;
$('caja').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(desdeCaja, 350); });
document.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'));
  if (item) { e.preventDefault(); leerCaptura(item.getAsFile()); }
});
document.addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('soltando'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('soltando'); });
document.addEventListener('drop', (e) => {
  e.preventDefault(); document.body.classList.remove('soltando');
  const f = [...(e.dataTransfer?.files || [])].find(f => f.type.startsWith('image/'));
  if (f) leerCaptura(f);
});
window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(pintar, 150); });
// Si la caja se vacía, vuelve la guía
$('caja').addEventListener('input', () => { if (!$('caja').value.trim()) { cancion = ''; $('estado').textContent = ''; pintar(); } });
if (GUIA) new ResizeObserver(avisarAlto).observe(document.querySelector('main'));
document.fonts.ready.then(pintar);

// Para pruebas desde la consola
window.__cancionero = { leerAcorde, tokensDeAcordes, resolver, deducirTono, set: (t) => { cancion = t; pintar(); } };
