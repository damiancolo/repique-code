# Registro de cambios

Cómo se fue apilando la complejidad. Este archivo es, más que una formalidad, la
evidencia de que Repique Code es una obra en crecimiento y no un producto cerrado.

Las fechas salen del historial de git.

---

## 29 noviembre 2026 · Acordes que entran antes

- La **pinza** se mide en proporción a la mano (yemas sobre palma), no con una
  distancia fija de la imagen. Antes, con las manos cerca de la cámara costaba
  cerrarla (por eso las dos pinzas tardaban) y lejos se cerraba sola. Tiene
  histéresis: cierra por debajo de 0,38 y suelta por encima de 0,50.
- Un **dedo mayor** que entra y sale mientras se arma la figura ya no reinicia
  la espera: la figura y los dedos se comprometen por separado (los dedos en
  60 ms en vez de 100).
- `?diag=1`: lectura en pantalla de qué ve el reconocedor — la figura, cuánto
  se apartan de ser paralelos las bases y los lados (entra por debajo de ~13°),
  las dos pinzas y lo que tardó en entrar el último acorde.

## 29 noviembre 2026 (noche) · Cancionero: revisión

- Los rótulos con tilde en la línea de acordes («Introducción: G D») hacían que
  la línea se leyera como letra, sin manos. Ahora se leen.
- Un rótulo entre corchetes con espacios («[Verse 1]  C  G») también partía la
  línea en letra. Arreglado.
- «N.C.» (sin acorde) ya no hace que la línea entera pase a letra.
- El azul y el naranja miran sólo el signo que sigue a la nota: en «Bb7#9» el
  «#» es de la novena, no del Si. Y los latinos en mayúsculas («SIb») cuentan.
- Cambiar el tamaño de la ventana mientras se escribe ya no corta la lectura.
- Al leer una canción desde un enlace o una captura se cierra la caja de
  edición, como al pegar texto.

## 29 noviembre 2026 · Cancionero: acordes con bajo y sin tablaturas

- Las **tablaturas** (E|---0---|…) no se pueden tocar con las manos: el
  cancionero las saca, con su rótulo («Introducción:», «Solo:», «Riff») y los
  «2x» sueltos. Queda sólo lo que sirve: acordes y letra. También los rótulos
  de Cifra Club («[Tab - Interlúdio]», «[Riff Final]», «Parte 1 de 3»).
- «la la la» de la letra ya no se lee como acordes: los nombres latinos tienen
  que empezar con mayúscula (La, LA, Lam).
- El naranja al lado del azul deja un espacio antes del acorde siguiente
  (quedaba pegado: «EBm7»).

- Un acorde con bajo que no está en la tonalidad (**F#/D** en Sol, de «Milonga
  de ojos dorados») salía sin mano. Ahora se toca con el acorde del bajo, que sí
  está (D): la canción en azul y lo que suena en naranja, como los demás
  aproximados.

## 29 noviembre 2026 · Cancionero: la canción entera, sin tener que bajar

- Todo más comprimido, **con la manito sobre cada acorde** (se probó una
  leyenda arriba con cada mano una sola vez y se descartó: la mano en su lugar es
  fundamental). Manos más chicas, renglones más juntos, las líneas en blanco
  seguidas se juntan en un hueco chico, y el naranja va **al lado** del azul
  cuando hay lugar antes del acorde siguiente (si no, encima, como antes).
- Si en una columna no entra en la pantalla, **se abre como un libro**: dos
  columnas y el panel más ancho. Cada renglón de acordes queda pegado a su letra.
- Con una canción, la guía ocupa lo menos posible: **el panel toma el ancho de
  la canción** (sin aire a la derecha), la caja de texto y los títulos se
  esconden (✎ la vuelve a abrir para pegar otra) y la tonalidad va en la misma
  línea que «← guía».

## 28 noviembre 2026 · Cancionero: la canción en azul, lo que suena en naranja

- Cuando el acorde de la canción no se llama igual que el que toca Repique
  Code, el de la canción va en **azul** sobre su sílaba y el de Repique Code en
  **naranja** (el color de siempre) justo encima. Pasa con los sostenidos (A# en la canción = B♭ en el
  instrumento: la misma nota) y con los acordes que el instrumento simplifica
  (F#m7(11) suena F♯m7). Reemplaza al «≈». Si coinciden, queda como siempre.
- Los nombres latinos se leen bien: «Do» ya no se toma por Re disminuido, y
  se aceptan en mayúsculas («DOm», «SOL»), como los escribe LaCuerda.

## 2.0 — 19 noviembre 2026 · **Modo cantar**

**Modo cantar** (19 nov)
- Botón 🎤 al lado de «♪ notas»: las mismas figuras, pero con los acordes de
  guitarra más usados (en Sol: G, Am, Em, C, D, A7 y B7; el D con un dedo
  mayor da D7), y cada cambio de acorde suena como un rasguido. Sin la figura
  de pulgares arriba, que la cámara confundía.
- El cancionero está dentro de la guía, en el lugar de los botones: se pega una
  canción con acordes (o el enlace, o una captura) y sale con las manos de cada
  acorde. La tonalidad del instrumento se pone sola.
- Guía propia del modo cantar en el «?».
- «Acordes →» en la barra de la guía abre todos los acordes que se pueden
  tocar (unos 35 por tonalidad), cada uno con sus manos, en la tonalidad del
  instrumento o en la que se elija.
- Los acordes por orden de uso: el rectángulo es la tónica, después los
  trapecios, y las pinzas (una o las dos) para los que aparecen menos.
- El volumen tiene más recorrido: llega al máximo con las manos un poco
  abiertas, no casi juntas.
- La canción del cancionero deja ver la cámara detrás, sin perder la letra, y
  el panel es más ancho para que entren todos los acordes.

---

## 1.9 — julio 2026 · **Primera versión pública**

**AGUDO, MEDIO y GRAVE ya no caen sobre los botones** (19 nov)
- Las etiquetas de los tercios se corren a la derecha del panel cuando caerían
  encima de él (antes AGUDO tapaba el «?» según la altura de la pantalla).

**El candado ya no tapa la nota** (19 nov)
- Con las dos pinzas puestas ya no aparece el cartel «bloqueado» arriba a la
  derecha, que tapaba la nota: queda sólo un candado 🔒, arriba al centro.

**Espiral: las manos cruzadas suenan en acordes** (19 nov)
- La figura de los dos triángulos (manos cruzadas) ya no queda muda en
  acordes: el último acorde se desarma en sus notas y gira en espiral (sube por
  las cuatro voces, la fundamental arriba y baja). Siempre en tono.
- Un filtro resonante tipo acid, sin distorsión: la altura de las manos lo
  abre (abajo oscuro, arriba brillante). Lo separadas que estén da la
  velocidad. Con el ritmo en marcha va al pulso.
- El acorde no se corta: queda de colchón y vuelve al deshacer la figura.
- En el mapa, «ACID» pasa a llamarse «ESPIRAL». En notas sueltas sigue el Acid.

**Se entra en música, con el mapa abierto** (19 nov)
- La app ya no abre en pintura: abre en 🎵 con el «?» desplegado, así lo
  primero que se ve es qué figura de las manos da cada acorde (Do, Re, Mi…).
  El mapa se cierra con la ✕ o con el «?».

**El baile ya no arranca el ritmo solo** (18 nov)
- Al entrar a baile, los gestos suenan pero el candombe queda parado hasta
  tocar «Arrancar». La base tapaba los sonidos del baile. El loop sigue
  necesitando el ritmo en marcha, porque graba en compases.

**El mapa de manos, chico y en la esquina** (18 nov)
- El «?» abre la lámina como una columna chica y translúcida abajo a la
  derecha, completa y sin scroll, y se sigue tocando con ella abierta.
- Arriba de todo, siempre, «Los botones, sin tocar nada»: la mano derecha
  abierta con la flecha en el índice, y el clic con la izquierda que se cierra
  en puño, dibujadas como las demás manos de la lámina.
- Cada modo muestra lo suyo: en pintar sólo los botones; en música, los
  acordes; en baile, qué movimiento suena. Junto al «?» quedan las dos manos
  dibujadas, chicas, con la palabra «clic». La versión larga, con textos, sigue en
  `mapa-de-manos.html` sin `?compacto`.

**El mapa de manos suma el meñique** (18 nov)
- Cuarta sección de la lámina del «?»: el meñique derecho arriba da vuelta
  el acorde (C → Cm, Dm → D…).

**Clic con la otra mano** (18 nov)
- Con la flecha encendida en el índice derecho, abrir la mano izquierda y
  cerrarla en puño es un clic. La derecha sólo apunta y no se mueve al clicar.
  La pinza sigue funcionando igual.

**El «?» despliega un mapa de manos dibujado** (1 nov)
- Una lámina con las manos en «L» —índice arriba, pulgar abajo— para cada forma
  y su acorde, el lado que manda (IZQ/DER), las tres franjas de altura y los
  dedos mayores. Pensada para músicos que miran antes de leer.
- Vive en `public/mapa-de-manos.html` y se carga recién al abrirla. La guía
  completa de texto sigue a un clic, desde la barra del mapa.

**El meñique derecho pasa el acorde de mayor a menor** (16 nov)
- Mientras el meñique derecho está arriba, el acorde cambia de calidad: Dm pasa
  a D, F a Fm. Al bajarlo vuelve solo. Abre los acordes prestados, los que se
  usan para salir un momento de la tonalidad.
- No hace falta dejar el anular abajo. Con séptimas, Dm7 pasa a D7. En los
  suspendidos no cambia nada, porque no tienen tercera.
- Mientras se toca, el puntero de mano ya no se enciende por accidente.

**En el móvil los acordes vuelven a ser los del ordenador** (16 nov)
- En el teléfono, el registro agudo sonaba igual que el medio: levantar las
  manos no cambiaba nada. Y los acordes no coincidían con los del ordenador.
- La causa era la subida de octava de agosto: se decidía acorde por acorde
  (sólo si la voz más aguda quedaba bajo 500 Hz). Eso subía unos acordes y otros
  no, así que en 11 de las 12 tonalidades la escala **bajaba a mitad de camino**
  — el mismo error que ya se había prohibido en el ordenador — y el medio caía
  justo encima del agudo.
- Ahora el móvil toca **exactamente las mismas notas** que el ordenador. Sólo
  cambia el timbre para el altavoz chico. En el ordenador no cambia nada.
- Nuevo `npm test`: comprueba en las 12 tonalidades que la escala sube siempre y
  que grave, medio y agudo suenan distintos.

**En el móvil el acorde ya no chilla: no era el timbre, era el registro** (14 ago)
- El perfil de altavoz chico del 6 de agosto usaba **diente de sierra** para que
  la altura se oyera. Se oía, sí, y sonaba áspero: se había validado midiendo
  **dB** —cuánto se oye—, que no dice nada del timbre.
- Cambiarlo por triángulo con una octava en seno encima lo mejoró, pero seguía
  estridente. Al medirlo apareció el motivo de fondo: quitando esas octavas, lo
  audible por encima de 500 Hz **caía de 103 a 14**. En el altavoz de un teléfono
  esas octavas eran **lo único que sonaba**: cuatro senos pelados sin cuerpo
  debajo. El problema no era el timbre, era el **registro** — un triángulo entre
  130 y 330 Hz no aporta nada arriba y no hay timbre que lo arregle.
- Ahora las capas van al revés: en el móvil **el acorde suena una octava arriba**,
  donde el altavoz sí llega, con sus armónicos naturales; y el registro escrito
  queda debajo como **apoyo**, que devuelve el peso con auriculares y en el
  altavoz ni se nota. Mismas notas, mismo acorde: cambia cuál de las dos octavas
  lleva la voz cantante.
- Y esa subida **no puede ser incondicional**: el tercio agudo ya venía
  multiplicado por 2, así que subirlo otra vez lo dejaba en **1318 Hz** — 20,4%
  de la energía por encima de 1 kHz contra el 1% del mismo acorde en escritorio.
  Eso era el chillido que quedaba, y ningún filtro lo arregla, porque a esa
  altura no son armónicos: son las notas. Ahora sólo sube si el acorde está por
  debajo de 500 Hz, y el agudo vuelve a su 1,0%.
- En móvil, entonces, el tercio agudo suena a la misma **altura** que el medio,
  y se distingue por **carácter**: se le quita el peso de abajo y queda más fino
  y presente. Tres registros separados por octavas no caben en un altavoz de
  teléfono sin que el de arriba chille.
- **La reverb del acorde se apaga en móvil.** Es el nodo más caro de la cadena y
  su cola vive justo en lo que ese altavoz no reproduce: no llegaba espacio,
  llegaba barro. La voz de notas conserva la suya.
- En escritorio **no cambia nada**: mismos registros, oscilador, filtro y reverb.

**La figura respira, y destella cuando entra un cambio** (14 ago)
- Los lados del cuadrilátero se **arquean** hacia afuera y vuelven a ser rectos.
  **Los cuatro vértices no se mueven**: son las yemas de los dedos, y la
  inclinación de cada lado es lo que decide si el reconocedor lee trapecio o
  rectángulo. Así la marca late sin poder mentir nunca sobre la forma.
- Late a **paso humano**: 4,8 s de ciclo son unas doce respiraciones por minuto
  —el borde tranquilo de una persona en reposo— y a la vez dos compases a 100
  bpm. Arquea en 1,9 s y suelta en 2,9, que es el 1:1,5 de inhalar y exhalar.
  Va libre: **no se engancha al ritmo**, que puede estar parado, porque así es
  como se acompaña a alguien cantando.
- **El brillo es otra cosa y no se mezcla**: la línea se enciende sólo cuando
  entra un cambio de verdad, acorde o nota. Un destello por cambio, ninguno si
  no cambiaste. Respirar *baja* el peso de la línea a propósito, para dejarle
  sitio arriba al destello.
- El techo del reconocedor (100 ms + 3 lecturas + el viaje del brazo) sigue
  debajo de red: si una máquina fuera tan lenta que no llegara a ese paso, manda
  el reconocedor y el latido no promete algo que el aparato no cumple.

**En el móvil sonaba fino: era el altavoz** (6 ago)
- En el iPhone el modo acordes sonaba nasal y sin cuerpo; con auriculares sonaba
  bien. Las fundamentales de los acordes viven en 130–260 Hz y un altavoz de
  teléfono no da nada por debajo de 500.
- **No cambia ninguna nota.** Cambia el timbre en móvil para que la altura
  sobreviva: oscilador con armónicos fuertes, filtro más abierto, la capa de
  octava más presente y un paso-alto que le quita al altavoz lo que sólo lo hace
  distorsionar.
- Medido fuera de línea contra un altavoz de teléfono simulado: el perfil de
  antes perdía **14,4 dB** por ese altavoz; el nuevo pierde 3, y entrega **8,4 dB
  más** sin subir el volumen general.

**Los dos mayores: un dedo tensa, dos abren** (6 ago)
- **Dos dedos arriba** dan un segundo complemento que hace juego con el primero.
  Un dedo tensa el acorde (pide volver), dos lo abren (color): `C → Csus4 →
  Cmaj7`, `G → G7 → G9`, `Bdim → Bm7♭5 → Bm11♭5`.
- En notas la nota crece por capas: **sola → hueca → acorde entero**. Con dos
  dedos entra la tercera diatónica, mayor sobre do y menor sobre re.
- Son las dos únicas cosas que se le hacen a una tríada, tensarla o abrirla. Por
  eso son dos niveles y no tres.

**El complemento: subís un dedo mayor y el acorde se cuelga** (6 ago)
- Cada acorde y cada nota siguen siendo lo que eran. **Subís un mayor** —con uno
  alcanza— y entra su complemento: la nota que le falta al acorde para pedir
  resolución. Subir tensa, bajar resuelve.
- `C→Csus4`, `Dm→Dsus4`, `F→Fsus2`, `G→G7`, `Bdim→Bm7♭5`. Ninguno repite otro
  acorde y todos están dentro de la escala.
- En notas, la nota **se abre**: se le suman su quinta y su octava.
- **Pulgares arriba pasa a ser la tónica de arriba.** Era la dominante con
  séptima, y al recorrer las formas en orden la escala subía do-re-mi-fa-sol-la-si
  y de golpe bajaba a sol. Ahora la octava cierra. El `G7` no se pierde: es el
  complemento del V, que es donde se lo quiere.
- Y de paso: **las fundamentales ya no se pliegan**. El plegado rompía la escala
  en once de las doce tonalidades — en Do no se notaba, por eso había durado.

**Tempo y graves salen de las manos** (6 ago)
- Fuera el gesto de **dos dedos pegados** que arrastraba los sliders, y fuera el
  mapeo de altura de manos → graves. Tempo y graves **se mueven solo con el
  ratón**.
- Con ellos se van los **candados 🔒** de los sliders: ya no había nada que
  trabar, y un candado que no traba nada promete un estado que no existe.
- El motivo no es simplificar por simplificar: índice y mayor juntos es
  exactamente la postura que el dedo mayor necesita para lo que viene.

**Tres correcciones** (6 ago)
- **El primer clic en 🎵 no hacía nada.** Había que darle dos. `apagarPintura()`
  asignaba a una variable que ya no existe (`zoomActivo`), y como los módulos ES
  son estrictos eso lanza en vez de crear un global: la excepción se llevaba
  puesto el resto del handler. Vivía ahí desde la 1.5, escondida, hasta que la
  paleta de música le dio algo visible que romper.
- **Guardar podía no abrir nada.** Si los canvas quedaban en 0 (página cargada
  sin tamaño, iframe todavía sin medidas), componer la imagen lanzaba y el
  cartel no llegaba a abrirse. Ahora los canvas nunca son 0 y se reajustan solos,
  y la vista previa va en `try`: si falla, el cartel se abre igual.
- **En el cartel de guardar no había ningún «guardar».** Decía «solo descargar».
  Ahora dice **«guardar en mi aparato»**, que es lo que hace, y hace juego con el
  botón que abre el cartel.

**Música entra en acordes, y las notas eligen instrumento** (6 ago)
- Entrar a 🎵 ya te deja **en acordes**. Acompañar es lo que se quiere hacer con
  esto; la nota suelta pasa a ser lo que se pide aparte, con el botón `♪ notas`.
- Cinco instrumentos para la voz de nota suelta: **Aire · Cuerda · Caña · Órgano
  · Campana**. Lo que los diferencia de verdad es la envolvente — Cuerda y
  Campana suenan y se apagan solas, las otras se sostienen mientras haya manos.

**Modo acordes: acompañar a alguien que canta** (6 ago)
- Interruptor `♬ acordes` en música. Las mismas ocho formas dejan de ser notas
  sueltas y pasan a ser **los acordes de una tonalidad** — I, ii, iii, IV, V, vi,
  vii° y la dominante con séptima.
- **Selector de tonalidad**, las doce. Cambiar de tono no cambia ningún gesto: la
  misma canción en el tono que le venga bien a la voz. Se transporta en caliente,
  sin rehacer el gesto.
- **Tres tercios de pantalla**: cuanto más arriba están las manos, más agudo el
  registro. En el tercio grave el acorde pierde la tercera, como haría cualquier
  pianista abajo.
- Los acordes son **diatónicos**: no hay manera de tocar uno que desafine.

**Las notas suenan sin «Arrancar»** (6 ago)
- En **🎵 música** la nota de la forma suena **en cuanto la forma aparece**: no hay
  que pulsar nada. La voz de notas (el drone del cuadrilátero) se enciende sola,
  sin ritmo ni transporte detrás.
- `Arrancar` deja de ser la llave del sonido y pasa a ser lo que agrega: el
  **ritmo**. `Parar` sigue apagando todo, ritmo y notas.
- El nombre de la nota en pantalla ya no espera al `Arrancar`: aparece con ella.


El código se abre bajo licencia MIT. Se agregan `LICENSE`, `CREDITS.md`,
`CONTRIBUTING.md`, este changelog y un workflow de GitHub Pages para que cualquier
fork tenga su propia demo en vivo.

**Los tres modos, y la pintura al frente** (4–5 ago)
- La app **abre en modo pintura**. Antes había que ir a buscarlo.
- Los tres modos quedan en una fila propia con el mismo peso: **🎵 música ·
  ✏ pintura · 🕺 baile**. Música es el modo base — se está en él cuando no hay
  ninguno de los otros dos encendido.
- `Arrancar` pasa a ser interruptor: el mismo botón enciende y apaga el audio.
  Desaparece el ■ suelto que ocupaba el lugar donde ahora está 🎵.
- **Espejo ×2** y **mandala ×6** dejan de compartir un botón que ciclaba: son dos
  botones independientes y excluyentes entre sí, y **mandala arranca encendido**:
  el primer garabato ya sale simétrico sin saber nada.
- El modo baile arranca en el efecto **orbe**.
- **Guardar** sale de la paleta de pintura: vive debajo del volumen, en verde, y se
  ve en los tres modos. El dibujo se conserva al cambiar de modo, así que guarda
  igual desde música o baile.

**Se van los gestos de puño** (4–5 ago) — el puño dejó de tener función:
- Fuera el **borrador de dos puños ✊✊**. Para borrar quedan *deshacer* y *limpiar*.
- Fuera la **selección de color con puño + un dedo**. Cortaba el trazo a mitad de
  camino: bastaba con que la otra mano cerrara el puño para que se dejara de
  dibujar. Ahora **un índice estirado siempre dibuja**, sin excepción. La función
  quedó redundante con el puntero de mano, que llega a los trece colores y no a
  cinco. Se eliminaron `esPuno`, `detectarDedoColor`, `DEDO_A_COLOR` y el aro de
  progreso de la selección.

**Un negro que se pueda acertar** (5 ago) — la paleta pasa a 13 colores. El negro
va aparte, junto a «arcoíris», al doble de tamaño que los demás: es el color que
borra sobre la cámara, se usa mucho, y un blanco de 13 px es difícil de acertar
apuntando con la mano. Lleva borde propio porque sobre el fondo negro de la app un
círculo negro sin contorno sería invisible.

**Pincel fractal** (4 ago) — reemplaza al spray. Del trazo brotan formas que se
repiten a escalas menores, en seis geometrías con un botón de una letra cada una:
**o** círculos (burbujas tangentes), **h** helecho, **n** copo (cristal de seis
brazos), **r** rayo, **c** coral y **t** triángulo (Sierpinski). El azar va por un
LCG con semilla fija por estampa que cada réplica reinicia antes de dibujar: sin
eso, con mandala ×6 cada brazo dibujaría un árbol distinto y se rompería la
simetría.

**Puntero de mano** (5 ago) — se puede manejar la app sin tocar el ordenador. Con
la **mano derecha abierta** sobre la zona de los controles aparece una flecha en
la punta del índice; lo que quede debajo se marca y la **pinza** hace clic. No hay
lista de botones: se resuelve con `elementFromPoint` + `.click()`, así que sirve
para todo lo que haya en pantalla, y además emite `mouseover` para los menús que
se abren al pasar por encima.
- La llave es abrir la mano entera porque la pinza sola ya toca La/Si en modo
  música. Mientras el puntero está encendido esa mano se excluye del resto del
  procesamiento; si no, el mismo gesto que hace clic tocaría una nota.
- Sólo actúa cerca de los controles: el resto de la pantalla queda libre.
- La lateralidad sale de `handedness` de MediaPipe. Ojo con la documentación: dice
  que la etiqueta supone imagen espejada, pero con el video tal como lo entrega
  esta app `'Right'` **es** la mano derecha real. Verificado con cámara.

**Candados cerrados de entrada** (4 ago) — tempo y graves ya no se mueven con los
gestos hasta que se abre su candado a mano, así se pueden hacer notas sin
desafinar el fondo. El mouse los mueve siempre. El bloqueo total de gestos queda
atado sólo al lock de dos pinzas 🤏🤏.

**Dos imágenes, dos criterios** (5 ago) — la composición del PNG se extrajo a
`componerImagen(desenfoque)`:
- **Descarga local** → cámara **nítida**. La imagen se la queda la persona, no sale
  de su dispositivo, y se tiene que reconocer.
- **Imagen para publicar** → cámara **desenfocada** (137 px de ancho reducido,
  referido a 1920). Se sabe que estuvo alguien pero no quién: presencia sí,
  identidad no. Escrita y lista, todavía sin usar — es para el guardado con QR.

El desenfoque se hace **achicando y volviendo a agrandar**, no con `ctx.filter`.
Dos motivos: un `ctx.filter` no soportado **se ignora en silencio** y saldría la
cara nítida sin que nadie se entere; y así la fuerza **escala sola** con la
resolución, cosa que un blur en píxeles fijos no hace.

**Vínculos como familia y como obra** (17 jul)
- El modo baile arranca en la familia **Vínculos**: las 6 voces de sinte espaciales
  (`vCristal`, `vGota`, `vHalito`, `vPulso`, `vSonar`, `vVidrio`) de la obra
  homónima, tonales al acorde y ruteadas por delay + reverb.
- El overlay de Vínculos deja de ser una simulación: el flick del índice ahora
  lanza satélites **reales** en la obra embebida, vía `postMessage` con dirección y
  velocidad en unidades normalizadas. Se eliminaron ~150 líneas de simulación
  duplicada.

**Calidad de audio** (19 jun)
- Nueva cadena de dinámica en el master: compresor suave + limiter, en lugar de ir
  directo a la salida. Antes clippeaba.
- Órgano de la familia Mate rebalanceado: menos volumen, menos sustain, vías seca y
  de reverb separadas. Calidad antes que volumen.

---

## 1.8 — junio 2026

**Familias de timbres** (17 jun) — El aporte estructural más grande del ciclo.
Los sonidos del baile dejan de estar fijos y pasan a ser **sets intercambiables**
con paleta y mapeo propios:
- `Crazy` — los efectos electrónicos originales
- `Mate` — 8 notas fijas Do-Re-Mi-Fa-Sol-La-Si-Do con timbre de órgano de iglesia
  electrónico. Al ser notas fijas y no seguir el acorde, se puede *tocar melodía*.
- `Butiá` — timbres brillantes y cristalinos

Panel `🎚 sonidos` con un `<select>` por gesto y preview ▶. Todo persistido en
localStorage. El baile autoarranca el audio: ya no hay que tocar «Arrancar».

**Looper de efectos** (15 jun) — Graba *cuándo* se dispara cada sonido durante 2
compases y lo reprograma en un `Tone.Part` cuantizado a 16n, en clave con el
ritmo. El loop sobrevive al salir del modo baile.

**Sonidos electrónicos** — Los «golpes» genéricos se reemplazan por drop tonal que
aterriza en la raíz del acorde, acid blip estilo 303, reese sub sostenido, pluck
con delay y uplifter. Escaleras direccionales con las dos manos.

**Otros** — Slider de graves/agudos con candados independientes. Arranque en
CANDOMByte en lugar de Libre. Guardado de la imagen completa (cámara + dibujo) en
el modo pintura.

---

## 1.7 — junio 2026

**Modo Baile 🕺** (10 jun) — Un modo entero nuevo. Los movimientos generan efectos
visuales que brotan **delante de las palmas**, calculando la normal 3D de la mano
con la coordenada z de MediaPipe. Ocho efectos: estela (cometa), quetzal (serpiente
emplumada), partículas, fuego, rayo, ondas, orbe y galaxia.

**Gestos-efecto estilo The Blaze** — Mano izquierda que cae = drop. Derecha que
sube = riser. Manos que se separan = stab. Que se juntan = impacto. Manos al cielo
sostenidas = shimmer. Bus de delay + reverb compartido.

**Modo Pintura ✏️** — 12 colores, 4 estilos (línea, neón, spray, arcoíris), tres
tamaños, espejo ×2 y mandala ×6, deshacer de 4 pasos, y guardado en PNG. El trazo
**late con cada negra** de la música.

**Candombe grabado** (9 jun) — Ritmo `Candombe 🎧`: un loop real de 8 compases a
131 BPM del dataset CC-BY de Jure & Rocamora, extraído por HTTP Range requests de
un zip de 628 MB y cortado en downbeats anotados.

---

## 1.6 — junio 2026

Candombe de verdad. Ritmo `CANDOMByte` con la clave real **3+3+4+2+4** y
microtiming tomado de los estudios de Jure & Rocamora (palos a −8/−12 ms).
Tambor chico de dos tonos (mano y palo). Indicador de paso en la grilla.

**1.6.1** — El chasquido de la clave estaba mal: `madera/1.mp3` es un clap, no una
clave. Se agrega una categoría virtual `clave` con los tres samples reales, más un
woodblock sintetizado de respaldo. Detectado de oído.

---

## 1.5 y anteriores — mayo 2026

La base: detección de manos con MediaPipe, clasificación geométrica del
cuadrilátero formado por pulgares e índices, drone con 8 notas por forma,
secuenciador de 16 pasos, lock de tempo con dos pinzas, y el banco inicial de
patrones.
