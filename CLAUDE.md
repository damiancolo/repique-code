# Repique Code — Guía para Claude

> **Qué es este archivo.** El contexto que se le pasa a un asistente de IA para que
> entienda el proyecto antes de tocarlo: arquitectura, convenciones y dónde vive
> cada cosa. Buena parte de Repique Code se escribió en conversación con modelos de
> lenguaje, y este archivo es lo que hace que cada sesión no arranque de cero.
>
> Está publicado a propósito. Si vas a seguir haciendo crecer esto con ayuda de IA,
> empezá por acá. Si lo modificás a mano, actualizalo cuando cambies algo
> estructural.
>
> Para humanos: [ARQUITECTURA.md](ARQUITECTURA.md) explica lo mismo pero en prosa,
> y [CONTRIBUTING.md](CONTRIBUTING.md) tiene recetas concretas.

## Qué es

Instrumento musical controlado por gestos de manos. Usa MediaPipe para detectar manos por cámara y Tone.js para síntesis de audio. Publicado en `estudioprompt.com/lab/repique-code` como iframe embebido.

**Versión 2.0** (publicada el 19 nov 2026: modo cantar, cancionero, todos los acordes). Arranca en el ritmo **CANDOMByte** (índice 5, candombe sintetizado) y **abre en modo música con el mapa de manos («?») ya desplegado** (19 nov 2026, antes abría en pintura) **y en modo cantar** (2 dic 2026: `let modoCantar = true`; a los 1,2 s aparece `#cartel-enlace`, «Pega aquí el enlace de la canción con los acordes», a la izquierda del cancionero con la flecha apuntando a la caja de texto (`#caja` del iframe, se mide al mostrarlo; si no, `top: 52px`), y se va a los `CARTEL_ENLACE_MS` = 7 s). Tiene tres modos excluyentes en `#fila-modos`: **música 🎵** (drone + secuenciador por gestos de forma; es el modo base, se está en él cuando no hay ninguno de los otros dos), **pintura ✏** y **baile 🕺** (los movimientos disparan efectos visuales y sonidos; arranca en el efecto `orbe`). El botón `Arrancar` es un interruptor del **ritmo**: las notas de música suenan solas (ver «Voz de notas sin Arrancar»).

## Arquitectura

```
index.html          — UI (botones, menú ritmos, guía de gestos, estilos)
src/
  main.js           — loop principal (requestAnimationFrame), debounce de formas, controles UI
  hands.js          — MediaPipe: detectarManos(), calcularGestos(), clasificarForma()
  audio.js          — Tone.js: secuenciador 16 pasos, drone, filtro, BPM, notas, patrones
  render.js         — canvas: video espejado en gris + overlay de cuadrilátero/triángulos
  state.js          — { bpm, volumen, audioIniciado }
```

## Puntero de mano (main.js)

La app se maneja **sin tocar el ordenador**: **mano derecha abierta** sobre la zona de controles → flecha en la punta del índice (`#puntero`, DOM fijo con `pointer-events:none`); **pinza** → clic.

- Sin lista de botones: `document.elementFromPoint()` + `.closest('button, a[href]')` + `.click()`. Emite además `mouseover`/`mouseenter` para los menús que se abren al pasar por encima.
- Encender exige `manoAbierta` (4 dedos extendidos + pulgar a >0.12 del índice); sostener basta con `manoSostienePuntero` (medio/anular/meñique arriba), que son los que quedan extendidos al pinzar. **La pinza sola no sirve de llave**: ya toca La/Si en modo música.
- La mano del puntero **se excluye del resto del procesamiento** (`manos.filter(m => m !== manoPuntero)` en el loop). Si no, el mismo gesto que hace clic tocaría una nota.
- **Segunda vía de clic (18 nov 2026, en prueba)**: con la flecha encendida, la **mano izquierda abierta que se cierra en puño** hace clic (`_clicConPuno`). Se arma con 3 frames de `manoAbierta` y dispara con 2 de `manoPuno`; después hay que volver a abrir. `manoPuno` mide puntas contra la muñeca (no por altura) para valer con la mano girada. Mientras el puntero está encendido, la izquierda **también se excluye** del resto (`_manoClicador`): abierta tiene el índice estirado y dibujaría. La pinza sigue funcionando igual.
- Sólo actúa dentro de `ZONAS_PUNTERO` (+45 px de margen). Las cajas con `width===0` se saltean, así los paneles ocultos no cuentan.
- ⚠️ `MANO_DERECHA = 'Right'`. La doc de MediaPipe dice que la etiqueta supone imagen espejada, lo que hace esperar lo contrario. **Verificado con cámara: es 'Right'.** No cambiarlo por lo que digan los docs.

## Mapa de manos (botón «?»)

El `#btn-guia` («?») ya no abre la tabla rápida `#guia`: despliega
`#mapa-overlay`, que carga en un iframe `public/mapa-de-manos.html` (sólo la
primera vez que se abre). Es una lámina estática con las manos dibujadas en SVG:
cada forma con su acorde, el lado que manda, los tres tercios de altura y los
dedos mayores. La barra `#mapa-barra` (en `ZONAS_PUNTERO`, para cerrarla con la
pinza) tiene «Guía completa →», que abre `#guia-detalle`.

Desde el 18 nov se abre como **columna chica y translúcida abajo a la derecha** (`#mapa-overlay`, ~12vw, opacity 0.8, sin velo y con `pointer-events:none` en el iframe: se sigue tocando) con `mapa-de-manos.html?compacto`: todo en una columna de 3 tarjetas por fila, sin párrafos, escalado con `transform` para entrar entero. **Por modo**: el iframe lleva `#pintar`, `#musica` o `#baile` (`avisarModoMapa()`, llamada desde `pintarModos()`; busca el iframe por id porque corre antes de que existan las `const` de abajo) y la lámina muestra sólo las secciones con ese modo en `data-modos`. La de **botones** (`data-sec="botones"`, arriba de todo) va en los tres. La lámina avisa su tamaño con `postMessage({tipo:"mapa-medida"})` y el panel toma esa forma (`aspect-ratio`), así que ya no hay que medirla a mano. Las manos de botones salen de un generador en Python (capsulas en el estilo de la lámina); derecha = pulgar a la izquierda, como se ve en la pantalla espejada. `#ayuda-manos` junto al «?» repite el clic en miniatura (SVG inline, con «CLIC» encima del puño). La flecha de los dibujos es blanca con borde oscuro, como el `#puntero` real. La sección 4 (18 nov) dibuja el meñique derecho arriba (mayor ↔ menor).

⚠️ La lámina repite el mapa de `hands.js`/`acordes.js` en dibujos. Si cambia qué
forma da qué grado, o los nombres de los acordes, hay que regenerarla.

## Gestos implementados

El cuadrilátero se forma con pulgares e índices de ambas manos.
Clasificación en `hands.js:clasificarForma()`:

| Forma | Nota | Cómo |
|-------|------|------|
| rectangulo | Do | lados y bases paralelos |
| trapecio_piso | Re | base más ancha que techo |
| trapecio_techo | Mi | techo más ancho que base |
| trapecio_izq | Fa | lado izq. más largo |
| trapecio_der | Sol | lado der. más largo |
| la | La | pinza mano derecha (dist pulgar-índice < 0.07) |
| si | Si | pinza mano izquierda |
| do_alto | Do₂ | ambos pulgares > índices en Y en 0.10 |
| dos_triangulos | Acid (en notas) · Espiral (en acordes) | cuadrilátero auto-intersectante (manos cruzadas) |
| dosPinzas (no forma) | Toggle lock | ambas manos en pinza simultáneamente (8 frames) |

- **Re y Mi por proporción** (2 dic 2026, pedido de Damián): `clasificarForma`
  mira PRIMERO `trapecioPorProporcion`: si índice↔índice < 0,65 × pulgar↔pulgar
  es Re; al revés, Mi. **Se mide sólo de lado a lado (en x)**: un índice o un
  pulgar mucho más abajo que el otro no rompe la figura (pasaba seguido).
  `ANCHO_MIN` 0,08: con las dos bases casi cero no se decide. **Sin exigir paralelismo ni convexidad**: «quiero que en
  cualquier momento en que los índices estén mucho más cerca que los pulgares
  se dé el cambio». Antes Re tardaba o no entraba: con los índices casi
  tocándose, el temblor inclinaba la línea corta o volvía la figura cóncava.
  Rectángulo, Fa y Sol tienen las dos bases parecidas (≈ 1), así que no cambian.
- ⚠️ **Puntas que se tocan no son manos cruzadas**: en `calcularGestos`, si
  una base mide (en x) menos de 0,3 de la otra no se evalúa `esCruzado` (si no, los
  índices montados un milímetro disparaban la espiral).
- Queda además el paralelismo con piso en distancia (`DESNIVEL_MAX` 0,024 en
  `sonParalelos`) para Do, Fa y Sol.

## Lock de tempo/tono (dos pinzas)

Implementado en `main.js`. Cuando `dosPinzas` se mantiene ≥8 frames → toggle `locked`.
Cuando `locked = true`:
- `actualizarBPM` no se llama (tempo congelado)
- `actualizarNota` no se llama (nota congelada)
- Filtro y área del drone siguen respondiendo
- Indicador visual: `#lock-indicator`, **sólo un candado 🔒 arriba al centro** (19 nov 2026: el texto «⏸ bloqueado» arriba a la derecha tapaba la nota)

## Banco de patrones (audio.js — BANCO_PATRONES)

Array de 8 patrones exportado como `BANCO_PATRONES`. Cada patrón tiene 5 tracks × 16 pasos:
- `piano` — kick principal
- `repique` — snare/repique
- `chico` — hihat/chico
- `madera` — madera/clave
- `bombo` — bombo sub-grave (bypasea el filtro)

| Índice | Nombre | Descripción |
|--------|--------|-------------|
| 0 | El cualca | Kick 4/4, snare 2+4, hihat corcheas, perc offbeat |
| 1 | House | Four-on-the-floor, hihat con bombeo, clap 2+4 |
| 2 | Dos pulsos | Kick 1+3, snare 2+4, hihat constante |
| 3 | Escalera | Piano:1, repique:2, chico:3, madera:4 por tiempo |
| 4 | Libre ✎ | Patrón editable, arranca casi vacío |
| 5 | **CANDOMByte** | Candombe sintetizado, clave 3+3+4+2+4 — **default al cargar** |
| 6 | Candombe 🎧 | Loop grabado real (no editable; suena un Tone.Player) |
| 7 | Techno | Kick+bombo pesados, hihat contratiempo, clap escaso |

`CANDOMBE_IDX = 5`, `CANDOMBE_REAL_IDX = 6` (exportado). Todos editables en tiempo real desde el viz salvo el 6. Botones en `#menu-ritmo` de `index.html` con `data-ritmo="N"`; el activo y `#ritmo-nombre` deben coincidir con `ritmoActual` (audio.js) y `ritmoActivoIdx` (main.js).

Para agregar un ritmo nuevo: objeto al array `BANCO_PATRONES` en `audio.js` + botón en `#menu-ritmo`.

## Visualizador de ritmo (tooltip hover)

Al hacer hover sobre un botón del menú de ritmos aparece una ventana flotante a la derecha con la grilla 5×16. Implementado en `main.js` función `mostrarViz()`. Los tracks tienen emojis como label:
🔔 Chico · 🥁 Repique · 🔴 Piano · 👏 Madera (palmas) · 💥 Bombo

Hover sobre el botón ♩ → muestra el viz del ritmo que está sonando actualmente.
Junto al ♩ hay un `#ritmo-nombre` en rojo que siempre indica el ritmo activo.

En el modo Libre ✎ el footer del viz tiene dos botones: **↺ limpiar** (borra todo) y **⟳ actualizar** (refresca la vista).

## Voz de notas sin «Arrancar» (audio.js + main.js)

En modo música la nota de la forma **suena en cuanto la forma aparece**, sin
pulsar nada. `Arrancar` ya no es la llave del sonido: es lo que **agrega el
ritmo**.

- `startNotas()` (audio.js) enciende **sólo el drone**: arma la cadena
  (`asegurarCadena()`, compartida con `startAudio()`), ataca `C3` con
  `droneGain` en 0 y marca `state.notasIniciadas`. **No** crea secuencias ni
  arranca el transporte.
- `state.notasIniciadas` = "la voz de notas está sonando". `startAudio()`
  también la pone en true (y no re-ataca el drone si ya sonaba: cortaría la nota
  que la mano sostiene). `stopAudio()` apaga las dos.
- En `main.js:loop`, los bloques de nota/área/tecno se guían por
  `state.notasIniciadas`, no por `audioIniciado`.
- **El navegador no abre el audio sin un gesto del usuario**, así que se intenta
  desde tres lados: al entrar a 🎵 (o al salir de ✏), al primer
  `pointerdown`/`touchend`/`keydown` de la página, y en cada frame con forma
  (`asegurarNotas()`, con 400 ms de respiro entre reintentos). `startNotas()`
  nunca lanza: devuelve `false` si sigue bloqueado. El `Promise.race` con
  timeout es obligatorio — en Chrome `resume()` sobre un contexto bloqueado por
  autoplay queda **pendiente para siempre** hasta que el usuario toque algo.
- `notasAuto` (main.js) se apaga al pulsar **Parar**: silencio es silencio, las
  notas no vuelven solas. Se reactiva con `Arrancar` o volviendo a 🎵.

## Modo acordes (acordes.js + audio.js + main.js)

**Música ENTRA EN ACORDES** (`modoAcordes = true` de arranque). Acompañar es lo
que la gente quiere hacer con esto y la nota suelta es el caso raro, así que el
interruptor de la paleta `#paleta-musica` es **`♪ notas`**: apagado = acordes.
Cada forma es **el acorde de ese grado** en la tonalidad elegida.

La paleta muestra el control del modo en el que estés: con acordes, la
tonalidad (`#fila-tono`); con notas, el instrumento (`#fila-instrumento`).

- **`src/acordes.js` es un módulo PURO**: no importa Tone ni toca el DOM. Entra
  forma + altura, salen frecuencias. Así se razona y se prueba la música sin
  arrancar el audio. `TONALIDADES` (12), `GRADO_POR_FORMA`, `frecuenciasAcorde`,
  `nombreAcorde` (devuelve cifrado **y** nombre latino: quien canta lee `Dm`
  pero piensa «Re menor»).
- **Grados**: rectángulo=I, trapecio piso=II, techo=III, izq=IV, der=V, pinza
  der=VI, pinza izq=VII, pulgares arriba=**I8** (la tónica una octava arriba).
  `dos_triangulos` queda fuera: el modo acid no tiene acorde.
- **Calidad diatónica por defecto.** En Do el II es Dm. Lo único que la cambia
  es el **meñique derecho**, y sólo mientras está arriba (ver «El meñique»).
- ⚠️ **NO se pliega la fundamental.** Hubo un plegado que metía toda
  fundamental dentro de una misma octava, para que el acompañamiento no saltara
  de registro. Daba buena conducción de voces y **rompía la escala**: en Sol el
  IV se caía una octava y al recorrer las formas en orden el sonido bajaba a
  mitad de camino. **En Do no se notaba** —única tonalidad donde el plegado no
  llegaba a actuar—, por eso sobrevivió hasta que el owner lo escuchó. Las
  formas son una escala: tienen que subir. Hay un test que lo comprueba en las
  doce.
- **Las tres últimas tonalidades (La, Si♭, Si) envuelven una octava abajo.** Sin
  plegado, cada tonalidad abarca una octava entera desde su tónica; si las doce
  subieran en fila, las de arriba chillarían. Nadie toca dos tonalidades a la
  vez, así que el salto es invisible.

## El complemento (los dedos mayores)

**Tres niveles según cuántos mayores estén arriba.** Son las dos únicas cosas
que se le hacen a una tríada —tensarla o abrirla—, por eso son dos y hacen juego
entre sí:

- **0 dedos** → la tríada
- **1 dedo** → **la tensión**: el acorde pide volver
- **2 dedos** → **el color**: el acorde se abre

Con un dedo alcanza para el primer nivel, cualquiera de los dos: en pleno toque
no se mira la pantalla, y la línea entre los mayores ya muestra cuál está afuera.

| grado | 1 dedo · tensión | 2 dedos · color |
|---|---|---|
| I, II, III, VI, I8 | `sus4` — la cuarta echa a la tercera | `maj7` / `m7` según la tríada |
| IV | `sus2` — la cuarta de fa es si, trítono áspero | `maj7` |
| V | `7` — acá lo que pide volver es la séptima | `9` — la séptima ya la usó un dedo, sube a la novena |
| VII | `m7♭5` — sobre un disminuido no hay tensión que agregar | `m11♭5` |

Verificado con tests sobre **864 acordes** (12 tonos × 8 grados × 3 niveles × 3
tercios): los tres niveles suenan siempre distintos entre sí, ninguno repite un
acorde base, y **todas las notas caen dentro de la escala**. También se comprueba
que los tres se distingan en el tercio grave, donde el complemento conserva su
nota de color (`[r/2, quinta/2, color]`) — con la regla normal de «sin tercera»
subir el dedo abajo no se habría oído.

**En notas** la nota crece por capas: sola → **quinta** (`droneQuinta`, hueca) →
**tercera diatónica** (`droneTercera`, el acorde entero). La tercera es mayor
sobre do y menor sobre re (`TERCERA_POR_FORMA`), que es lo que mantiene todo en
tono. No puede desafinar porque no agrega notas nuevas: agrega las que ya viven
dentro de la que tocás. Cualquier complemento diatónico de una nota sería otra
nota de la escala, o sea otra forma que ya existe; por eso no puede ser una nota.

⚠️ **Medir esta voz por nivel de dB no sirve**: los osciladores desafinados
(`fattriangle`) baten entre sí y el vibrato encima, así que el RMS oscila ±4 dB
dentro de un mismo estado. Para comprobar que una capa entra hay que mirar el
**espectro** (`Tone.FFT`) en la frecuencia de esa nota, no el volumen.
- **Voicing abierto** fundamental·quinta·octava·décima. La dominante cambia la
  octava por la séptima (`[r, quinta, 7ª, décima]`) para ocupar los mismos 16
  semitonos: con un voicing más abierto, en el tercio agudo se iba a 1480 Hz.
- **Tres tercios** por `centroY` con histéresis (`LIM_AGUDO` .36, `LIM_GRAVE`
  .64, `MARGEN` .04 en main.js; render.js los dibuja y **debe copiar los mismos
  valores**). Grave = sin tercera y una octava abajo. ⚠️ El disminuido es la
  excepción: su «quinta» es un trítono y a 90 Hz es barro, así que baja sólo la
  fundamental.
- **Compromiso por TIEMPO y por lecturas a la vez** (`ACORDE_MS`=100,
  `ACORDE_LECTURAS`=3, `ACORDE_GRACIA`=50). Sólo por cuadros el instrumento
  respondería distinto en cada máquina; sólo por tiempo, una cámara lenta se
  comprometería con una única lectura. La gracia evita que un parpadeo del
  detector corte el acorde.
- **Se compara el ACORDE, no el gesto**: si la mano tiembla entre dos posturas
  que dan lo mismo, no pasa nada.
- **Cuatro voces sostenidas** en audio.js (`vocesAcorde`) que nunca se sueltan:
  cambiar de acorde es deslizar sus frecuencias (`portamento` .09). Por eso los
  cambios se funden — un golpe en cada cambio le marcaría el tiempo a quien
  canta. Filtro propio **cerrado en 1500 Hz**: la voz humana vive entre 300 Hz y
  3 kHz y todo lo que ponga energía ahí compite con ella.
- ⚠️ **En modo acordes se desactiva el candado de dos pinzas.** VI es pinza
  derecha y VII pinza izquierda: al pasar de uno a otro se atraviesa el gesto de
  bloqueo. También se saltean el filtro por altura (esa altura ahora es el
  registro) y el modo acid.
- Sin cuantización al pulso: el modo arranca **sin ritmo**, y quien canta sin
  banda hace rubato. Si algún día se enciende el candombe debajo, ahí sí tendría
  sentido que los cambios esperen al pulso.

## Modo cantar (acordes.js + audio.js + main.js + cancionero)

19 nov 2026, pedido de Damián: un modo para quien canta y toca la guitarra.
Botón **`🎤 cantar`** (`#btn-cantar`) al lado de `♪ notas`, en `#fila-voz`. Es un
interruptor **dentro de acordes** (`modoCantar` en main.js): prenderlo fuerza
acordes; pasar a notas lo apaga. **No es un fork**: comparte todo con el modo
acordes, sólo cambia la tabla de figuras.

- **Las figuras** (`GRADO_POR_FORMA_CANTAR` en acordes.js), por orden de uso
  (19 nov 2026, pedido de Damián): rectángulo=**I**; trapecios de pulgares/
  índices: piso=**IV**, techo=**V** (un dedo mayor = **V7**); de costado:
  izq=**vi**, der=**ii**; pinzas de una mano: der=**II7**, izq=**III7**; **dos
  pinzas=iii**. En Sol: G C D Em Am A7 B7 Bm. Las figuras **dejan de ser una
  escala que sube**: acá manda la comodidad.
- **Las dos pinzas** no son una forma para `hands.js` (es el gesto del candado,
  apagado en acordes): main.js las nombra `dos_pinzas` sólo en cantar. Su
  cuadrilátero se aplasta en una línea, así que el volumen sale de la separación
  (`actualizarArea(ancho * 0.33)`).
- ⚠️ **Una pinza sola espera más** (`ACORDE_MS_PINZA` = 230 ms, contra 100):
  para hacer las dos pinzas casi siempre se cierra una mano antes, y sin esa
  espera sonaría un instante el II7 o el III7.
- ⚠️ **Sin «pulgares arriba» (`do_alto`)** (19 nov 2026, pedido de Damián): la
  cámara la confundía con las figuras de pulgares abajo. En cantar no tiene
  grado: si la cámara la lee, `pasoAcordes` no ve lectura y el acorde que
  sonaba sigue sonando. La lámina `#cantar` no la muestra.
- **Grados nuevos** en `GRADOS`: `II7` y `III7` (y `V7`, hoy sin figura), con
  `base: 'dom7'` — `tipoComplemento` devuelve la base con 0 dedos, así nombre,
  frecuencias, meñique (A7 → Am7) y registros salen solos. Dedos: 1 = sus4,
  2 = 9. `npm test` comprueba los nombres en Sol y Do, que el V con un dedo sea
  V7 y que todo suene en las 12 tonalidades.
- **Rasguido** (`setRasguido`, audio.js): en cantar, `sonarAcorde` va por
  `_rasguear`: cada voz baja casi a cero, salta a su nota y vuelve a subir con
  `RASGUIDO_PASO` (22 ms) de retraso respecto de la de abajo. Las voces siguen
  sin soltarse nunca.
- **Guía propia**: la lámina tiene `#cantar` (secciones `forma-cantar` y
  `menique-cantar`; botones, altura, mayores y pie se comparten).
  `modoDelMapa()`/`avisarModoMapa()` mandan `cantar` en ese modo.
- **El cancionero dentro de la guía** (2.0): `#cancionero-caja` va dentro de
  `#mapa-caja`, entre la barra y la lámina, **en el lugar de «Los botones, sin
  tocar nada»** (en `#cantar` la lámina ya no muestra esa sección). Carga
  `cancionero.html?modo=cantar&guia` (segunda página del build: `vite.config.js`
  tiene dos entradas), con la estética de la lámina. **Con una canción pegada la
  guía pasa a ser la canción**: el cancionero avisa
  `postMessage {tipo:'cancionero-alto', alto, conCancion}` (mide `main`, no el
  documento, o no se achicaría al borrar), el overlay toma `.con-cancion` (más
  ancho, `clamp(260px, 26vw, 400px)`, y la lámina escondida) y el iframe toma ese
  alto. Al vaciar la caja vuelve la guía. El fondo de la canción es crema al 58 % (iframe transparente, panel a opacidad 1): deja ver la cámara sin borronear la letra. Un renglón de acordes que no entra en el ancho sigue en otro renglón (los acordes con su mano ocupan más que en el texto). Con canción aparece **«← guía»**, que
  esconde la canción y vuelve a la lámina sin perderla (`oculta`); **«canción →»**
  la trae de vuelta, y escribir en la caja también. También avisa la tonalidad
  (`{tipo:'cancionero-tono'}`) y el instrumento la pone sola.
  `state.reservaDerecha` corre a la izquierda la lectura del acorde del lienzo
  cuando el overlay sube hasta arriba.
- **El cancionero** (`src/cancionero.js`): sin IA, mapa inverso de
  `nombreAcorde` sobre las figuras del modo (el más barato en dedos), tonalidad
  deducida. **Acordes con paréntesis** (28 nov 2026: `F#m7(11)`, `Bm7(5-)`, `A7(9)` de Cifra Club dejaban la línea entera sin manos): `sufijoRaro()` lee lo de afuera del paréntesis con ≈ y la quinta bajada como m7♭5; `tokensDeAcordes` sólo corta el «)» final si sobra. **Azul y rojo** (28 nov 2026): si el nombre del acorde de la canción (normalizado por `cifradoDe`, sostenido/bemol según venga escrito) no coincide con `r.cifrado`, o es aproximado, el de la canción va en azul (`.ac.distinto`) y el de Repique Code en naranja, el color de siempre (`.ac-rc`, encima, en la misma columna); la fila crece `LINEA_ROJA`. Reemplaza al «≈». **Comprimido y libro** (29 nov 2026, «me cuesta tener que bajar»): la manito sigue sobre cada acorde (⚠️ una leyenda con cada mano una sola vez se probó y Damián la descartó: la mano en su lugar es fundamental). `MANO` 44 en la guía, alto de fila = mano × 0,64 + `LINEA`; el naranja va al lado del azul (`.al-lado`) si entra antes del acorde siguiente, si no suma un renglón; líneas en blanco seguidas → un `.hueco`; `.par` = acordes + su letra. Si con una columna `main` mide más que `parent.innerHeight - 64`, `decidirLibro()` pone `html.libro` (dos columnas; las manos se calculan con el ancho de una columna) y avisa `libro:true` en `cancionero-alto`; el overlay toma `.libro` (`clamp(560px, 60vw, 940px)`). Se decide una vez por canción. **El panel toma el ancho de la canción**: `anchoNecesario()` (línea más larga y último acorde con su mano; la cabeza medida con `Range` porque `#tono-mini` estira con flex) va como `ancho` en `cancionero-alto` y main.js lo pone en el overlay (220 px a 62vw); por eso en la guía las manos se calculan con un ancho fijo (380), si no se achicarían cada vez. Con canción, `html.con-cancion` esconde la caja (✎ `#b-editar` → `html.editando`) y los títulos, y la tonalidad va en `#tono-mini`. **Sin tablaturas** (29 nov 2026): `sinTablaturas()` saca los renglones de tablatura (`esTablatura`: cuerda + `|` + guiones, o casi todo guiones/barras/números), los «2x» sueltos a dos renglones de ellas, el rótulo de arriba (Intro/Introducción/Solo/Riff/Punteo…) y los blancos amontonados. **Acordes con bajo** (29 nov 2026): `acordeDe` guarda el bajo (`ac.bajo`); si `resolver` no encuentra el acorde ni su parecido, prueba el del bajo (mayor o menor) como aproximado: F#/D en Sol → D. **Nombres latinos primero** en `leerAcorde` (insensible a mayúsculas; si como latino no da acorde, se prueba en americano: «Fadd9»). Hay que mantener la misma función en la copia del Lab (`estudioprompt/public/lab/cancionero/index.html`). Dibujos en `src/manos-cancionero.js`, **generado** por
  `scripts/genera-manos-cancionero.py` a partir de la lámina (cambia el dedo
  doblado por el estirado, girado según cada mano). ⚠️ Si cambia la lámina,
  volver a correrlo. Enlaces y capturas van a `/lab/cancionero/leer`, que sólo
  existe en estudioprompt.com; en cualquier otro lado se pega el texto.
- **Todos los acordes** (`acordes.html` + `src/diccionario.js`, tercera página
  del build): en cantar, el botón de la barra del mapa dice **«Acordes →»** y
  abre `#acordes-overlay` (panel translúcido a la derecha) en vez de la guía de
  texto. Recorre figuras × 0/1/2 mayores × meñique y muestra cada acorde una vez,
  con la combinación más barata, en tres grupos: la figura sola, con mayores,
  con meñique (unos 35 por tonalidad). Tiene sus 12 tonalidades arriba: elegir
  una cambia la del instrumento (`cancionero-tono`), y el instrumento le avisa
  `{tipo:'tono'}` cuando cambia desde el menú. Se cierra al salir de cantar.
- ⚠️ El build ahora saca `main-*.js` (antes `index-*.js`) y `cancionero-*.js`:
  al copiar `dist/` al sitio, borrar **todos** los `.js` viejos de `assets/`.

## La espiral: manos cruzadas en acordes (audio.js + main.js:pasoEspiral)

19 nov 2026, pedido de Damián: en acordes la figura de los dos triángulos
estaba muda (el acid sólo existe en notas). Ahora es la **espiral**: el último
acorde que sonó (`_acSonando`, o el I medio si no sonó ninguno) se arpegia con
el patrón `ESPIRAL_PATRON` [0,1,2,3, fundamental×2, 3,2,1].

- **Entrada/salida**: 4 lecturas seguidas de `dos_triangulos` para entrar;
  sale cuando la figura falta `ESPIRAL_SALIDA_MS` (220). `pasoAcordes` sigue
  corriendo igual: los dos triángulos no tienen grado, así que el acorde
  sostenido no cambia.
- **Voz**: `espiralSynth` (MonoSynth diente de sierra, paso-bajo −24 resonante
  Q 7 con envolvente corta por nota) → `espiralGain` → master + eco corto.
  ⚠️ **Sin distorsión**: sobre acordes ensucia y tapa a quien canta.
- **Va aparte del área**: con las manos cruzadas el cuadrilátero casi no tiene
  superficie y `actualizarArea` apagaría todo lo que cuelgue de `acordeGain`.
- **El acorde no se corta**: `acordeDuck` (entre `acordeFiltro` y
  `acordeGain`) lo baja a 0,3 y lo devuelve a 1 al salir.
- **Mando**: `actualizarEspiral(centroY, ancho)` — altura → `baseFrequency` del
  filtro (220–1980 Hz, arriba brillante); separación → velocidad (4–12 notas/s
  con reloj libre). **Reloj propio** (`Tone.Clock`), no el transporte. Si el
  transporte está en marcha al entrar, arranca en la próxima semicorchea a
  bpm×4/60 (al pulso) y con las manos juntas toca una de cada dos.
- `setModoAcordes(false)` y `stopAudio()` la apagan.

## El meñique: mayor ↔ menor (acordes.js + hands.js + main.js)

Pedido de una música (nov 2026): poder pasar un acorde de mayor a menor. **El
meñique derecho arriba invierte la calidad** mientras se sostiene; al bajarlo
vuelve solo. Es la puerta a los acordes prestados (en Do: II → D, VI → A,
IV → Fm) y el único gesto que saca notas fuera de la escala.

- **Se sostiene, no se fija.** Un interruptor que queda puesto no se lee sin
  mirar la pantalla y un parpadeo de la cámara lo daría vuelta.
- **Detección** (`hands.js:medirMenique`): punta (20) / nudillo (17), medidas
  desde la muñeca, con histéresis (`MENIQUE_FUERA` 1.65, `MENIQUE_DENTRO`
  1.40). ⚠️ **Umbrales provisorios**: la lectura «meñique der …» en pantalla
  está para calibrarlos con manos de verdad.
- ⚠️ **No se exige el anular abajo**: comparte tendón con el meñique y casi
  nadie levanta el meñique solo.
- ⚠️ **El puntero no se enciende mientras se toca** (`_formaVistaEn`,
  `PUNTERO_TRAS_FORMA_MS` = 400). Con mayor y meñique arriba el anular sube
  solo y la mano derecha queda «abierta», que es la llave del puntero. Efecto:
  para usar el puntero en modo música hay que deshacer la figura (o sacar la
  mano izquierda) 0,4 s antes.
- **Reglas**: mayor ↔ menor; el VII disminuido pasa a menor (Bm). Suspendidos
  (un mayor, salvo V y VII) no tienen tercera: el meñique no cambia nada
  (`inversionAplica` lo descarta para que no destelle). Con séptima: maj7 → m7,
  m7 → 7 (Dm7 → D7), el 7 del V → m7, 9 → m9, m7♭5 → m7, m11♭5 → m11.
- **Tercio grave**: la tríada grave no tiene tercera, así que con el meñique
  entra la tercera invertida como color; con complemento + meñique entra como
  cuarta voz (Dm7 y D7 comparten la séptima: sin la tercera no se oiría).
- **En notas**: invierte la tercera de `droneTercera` (`setInvertirTercera`), que
  sólo suena con los dos mayores arriba.
- `npm test` comprueba en las 12 tonalidades: calidad invertida correcta,
  que el meñique cambie el sonido exactamente cuando `inversionAplica` dice,
  que la escala siga subiendo, y que sin meñique todo quede en la escala.

## La figura respira (render.js + main.js:pasoRespiro)

El cuadrilátero del modo música tiene **dos canales que no se mezclan**, y
mezclarlos es el error que hay que evitar si se toca esto:

| canal | qué es | de qué depende |
|---|---|---|
| **movimiento** — los lados se arquean | la respiración | de nada: va libre |
| **brillo** — la línea se recoge y enciende | la confirmación | sólo de un cambio que entró |

- ⚠️ **Los vértices NO se mueven.** Son las yemas de los dedos, y la inclinación
  de cada lado es lo que decide si `clasificarForma` lee trapecio o rectángulo.
  Escalar la figura movería los cuatro, y el dibujo podría decir una forma
  distinta de la que el reconocedor está leyendo. Lo que respira son los LADOS,
  con `quadraticCurveTo` (`ladoArqueado`). ⚠️ Una curva cuadrática se comba **la
  mitad** del desplazamiento de su punto de control: por eso el control va al
  doble de la panza pedida. Con panza 0 la curva **es** la recta.
- **Paso humano, no técnico.** `RESPIRO_MS = 4800`: unas 12 respiraciones por
  minuto (reposo tranquilo) y a la vez dos compases a 100 bpm. `ABRIR = 0.40`
  arquea en 1,9 s y suelta en 2,9 — el 1:1,5 de inhalar y exhalar. En 0.5 exacto
  no respiraría: un vaivén simétrico se queda quieto en los dos extremos.
- **No se engancha al transporte.** El ritmo puede estar parado, que es como se
  acompaña a alguien cantando. El techo del reconocedor (`ACORDE_MS` + 3
  lecturas medidas en vivo + `HOLGURA_MS`, el viaje del brazo) queda debajo de
  red: si una máquina fuera tan lenta que no llegara a ese paso, manda el
  reconocedor. Hoy no se activa nunca — haría falta una cámara bajo 2 fps.
- **El brillo es de un hecho, no de un reloj.** `_registradoEn` se marca en los
  dos modos en el punto exacto donde cambia el sonido: al disparar `sonarAcorde`,
  al confirmar la forma con `actualizarNota`, y también al cambiar el complemento
  en notas (en acordes ya va dentro de la lectura comprometida; en notas se
  aplica sin debounce y se quedaría sin acusar). Así el destello no puede
  desincronizarse de lo que se oye.
- **Respirar BAJA el peso de la línea**, no lo sube. Es a propósito: deja libre
  el rango de arriba para el destello. Si la respiración ya brillara, el acuse
  de un cambio no tendría contra qué destacar.
- **La línea de los mayores no respira ni se arquea.** Su información es el salto
  del extremo del nudillo a la punta; con el latido encima habría dos
  movimientos en el mismo trazo. Quieta hace además de referencia contra la que
  se mide cuánto se arquearon los lados.

## Instrumentos de la voz de notas (audio.js — INSTRUMENTOS)

Cinco timbres para el modo de nota suelta: **Aire** (el original, pad tibio, por
defecto), **Cuerda** (pulsada), **Caña** (soplada), **Órgano**, **Campana** (FM).
`setInstrumento(id)` / `getInstrumento()`; botón `#btn-instrumento` + menú
`#menu-instrumento`.

Todos comparten la arquitectura de dos capas (fundamental + octava), así que
cambiar de instrumento es reconfigurar los dos sintes y su cadena — nada más.
**Lo que de verdad los diferencia es la envolvente**: sustain alto = se sostiene
mientras haya manos; sustain bajo = suena y se apaga solo, que es lo que hace
que una cuerda pulsada se sienta pulsada.

- Se aplica con `synth.set({ oscillator, envelope, volume })`, la vía idiomática
  de Tone: el OmniOscillator resuelve solo el tipo y sus parámetros extra
  (`count`/`spread` de los «fat», `harmonicity` de los «fm»). Saltar entre
  familias (fat → fm → sine) está probado y no lanza.
- Al cambiar se hace `_droneRepulsar()`: sin eso, en los de caída habría que
  esperar a la próxima forma para oír el timbre nuevo.
- ⚠️ **Los volúmenes están nivelados a oído-medido** (picos entre −4 y −10 dB).
  Si agregás uno, medilo: la primera versión tenía Caña y Órgano 8 dB por encima
  de Cuerda y cambiar de instrumento era un salto de volumen.

## Flujo de audio

`startAudio()` en `audio.js`:
1. En desktop: carga samples reales desde `public/samples/`
2. En móvil: síntesis directa (MembraneSynth/MetalSynth), sin samples
3. Secuenciador Tone.js: 5 tracks (piano/kick, repique/snare, chico/hihat, madera, bombo)
4. Drone: OmniOscillator triangle, pitch controlado por `actualizarNota(forma)`

`actualizarBPM(bpm)` — suavizado: `Si += (objetivo - Si) * 0.04`
`actualizarFiltro(ancho)` — lowpass 3500-12000 Hz según apertura de manos
`actualizarArea(area)` — volumen (drone o acorde) según la caja de las yemas: máximo con las manos un poco abiertas (`AREA_MAX` 0.15, curva ^0.7; antes saturaba en 0.06, casi con las manos juntas)

## Modo baile: gestos → sonidos, biblioteca y familias (audio.js + main.js)

En modo baile los gestos de movimiento disparan efectos de audio (además de los visuales). El flujo: `main.js:detectarGestosMusica(dt)` detecta el gesto → llama `dispararGesto(slot)` (audio.js) → resuelve el sonido asignado vía `FX_FUNCS[id]`.

**Ranuras de gesto** (`GESTOS_BAILE`, 13 slots): 8 de una mano — `derSube`, `derCae`, `derDer` (swipe a la derecha), `derIzq` (swipe a la izquierda), `izqSube`, `izqCae`, `izqDer`, `izqIzq` — + 5 de dos manos: `separar`, `juntar` (aplaudir), `cielo`, `ambasSuben`, `ambasBajan`. Los swipes distinguen dirección por el signo de `h.vx` (canvas espejado: vx>0 = a la derecha). 

**Al entrar a baile el ritmo NO arranca** (18 nov 2026, pedido de Damián: la base tapaba los gestos). `btn-baile` llama `startSonidos()` (audio.js): arma la cadena sin transporte ni secuenciador y pone `state.sonidosIniciados`. Los efectos chequean `_fxListos()` (= `audioIniciado || sonidosIniciados`), no `audioIniciado`. El looper sigue exigiendo `audioIniciado`: graba en ticks del transporte.

**Anti-solapamiento** (clave — gestos de dos manos tienen prioridad y suprimen los de una):
- `dobleVert`: si ambas manos van juntas en vertical → suena sólo la escalera (suprime drop/riser/arp/láser), aunque la escalera esté en cooldown.
- `dobleHoriz`: si ambas manos van en horizontal en sentidos opuestos (separar/juntar) → suprime los swipes de una mano (sólo stab/impacto).

**Familias** (`FAMILIAS`, `BIBLIOTECAS`): tres sets de timbres, cada uno con su paleta y su mapeo por gesto propio:
- `crazy` → "Crazy": efectos electrónicos originales (drop, riser, stab, láser, shimmer, pluck, sweep, escalera, + percusión kick/clap/hat/snare/etc.).
- `grave` → "Mate": **8 NOTAS FIJAS de la escala** (gDo='C3', gRe='D3', gMi='E3', gFa='F3', gSol='G3', gLa='A3', gSi='B3', gDo2='C4') con timbre de **órgano de iglesia electrónico/espacial** (`organSynth` fatsine + `organHi` capa de octava suave → `organFilter` → fxDelay/reverb = "del espacio"), vía helper `_organNota(nota, time)`. A diferencia de Crazy/Butiá, estas notas son FIJAS (no siguen `_acordeRoot`) → identificables, se puede "tocar" una melodía. Mapeo Mate (pedido del owner): derSube=Do, derIzq=Re, derDer=Mi, derCae=Fa, izqSube=Sol, izqDer=La, izqIzq=Si, izqCae=Do↑; ambas suben=acorde Do mayor (`gAcordeDo`), separar=`gOrganoSube`, ambas bajan=`gOrganoBaja`, **juntar/aplaudir=`gOrganoHit` (ARMONÍA: acorde amplio sostenido)**, al cielo=`gPadOrgano`. El órgano va por dos vías (seca a `sfxDry` para volumen/presencia + reverb a `fxDelay` para el espacio); volúmenes subidos (organSynth +2, organHi −10) porque sonaba bajo. **Familia por defecto** (`let _familia = 'grave'`). Iteró mucho (jun 2026): notas largas → techno percusivo → órgano armónico → **notas fijas Do-Re-Mi de órgano espacial** (pedido del owner).
- `aguda` → "Butiá": timbres brillantes (aBell, aGlass, aChime, aSpark, aBlip, aCrystal, aZapHi).

API audio.js: `getFamilia()`/`setFamilia(id)`, `getBiblioteca()` (paleta de la familia activa), `getAsignaciones()`/`setAsignacion(slot,id)` (mapa de la familia activa), `dispararGesto`, `previewSonido(id)`, `exportarConfig()`/`importarConfig(cfg)` (persistencia). Todos los sonidos son funciones `(time)` que se auto-registran en el looper si `time===undefined`, y están en `FX_FUNCS`.

**Sonidos tonales**: usan `_acordeRoot()`/`_acordeNotas()` (acorde actual de la progresión `STAB_CHORDS`) para afinar al groove. `_fam()` es un transpose global (hoy identidad, `_familiaSemis=0`).

**UI** (`index.html` `#config-sonidos` + main.js): botón `🎚 sonidos` en la paleta de baile abre el panel; botones de familia `.fam-btn` (Crazy/Mate/Butiá, `data-fam`); un `<select>` por gesto con la paleta de la familia activa + ▶ preview. Config guardada en localStorage (`repique_baile_config`).

**Robustez**: el loop principal (`main.js:loop`) está envuelto en `try/catch` → una excepción de Tone.js (colisión de timing) ya no congela la app; sólo se pierde ese frame.

**Looper** (`audio.js`): graba CUÁNDO se dispara cada sonido (por id) durante 2 compases y lo replaya en un `Tone.Part` cuantizado a 16n. Botón `🔁 loop`. El loop sigue sonando al salir del baile; sólo lo corta el botón verde o Stop.

## Cómo hacer deploy

El build es estático y no depende de ningún hosting en particular:

```bash
npm run build     # queda todo en dist/
```

`dist/` se puede servir desde cualquier hosting de archivos. `vite.config.js` usa
`base: './'` (rutas relativas), así que funciona también desde un subdirectorio o
embebido en un iframe.

Los forks tienen un workflow de GitHub Pages listo en `.github/workflows/pages.yml`
(activarlo en Settings → Pages → Source: GitHub Actions).

⚠️ Los assets del build llevan hash en el nombre (ej. `index-C6z8meJ1.js`). Si
copiás `dist/` sobre un deploy anterior, borrá el JS viejo primero o vas a servir
dos bundles.

> El despliegue de la instancia oficial en `estudioprompt.com/lab/repique-code`
> usa un sitio Astro aparte, fuera de este repositorio.

## npm

```bash
npm install
```

## Tempo y graves: solo con el ratón

Se retiró el gesto de **«dos dedos pegados»** (índice y mayor a menos de 0.08,
`dosDeadosPegados`) que arrastraba los sliders, y también el mapeo de **altura de
manos → filtro**. Con ellos se fueron `tempoLocked`/`filtroLocked`, los botones
de candado 🔒 de los sliders y `dedosSobreSlider`.

**Por qué**: esa postura es exactamente la que el dedo mayor necesita como
modificador de acordes y notas (ver el mapa del mayor). Dejarla ocupada por un
control de tempo bloqueaba el camino. Y un candado que ya no traba nada es peor
que no tenerlo: promete un estado que no existe.

Queda en pie el arrastre con el ratón sobre el **track** de cada slider (ojo:
el listener está en `#tempo-slider-track`, no en el wrap) y el modo acid de los
dos triángulos, que mueve el filtro porque ahí es un efecto y no un control.

## Perfil de altavoz chico (móvil) — audio.js

> ⚠️ **ACTUALIZACIÓN 16 nov 2026 — el móvil toca LAS MISMAS NOTAS que el
> ordenador.** Se retiró la subida de octava (intentos 2 y 3 de abajo) y el
> «apoyo». Como se decidía **acorde por acorde** (`TOPE_SUBIR_MOVIL`), reproducía
> en el móvil el plegado prohibido: en 11 de 12 tonalidades la escala del tercio
> medio bajaba a mitad de camino (en Do: …Sol4 → La3), medio y agudo sonaban
> idénticos en 125 de 288 acordes, y el móvil no coincidía con el ordenador. Lo
> detectó el owner de oído.
>
> **Regla:** en móvil sólo cambia el timbre (triángulo simple, filtro 2800 Hz,
> sin reverb de acorde, paso-alto 120). Si alguna vez se vuelve a cambiar el
> registro en móvil, tiene que ser un desplazamiento **fijo por registro, nunca
> dependiente del acorde**, y pasar `npm test` (`scripts/test-acordes.mjs`:
> escala ascendente y tres registros distintos en 12 tonos × 3 niveles).
> Costo aceptado: en el altavoz del teléfono el grave y parte del medio suenan
> débiles; con auriculares o altavoz externo, igual que en escritorio.
>
> Lo que sigue es la historia, para no repetirla. La tabla y los intentos 2–3
> describen código que ya no existe.

`ES_MOVIL` (declarado **arriba del todo**, antes de cualquier nodo que lo use)
enciende un perfil de mezcla distinto. **No cambia ni una nota**: cambia el
timbre para que la altura sobreviva a un altavoz de teléfono.

**El síntoma**: en el iPhone el modo acordes sonaba fino y nasal; con auriculares
sonaba bien. Eso descartó la CPU y señaló el transductor.

**La causa**: las fundamentales de los acordes viven en 130–260 Hz y un altavoz
de móvil no da casi nada por debajo de 500 Hz. Encima el acorde usaba
`fattriangle`, cuyos armónicos caen como 1/n² — o sea que arriba tampoco había
nada que oír, y el filtro en 1500 Hz se comía lo poco que quedaba.

**El arreglo**, apoyado en la fundamental ausente (el oído reconstruye la nota
grave a partir de sus armónicos):

| | escritorio | móvil |
|---|---|---|
| registro del acorde | el escrito | **una octava arriba**, con apoyo debajo |
| oscilador del acorde | `fattriangle` | `triangle` (los dos, voz y apoyo) |
| filtro del acorde | 1500 Hz | 2800 Hz |
| reverb del acorde | Freeverb | **ninguna** |
| filtro de la voz de notas | según instrumento | × 1.6 |
| capa de octava en notas | — | +6 dB (es la que el altavoz sí da) |
| paso-alto de salida | — | 120 Hz |

⚠️ **Este perfil se equivocó dos veces antes de acertar. Vale la pena leerlo
entero antes de tocarlo.**

**Intento 1 (6 ago) — `fatsawtooth`, filtro 3200.** Subió la audibilidad y se
validó midiendo **dB**, o sea CUÁNTO se oye. Funcionaba para eso y sonaba
horrible: metía el triple de energía entre 500 Hz y 2 kHz, la banda donde el
altavoz de un teléfono es más eficiente y más chillón.
→ **Medir el nivel no mide el timbre.** Mirá el REPARTO por bandas, no el RMS.

**Intento 2 (14 ago) — triángulo + una octava en seno encima.** Menos áspero,
pero seguía estridente. Medirlo explicó por qué: al quitar esas octavas, lo que
pasaba de los 500 Hz caía **de 103 a 14**. O sea que en el altavoz **las octavas
eran lo único audible**: cuatro senos pelados sin nada de cuerpo debajo, que es
la definición de órgano electrónico barato.
→ **El problema nunca fue el timbre, era el REGISTRO.** Un triángulo tiene
armónicos que caen como 1/n², así que un acorde entre 130 y 330 Hz no aporta casi
nada por encima de 500 y no hay timbre que lo arregle.

**Lo que hay ahora: las capas invertidas.** En el altavoz ya se oía la octava de
arriba, así que esa octava **es** el acorde —triángulo, con sus armónicos
naturales— y el registro escrito queda DEBAJO como apoyo (`VOL_APOYO_MOVIL`), que
es lo que devuelve el peso con auriculares y en el altavoz ni se oye. Mismas
notas, mismo acorde; cambia cuál de las dos octavas lleva la voz cantante. Medido
en la cadena real emulando un móvil: las cuatro voces de arriba (261/392/523/659
para un Do) entre −29 y −33,5 dB, reparto **73% bajo 500 Hz / 27% encima**,
contra el 96/4 de escritorio. Y el pico baja de 0,84 a 0,78, o sea que el
limitador deja de ir ahogado.

⚠️ Esto **NO es el plegado de fundamental que está prohibido** más arriba. Aquel
plegaba unas tonalidades sí y otras no, y rompía la escala. Éste sube TODO por
igual en un solo dispositivo: las distancias entre grados no se tocan.

**Intento 3 (14 ago) — y la subida NO puede ser incondicional.** El tercio agudo
ya viene multiplicado por 2 desde `acordes.js:245`. Al subirlo otra vez quedaba
en 523/784/1046/**1318 Hz**: medido, **20,4% de la energía por encima de 1 kHz
contra el 1% del mismo acorde en escritorio**. Eso era el chillido, y **ningún
filtro lo arregla** — comprobado, bajar el paso-bajo a 1600 no movió el número,
porque a esa altura no son armónicos recortables, son las notas del acorde.

Por eso `sonarAcorde` mira la voz más aguda y sólo sube si está por debajo de
`TOPE_SUBIR_MOVIL` (500 Hz). Se decide **una vez por acorde, no por voz**: subir
unas sí y otras no rompería el voicing y podría cruzar dos voces en la misma
nota. Resultado medido en la cadena real: el agudo cae de 20,4% a **1,0%**, o sea
exactamente la referencia de escritorio.

Efecto secundario que hubo que resolver: sin subir, el tercio agudo sonaba a la
MISMA altura que el medio y levantar las manos no se notaba. Se le quita el
**apoyo** (`volume` a −60): mismas notas, sin peso debajo, más fino y presente.
En móvil la diferencia entre medio y agudo es de **carácter, no de altura** —
77% contra 72% de contenido bajo 500 Hz— porque tres registros separados por
octavas no caben en un altavoz de teléfono sin que el de arriba chille.

El **apoyo vive dentro de cada voz** (`vocesAcorde[i].apoyo`, sólo en móvil) y va
por el mismo `gain`, así el acorde entra, se desliza y sale de una pieza. Si
tocás `_acordeAtaque`, `_acordeSuelta` o `sonarAcorde`, el apoyo tiene que seguir
a su voz en los tres sitios o queda colgado.

Y la **reverb del acorde no se conecta en móvil**: Freeverb son ocho peines y
cuatro pasa-todo —el nodo más caro de la cadena— y su cola vive en los
graves-medios, justo lo que ese altavoz no reproduce. Lo que llegaba no era
espacio, era barro encima de la nota. La voz de NOTAS conserva la suya.

⚠️ **Los volúmenes están medidos, no estimados.** Renderizando fuera de línea el
acorde de Do por dos paso-alto en cascada a 500 Hz (un altavoz de teléfono
simulado): el perfil de escritorio **pierde 14,4 dB** por ese altavoz, el móvil
sólo 3. La base del oscilador quedó en **−9 dB** tras barrer valores: con −13 el
altavoz ganaba 4,4 dB pero el total caía 7 y con auriculares habría quedado
bajo; con −9 el altavoz gana 8,4 y el total sólo baja 3.

**Cómo se mide esto sin dispositivo**: `OfflineAudioContext`, la cadena real, y
comparar el RMS con y sin el altavoz simulado. No hace falta gesto de usuario ni
que el contexto esté corriendo — que es justo lo que no se puede tener en un
entorno sin cámara ni altavoz.

## Trampas que ya nos costaron una sesión

- **Asignar a una variable no declarada NO crea un global.** Los módulos ES son
  estrictos: lanza `ReferenceError`. Un `zoomActivo = false` sobrevivió meses en
  `apagarPintura()` después de que se borrara la función de zoom, y hacía que
  **el primer clic en 🎵 no hiciera nada** — la excepción mataba el resto del
  handler. Si un botón «no hace nada», mirar la consola antes que el CSS.
- **Tone exige que cada ataque caiga ESTRICTAMENTE después del anterior.** Dos
  `triggerAttack` en el mismo cuadro comparten el instante del reloj y lanzan
  «Start time must be strictly greater than previous start time». Pasaba al
  salir de acordes a notas con una figura ya en pantalla. Por eso los ataques de
  la voz de notas van por `_atacarVocesNota()`, que lleva la cuenta del último
  instante y empuja 2 ms si hace falta.
- **Un canvas de ancho 0 hace que `drawImage` lance.** Si la página carga sin
  tamaño (iframe todavía sin medidas), `innerWidth` es 0 y guardar moría en
  silencio. `redimensionar()` clampa a 1 y el loop reajusta si el tamaño cambió
  sin que llegara un `resize`.
- **Medir la voz de acordes sin llamar antes a `setModoAcordes(true)` mide OTRA
  COSA.** `_modoAcordes` arranca en `false` en audio.js y lo enciende `init()` de
  main.js — pero si `init()` aborta (sin cámara, que es justo el caso cuando
  medís desde la consola), nunca se enciende. Entonces `startNotas()` ataca el
  **drone de la voz de notas** y `sonarAcorde` no suena por ningún lado. La
  medición sale limpia, plausible y equivocada. Se reconoce porque aparecen sólo
  la fundamental y su octava, y las otras voces del acorde están a −98 dB. Antes
  de medir acordes: `setModoAcordes(true)`.
- **Para depurar la interfaz sin cámara**: copiar `index.html` a un archivo
  temporal e inyectar antes del `<script type="module">` un
  `navigator.mediaDevices.getUserMedia` falso que devuelva
  `canvas.captureStream()`. `init()` no aborta, se registran todos los handlers
  y se pueden pulsar los botones desde la consola. Es la única forma de
  reproducir bugs de UI en un entorno sin webcam.

## Notas técnicas

- MediaPipe se carga desde CDN (no bundle local) — requiere internet
- Canvas espejado: coordenadas X se invierten con `(1 - p.x) * w`
- `FRAMES_FORMA = 4` frames para confirmar una forma (debounce)
- `FRAMES_DOS_PINZAS = 8` frames para activar el lock
- iOS/WebKit: `resumeContextSync()` debe llamarse síncronamente en el evento de click
- Samples de producción en `public/samples/`, referenciados via `credits.json`
- Assets del build tienen hash en el nombre (ej: `index-C6z8meJ1.js`) — al actualizar, borrar el JS viejo del Astro antes de copiar el nuevo
