# Repique Code

**Las manos en el aire generan dibujos, sonidos y acordes.**

**Versión 2.0** (noviembre 2026): modo cantar, cancionero con las manos y todos los acordes. Lo nuevo, en el [CHANGELOG](CHANGELOG.md).

La cámara ve tus manos. Un modelo de visión las convierte en 21 puntos por mano.
Según cómo las mueves, aparecen dibujos, sonidos, acordes y efectos visuales.
Todo pasa en tu navegador: **el vídeo nunca sale de tu dispositivo.**

Repique Code está interpelado por el candombe. Pero el candombe es la gente, la
energía del encuentro, del tambor.

🎛 **[Pruébalo aquí →](https://estudioprompt.com/lab/repique-code)**

[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-8b1a2c)](LICENSE)
[![Sin backend](https://img.shields.io/badge/backend-ninguno-333)](ARQUITECTURA.md)
[![Hecho en Uruguay](https://img.shields.io/badge/hecho%20en-Uruguay-4a90d9)](https://es.wikipedia.org/wiki/Candombe)

---

## Esto es una obra abierta, no una obra terminada

Repique Code no está «listo». Está **creciendo**.

Empezó como un experimento de detectar manos con la cámara y hoy es un
instrumento con tres modos, acordes en las doce tonalidades, un modo para quien
canta, ocho ritmos editables, cuatro familias de timbres, un looper cuantizado y
un modo de dibujo que late con el pulso. Cada capa se agregó encima de la
anterior, durante meses, en diálogo con modelos de IA y con las ideas de la gente
que lo prueba. La complejidad no fue planificada: **se acumuló**. Y va a seguir
acumulándose.

El código es libre justamente por eso. Descárgalo, rómpelo, cámbiale los sonidos,
invéntale gestos, llévalo a otra música. **No hace falta pedir permiso ni devolver
nada.** Si haces algo raro con él, me encantaría verlo: abre un issue y muéstralo.

---

## Qué hace

Tres modos, todos con las manos:

| Modo | Qué pasa |
|---|---|
| ✏️ **Dibujo** | Tu índice dibuja en el aire. 13 colores, estilos línea / neón / arcoíris, **6 pinceles fractales**, espejo ×2 y mandala ×6. El trazo **late con el pulso** de la música. |
| 🕺 **Baile** | Tus movimientos disparan sonidos y efectos: manos que suben, que caen, que barren, que se juntan. 13 gestos × 4 familias de timbres, con un looper que los graba y los repite a tiempo. |
| 🎵 **Música** (la app abre aquí) | Las figuras que forman pulgares e índices de las dos manos son **acordes**: los grados de la tonalidad que elijas. Los dedos corazón tensan o abren el acorde, el meñique derecho lo pasa de mayor a menor y la altura de las manos elige el registro. Con **♪ notas**, una nota suelta con cinco instrumentos. |

### Modo cantar y cancionero (2.0)

Para quien canta y toca la guitarra: con **🎤 cantar**, las figuras pasan a ser
los acordes más usados (el más tocado, el rectángulo). Pegas una canción con sus
acordes —texto, enlace o captura— y el **cancionero** la muestra con el dibujo de
las manos sobre cada acorde y pone la tonalidad sola. Si la canción escribe un
acorde con otro nombre (A# en vez de B♭), el de la canción va en azul y el que
suena, en naranja. **Acordes →** muestra todos los acordes de la tonalidad con
sus manos.

### Los ritmos

El ritmo es opcional: entra con **Arrancar**. Ocho patrones de 5 instrumentos ×
16 pasos, **todos editables en tiempo real** (clic en una celda de la cuadrícula
y suena en la siguiente pasada):

`El cualca` · `House` · `Dos pulsos` · `Escalera` · `Libre ✎` · **`CANDOMByte`** · `Candombe 🎧` · `Techno`

**CANDOMByte** (el que viene elegido) es candombe sintetizado con la clave
real 3+3+4+2+4 y microtiming tomado de los estudios de Jure & Rocamora.
**Candombe 🎧** no es síntesis: es una grabación real de tambores uruguayos.

---

## Ejecútalo en tu ordenador

```bash
git clone https://github.com/damiancolo/repique-code.git
cd repique-code
npm install
npm run dev
```

Abre `http://localhost:5173` y dale permiso a la cámara.

**Necesitas:**
- Node.js 18 o más
- Un navegador con cámara — Chrome, Edge o Safari
- Internet en la primera carga (baja el modelo de MediaPipe, ~35 MB, desde CDN)
- `localhost` o **HTTPS**: los navegadores no dan acceso a la cámara sin eso

En móviles funciona, con síntesis directa (no descarga los samples).

### Publicar tu propia versión

El build es estático (`index.html` + un bundle + assets) y usa rutas relativas,
así que se sirve desde cualquier sitio:

```bash
npm run build   # queda todo en dist/
```

Si haces un fork del repo en GitHub, el workflow incluido en
[`.github/workflows/pages.yml`](.github/workflows/pages.yml) te deja **tu propia
demo en vivo** en GitHub Pages con cada push a `main`. Solo tienes que activar
Pages en *Settings → Pages → Source: GitHub Actions*.

---

## Gestos

### Acordes (figura con pulgares e índices de las dos manos)

| Figura | Modo música (en Do mayor) | Modo cantar (en Sol mayor) |
|---|---|---|
| ✋🤚 Rectángulo — manos simétricas | C (I) | G (I) |
| 🤲 Trapecio piso — base más ancha | Dm (II) | C (IV) |
| 🙌 Trapecio techo — techo más ancho | Em (III) | D (V) |
| ✋🤏 Trapecio izquierdo | F (IV) | Em (vi) |
| 🤏✋ Trapecio derecho | G (V) | Am (ii) |
| ✋👌 Pinza derecha | Am (VI) | A7 (II7) |
| 👌✋ Pinza izquierda | B° (VII) | B7 (III7) |
| 👌👌 Dos pinzas | — | Bm (iii) |
| 👍👍 Pulgares arriba | C, una octava arriba | — |
| 🤞🤞 Manos cruzadas | Espiral (arpegio del último acorde) | Espiral |

### Lo que cambia el acorde

| Gesto | Qué hace |
|---|---|
| Un dedo corazón arriba | Tensión (sus4, o la séptima en la dominante) |
| Los dos dedos corazón arriba | Color (maj7 / m7, la novena en la dominante) |
| Meñique derecho arriba, mientras se sostiene | Mayor ↔ menor |
| Altura de las manos | Registro: grave, medio o agudo |
| Separación entre las manos | Volumen |

### Los botones, sin tocar nada

Mano derecha abierta sobre los controles → una flecha en la punta del índice.
Clic: pinza con la derecha, o la mano izquierda abierta que se cierra en puño.

Tempo y graves, sólo con el ratón. La guía completa está dentro de la app (botón
**?** y **Guía completa →**), con los 13 gestos del modo baile y los del dibujo.

---

## Cómo está hecho

Sin framework. Sin backend. Sin base de datos. Dos dependencias.

| Capa | Tecnología |
|---|---|
| Lenguaje | JavaScript puro (ES Modules), HTML, CSS |
| Visión | [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) — Hand Landmarker |
| Audio | [Tone.js](https://tonejs.github.io/) sobre Web Audio API |
| Gráficos | Canvas 2D nativo |
| Build | [Vite](https://vitejs.dev/) |

```
index.html        UI, estilos y guía de gestos
cancionero.html   El cancionero (también dentro de la guía, en modo cantar)
acordes.html      Todos los acordes de la tonalidad, con sus manos
src/
  main.js         Bucle principal (~60 fps), los 3 modos, controles, puntero de mano
  hands.js        MediaPipe + clasificación geométrica de formas, dedos y meñique
  audio.js        Motor Tone.js: acordes, secuenciador, familias, looper
  acordes.js      Armonía pura: tonalidades, grados, voicings (con tests: npm test)
  cancionero.js   Lee la canción, deduce la tonalidad y pone las manos
  render.js       Canvas: vídeo espejado + overlays
  state.js        Estado global compartido
public/samples/ Samples de percusión (ver CREDITS.md)
```

📐 **[ARQUITECTURA.md](ARQUITECTURA.md)** explica en detalle cómo funciona cada
pieza y por qué está hecha así.

---

## Modificarlo

Esa es la idea. **[CONTRIBUTING.md](CONTRIBUTING.md)** tiene recetas concretas:

- Agregar un **timbre** nuevo al modo baile
- Agregar un **ritmo** al banco de patrones
- Agregar una **familia** completa de sonidos
- Agregar un **gesto** nuevo
- Cambiar los **samples** por los tuyos

No hace falta que abras un PR. Haz un fork y hazlo tuyo. Pero si quieres que tu
cambio viva aquí también, los PRs son bienvenidos.

---

## Hecho con IA, y a la vista

Buena parte de este código se escribió en conversación con modelos de lenguaje,
a lo largo de decenas de sesiones. Eso no se esconde: se documenta.

El archivo [`CLAUDE.md`](CLAUDE.md) es el mapa que le paso a la IA para que
entienda el proyecto — arquitectura, convenciones, dónde toca cada cosa. Está
publicado a propósito: si vas a seguir haciendo crecer esto con ayuda de IA,
ese archivo es tu punto de partida. Y el [CHANGELOG](CHANGELOG.md) es el registro
de cómo la complejidad se fue apilando, versión a versión.

Es un experimento sobre qué pasa cuando una obra deja de tener un estado final y
pasa a tener solo estados sucesivos.

---

## Licencia

**Código: [MIT](LICENSE).** Úsalo, cópialo, modifícalo, véndelo si quieres. Sólo
mantén el aviso de copyright.

**Samples de audio: CC0 y CC-BY**, de terceros. No son obra de este proyecto y
varios exigen atribución → **[CREDITS.md](CREDITS.md)**. Si lo redistribuyes, ese
archivo va contigo. El detalle formal está en [NOTICE](NOTICE).

---

## In English

**Repique Code** — hands in the air make drawings, sounds and chords. A webcam
tracks your hands with MediaPipe; the shapes your thumbs and index fingers make
become chords, your movements trigger sounds and visuals, and your index finger
draws strokes that pulse with the beat. **Version 2.0** adds a singing mode and a
songbook that shows the hands for every chord of a song. It is challenged by
Uruguayan candombe. No backend, no framework — your camera feed never leaves
your device.

It is an **open, unfinished work**: it has grown in layers over months in
collaboration with AI models, and it is meant to keep growing. Fork it, break it,
take it somewhere else. Code is MIT; audio samples are CC0/CC-BY (see
[CREDITS.md](CREDITS.md)).

```bash
npm install && npm run dev
```

---

Hecho en Uruguay por [Estudioprompt](https://estudioprompt.com) 🇺🇾
