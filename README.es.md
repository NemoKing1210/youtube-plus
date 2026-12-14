# YouTube Plus

<!-- yp:readme -->
<p align="center">

<img src="https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/site/src/assets/favicon.svg" width="72" height="72" alt="YouTube Plus">

</p>

<p align="center">

[![CI](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml)
[![Sitio web](https://img.shields.io/badge/website-nemoking1210.github.io-1f6feb?style=for-the-badge&labelColor=0d1117)](https://nemoking1210.github.io/youtube-plus/)
[![Instalar userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)
[![Licencia: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/LICENSE)
[![Versión](https://img.shields.io/badge/version-0.69.0-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/CHANGELOG.md)

</p>

<p align="center">

[English](https://github.com/NemoKing1210/youtube-plus/blob/main/README.md) · [Русский](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ru.md) · [中文](https://github.com/NemoKing1210/youtube-plus/blob/main/README.zh.md) · **Español** · [Português](https://github.com/NemoKing1210/youtube-plus/blob/main/README.pt.md) · [Deutsch](https://github.com/NemoKing1210/youtube-plus/blob/main/README.de.md) · [Français](https://github.com/NemoKing1210/youtube-plus/blob/main/README.fr.md) · [日本語](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ja.md)

</p>
<!-- /yp:readme -->

Un userscript para [YouTube](https://www.youtube.com) que quita el desorden de la
interfaz y añade algunas mejoras al reproductor — configurado desde un panel de
ajustes que se acopla a la derecha y muestra cada cambio en la página mientras lo
haces.

> **Estado:** `0.69.0`. Limpieza de la interfaz con vista previa en vivo y una
> miniatura de la página por grupo, controles de cuadrícula y de tarjetas de
> vídeo, Apariencia que repinta el propio YouTube, herramientas y atajos del
> reproductor, desplazamiento automático de Shorts, estimaciones de «no me gusta»,
> un panel de comentarios con filtro de spam y traducción, ocho idiomas de
> interfaz y un registro de diagnóstico con migas de pan que solo dura la sesión.

> El `@updateURL` / `@downloadURL` del script apuntan a GitHub `main` — la URL
> de instalación sin procesar de abajo es siempre la compilación más reciente.

## Instalación rápida

1. Instala un gestor de userscripts ([Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) o
   [ScriptCat](https://scriptcat.org/) recomendados).
2. Instálalo desde GitHub (URL sin procesar abajo).

**URL de instalación (GitHub — la más reciente):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js
```

[![Instalar](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)

### Instalar desde URL (panel)

| Gestor | Ruta |
|--------|------|
| Tampermonkey | Panel → **Utilidades** → **Instalar desde URL** |
| Violentmonkey | Panel → **+** → **Instalar desde URL** |
| ScriptCat | **Instalar desde URL** con la URL sin procesar |

### Instalación manual

1. Abre el [`youtube-plus.user.js`](https://github.com/NemoKing1210/youtube-plus/blob/main/youtube-plus.user.js) compilado en este repositorio (o ejecuta `npm run build` tras clonarlo).
2. Copia todo el contenido del archivo.
3. En tu gestor de userscripts, crea un script nuevo y pega el código.
4. Guarda y activa el script.

Abre los ajustes desde el engranaje **YouTube Plus** de la cabecera, desde la fila
**YouTube Plus** del menú lateral de YouTube, desde el comando de menú del gestor
o con `Ctrl+M`.

## Actualizaciones

Los gestores de userscripts compatibles actualizan el script automáticamente
desde el archivo sin procesar de GitHub mediante sus metadatos `@updateURL` /
`@downloadURL` — no hay que reinstalar nada. Cada versión y su fecha se registran
en [CHANGELOG.md](CHANGELOG.md), y la pestaña **Actualizaciones** de los ajustes
enumera los aspectos destacados de cada versión.

Pasos de publicación para mantenedores: consulta [AGENTS.md § Releases](AGENTS.md#releases).

## Capturas

El userscript real funcionando en páginas reales de YouTube.

![Panel de ajustes con la página Interfaz abierta](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/settings-panel.png)

**Ajustes** — una barra acoplada para cada opción, que previsualiza cada cambio en la página mientras lo haces.

| | |
|---|---|
| ![Una página de vídeo repintada con un tema de apariencia verde](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/watch-page.png)<br>**Página de vídeo** — Apariencia repinta YouTube con tu tema, acento y fondo; aquí toda la página funciona con un tema verde | ![Una rejilla de canal con distintivos de visto y fechas de visionado](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/cards.png)<br>**Tarjetas de vídeo** — tus propias columnas de rejilla y un distintivo de verificación con la fecha en cada vídeo terminado |
| ![Panel de comentarios con búsqueda, filtros y marcas de tiempo](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/comments.png)<br>**Comentarios** — carga hasta 1.000 comentarios y luego busca, filtra, salta por marca de tiempo y traduce en el sitio | ![El recuento de «no me gusta» y la barra de valoración bajo un vídeo](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/dislikes.png)<br>**No me gusta** — una estimación opcional de Return YouTube Dislike, junto al recuento de «me gusta» con una barra de proporción |

## Funciones

### Notificaciones

En **General → Notificaciones**, elige izquierda, centro o derecha a lo largo del
borde superior o inferior. El valor por defecto es **Centro abajo**. Cada
notificación tiene un icono de estado, título, mensaje y botón de cierre. Pon la
duración en `0` para mantener las notificaciones visibles hasta cerrarlas. Las
animaciones siguen la preferencia del sistema de movimiento reducido.

### Interfaz

Abre un grupo en **Ajustes → Interfaz** para elegir qué elementos ocultar. Los
cambios se previsualizan en la página mientras los haces; **Guardar** los
conserva y **Cancelar** restaura los ajustes guardados.

- **Cabecera**: la barra superior de cada página. Oculta el botón de menú, el
  logotipo de YouTube, el código de país, el cuadro de búsqueda, la búsqueda por
  voz, el botón del asistente de IA, Crear, las notificaciones o tu foto de
  perfil. El lado izquierdo, el área de búsqueda y el lado derecho tienen cada uno
  un interruptor maestro que oculta todo el bloque.
- **Barra lateral**: el menú en su orden real — **Inicio del menú** (Inicio,
  Shorts, Suscripciones), **Tú** (Historial, Listas de reproducción, Ver más
  tarde, Vídeos que me gustan, Descargas), **Explorar**, **Más de YouTube**
  (YouTube Premium, YouTube Music, YouTube Kids, Tienda) y **Pie de página**.
  Cada grupo tiene un interruptor maestro que oculta todo el bloque, y cada
  entrada conserva el suyo. La fila de YouTube Plus en el menú tiene su propio
  interruptor.
- **Inicio**: estantes de Shorts y tarjetas de Shorts (activados por defecto;
  esta regla es global, así que también oculta los resultados de Shorts en la
  búsqueda), publicaciones, en directo, próximos estrenos, vídeos vistos, mezclas
  y los chips de filtros.
- **Suscripciones**: el estante «Más relevantes» (experimental), vídeos vistos,
  en directo, próximos estrenos y mezclas.
- **Búsqueda**: estantes, vídeos vistos, en directo y resultados próximos.
- **Página de vídeo**: vídeos relacionados, comentarios, chat en directo,
  artículos y productos, el panel de la lista de reproducción, descripción,
  acciones, transcripción, sugerencias de pantalla final, tarjetas de
  información y la superposición de pausa.
- **Columnas de la página de vídeo**: coloca la columna secundaria
  (sugerencias, chat, lista de reproducción) antes del reproductor y los
  comentarios. Desactivado por defecto.
- **Alternadores rápidos en la página de vídeo** (opcionales): botones junto a
  los botones de Me gusta, o bajo el título del vídeo, que muestran u ocultan
  los comentarios y la columna de sugerencias sin abrir los ajustes. Desactivados
  por defecto.
- **No cargar lo oculto**: mientras un bloque está oculto, también se oculta su
  marcador de continuación de YouTube, así que al desplazarse no se pide la
  página siguiente. Medido en la página de vídeo, ocultar ambos bloques eliminó
  todas las peticiones `/next`; la primera página de sugerencias viene dentro del
  documento del vídeo y no se puede ahorrar.
- **Página de canal**: la pestaña Shorts (experimental), publicaciones, el
  tráiler y elementos en directo o próximos.

Pasa el cursor por un interruptor para aislar su efecto: la regla se levanta y sus
objetivos se perfilan en la página. Con la vista previa en vivo, cada edición ya
es visible. Cada grupo también se abre con una miniatura de la parte de la página
que cambia: los elementos ocultos por una regla activada se muestran como
fantasmas, y pasar el cursor por un interruptor los perfila en el ejemplo. La
miniatura se mantiene anclada a la parte superior de su grupo mientras sus
interruptores se desplazan, y los grupos plegables se abren y cierran con
animación; abrir uno cierra el que tuvieras abierto, y el grupo expandido se
marca con un contorno de acento mientras su fondo sigue igual (el movimiento
reducido desactiva la animación). Cada regla de ocultación lleva una descripción
de una línea, y cada grupo de la barra lateral puede ocultarse entero o entrada
por entrada.

#### Diseño

- **Columnas por página** para Inicio, Suscripciones y Canal: `auto`, o de 1 a 8
  columnas fijas. `auto` elige de 1 a 8 columnas según el ancho disponible y
  sigue los cambios de tamaño de la ventana. Configura el número de columnas en
  el grupo de cada página.
- **Ancho de la miniatura** para el modo `auto` (160–640 px, por defecto
  320 px), el **margen** de la rejilla (0–64 px) y el **espacio entre elementos**
  (0–32 px). `auto` ajusta las tarjetas a ese ancho en vez de estirarlas por toda
  la fila.

Usa **Interfaz → Diseño** para la rejilla compartida. El diseño tiene su propio
interruptor, independiente del de ocultación de elementos.

#### Tarjetas de vídeo

Usa **Interfaz → Tarjeta de vídeo** para el aspecto de cada tarjeta de vídeo,
dondequiera que aparezca (Inicio, búsqueda, suscripciones, la barra lateral del
vídeo). Tiene su propio interruptor, así que funciona con la rejilla activada o
desactivada:

- **Ocultar los avatares de canal**, ocultar los **metadatos** de
  visualizaciones/fecha, o mostrar los **títulos completos** de los vídeos en
  lugar de truncarlos.
- **Vista previa al pasar el cursor**: **Permitir** deja la vista previa de
  YouTube tal cual, **Reproducir sin sonido** mantiene la vista previa en
  movimiento pero la silencia (el reproductor principal nunca se toca), y
  **Ocultar** la quita mientras la miniatura sigue siendo clicable.
- **Adornos de la miniatura** (su propio grupo): ocultar el **botón «…»**,
  ocultar los **botones al pasar el cursor** (Ver más tarde, Añadir a la cola),
  usar **esquinas rectas**, **desenfocar cada miniatura** de 0 a 20 px y
  sustituir las **miniaturas animadas** por su imagen fija (experimental —
  YouTube cambia la fuente en el sitio y el interruptor reacciona a ese cambio).
- **Vídeos vistos**: el marcador de reanudación de YouTube (un vídeo reproducido
  a medias) recibe un **distintivo** de verificación, una miniatura
  **oscurecida**, una tarjeta **atenuada**, una tarjeta en **blanco y negro**,
  una miniatura **desenfocada** con su propio radio (1–24 px), o la tarjeta se
  **plega en una tira etiquetada** o se **oculta** por completo. El oscurecido y
  la atenuación toman una intensidad del 15 % al 90 %; al pasar el cursor y al
  enfocar con el teclado se restaura la tarjeta, incluido el desenfoque y la
  tira. Ocultar usa `display: none`, así que en la rejilla de Inicio el hueco
  plegado queda vacío; la tira es la opción recomendada para un feed más
  ordenado. Los vídeos no vistos nunca se marcan, porque YouTube no expone un
  indicador fiable de «visto por completo».
- **Recordar vídeos terminados** (opcional): YouTube solo marca un vídeo que
  detuviste a medias, así que un vídeo visto hasta el final nunca se marca. Con
  esto activado, el script guarda una lista de vídeos terminados en este
  dispositivo —escrita cuando un vídeo termina o llega al 90 %— y se le aplican
  los mismos estilos de distintivo/oscurecido/atenuado/blanco y negro/desenfoque/
  plegado/ocultación y las reglas **Ocultar vistos**. **Mostrar cuándo se vio**
  añade la fecha guardada a la miniatura. La pestaña **Caché** muestra cuántos
  vídeos se recuerdan y borra el historial; las entradas caducan a los 180 días,
  la lista se limita a 5000 identificadores y permanece en este dispositivo (no
  forma parte de la copia de seguridad de los ajustes).
- **Marcar visto a mano** (opcional): un botón de marca en las tarjetas y filas
  de listas marca o desmarca un vídeo sin reproducirlo. Escribe el mismo
  historial local, así que los estilos de visto, la regla **Ocultar vistos** y
  el filtro de listas reaccionan al instante; funciona con **Recordar los
  vídeos terminados** desactivado y no aparece en anuncios, Shorts ni directos.

El bloque se abre con una miniatura que sigue tus ediciones, y al pasar el cursor
por un interruptor se perfila en el ejemplo la parte que cambia.

#### Apariencia

**Ajustes → Apariencia** da estilo al propio YouTube Plus y repinta el propio
YouTube con la misma paleta — no hay un interruptor aparte para el sitio. La
sección tiene su propio interruptor y se abre con una miniatura en vivo del panel
de ajustes:

- **Tema**: **Auto** sigue el tema claro u oscuro de YouTube, o fija la interfaz
  del script en **Claro** u **Oscuro**.
- **Color de acento**: nueve preajustes — rojo, naranja, amarillo, verde,
  turquesa, azul, violeta, rosa y pizarra — o cualquier color mediante el
  selector o un valor hexadecimal. El acento impulsa botones, campos, la barra
  lateral de ajustes, menús desplegables, interruptores y resaltados, y los
  controles toman sus tintes y bordes suaves en lugar de un lavado plano; la
  cápsula de búsqueda de la cabecera lo toma como un solo contorno, y al
  enfocarla el borde se aclara con un anillo suave. El valor por defecto mantiene
  el rojo de YouTube.
- **Fondo**: conservar la superficie del tema, **teñirla** con el acento, o
  elegir un color **personalizado**.
- **Fuente**: la pila por defecto, la fuente del sistema, una pila serif o
  monoespaciada, o una familia de fuentes personalizada. **Usar también en
  YouTube** la aplica a la página y aparece cuando se elige una fuente distinta
  de la predeterminada.
- **Efectos**: **Cristal** desenfoca el panel, las notificaciones y los diálogos
  tras una superficie translúcida; **Reducir el movimiento** elimina las
  animaciones del script y el desplazamiento suave.
- **Noche**: oscurece toda la página (0–80 %) y añade un **filtro de luz azul**
  cálido (0–80 %). Ambos son superposiciones de clic a través, así que la
  cabecera, el reproductor y el panel siguen funcionando; aplícalos siempre,
  **cuando la página es oscura**, o **según un horario** entre dos horas (una
  ventana como de 22:00 a 07:00 cruza la medianoche). La superposición se vuelve
  a comprobar cada minuto y al volver a la pestaña, y el interruptor la apaga por
  completo.

Con Apariencia activada, las superficies, el texto, los iconos y los colores de
llamada a la acción de YouTube siguen el tema, el acento y el fondo elegidos, y
su menú, menús desplegables, botones y campos toman tintes de acento. Desactivar
la sección restaura YouTube como estaba.

El texto, los bordes y los controles se derivan de la superficie real, así que un
fondo claro personalizado sigue siendo legible y los controles nativos siguen su
esquema de color. Cada opción tiene una descripción de una línea, y al pasar el
cursor se resalta la parte de la miniatura que cambia.

### Feed

Reordena las tarjetas ya cargadas en Inicio, Suscripciones y la pestaña
Vídeos de un canal —más largas, más cortas o más vistas primero— con el
selector sobre la cuadrícula o en **Ajustes → Interfaz → Feed**. Los anuncios,
las tarjetas fijadas y los lotes nuevos conservan su sitio; no se descarga nada
y el orden de YouTube vuelve al desactivar la ordenación.

Los filtros sobre la misma cuadrícula ocultan o atenúan Shorts, directos y
próximos estrenos, tarjetas en un rango de duración elegido o tarjetas sin
duración, y también se aplican a los resultados de búsqueda.

Las herramientas del feed están desactivadas de forma predeterminada: activa
**Herramientas del feed** en **Ajustes → Interfaz → Feed** para usar la
ordenación y los filtros.

### Listas de reproducción

Una barra de filtros sobre cualquier lista —incluida Ver más tarde— y sobre la
cola de la página de reproducción acota los elementos ya cargados por título,
estado de visualización y duración, con un contador «N de M mostrados». Los
vídeos vistos en parte cuentan como no vistos; solo la marca del 90 % o el
historial local cuentan como terminados. Nada se reordena, se elimina ni se
escribe de vuelta, y las mezclas no tienen barra.

La barra también puede mostrar el número de elementos cargados y la duración
total, y un botón opcional quita los elementos terminados mediante el menú de
YouTube tras una confirmación que indica la cantidad exacta.

Una selección múltiple opcional añade una casilla a cada fila y una barra fija
con la cantidad, la duración total, Limpiar, Invertir, Quitar y Añadir a la cola.
Shift+clic selecciona un rango, Espacio alterna la casilla enfocada y Escape
limpia. Ambas acciones pulsan por turnos el menú propio de YouTube de cada fila;
la retirada se confirma con la cantidad, y una navegación, un cambio de ajustes o
una fila fallida detienen la ejecución e informan del resultado parcial. Las
mezclas no tienen casillas.

### Carpetas de listas

Las carpetas de la guía izquierda agrupan tus listas sin modificarlas: crea,
cambia el nombre y elimina carpetas en **Ajustes → Grupos**, y luego elige una
carpeta para cada lista que muestren la guía o la página de listas. Una carpeta
se abre en enlaces normales, recuerda su estado plegado y se muestra aunque tenga
una sola lista. Un interruptor opcional marca las filas nativas que pertenecen a
una carpeta y las oculta con CSS, así que las filas siguen en la página; una
lista que YouTube ya no devuelve se etiqueta como **No disponible** hasta que la
quites.

### Canales

En **youtube.com/feed/channels**, una barra sobre la lista exporta los canales a
los que estás suscrito — nombre, handle, URL, id del canal y número de
suscriptores — como un archivo CSV o JSON. **Exportar** pulsa la continuación
propia de YouTube hasta completar la lista, muestra la cantidad cargada y un
botón Detener, y se detiene en el límite elegido (100–5000, 5000 por defecto) en
**Ajustes → Copia de seguridad**. El archivo se escribe localmente; no se sube
nada ni se cambia ninguna suscripción.

**Actividad de los canales** (desactivada por defecto) marca cada tarjeta como
**activa**, **inactiva** o **desconocida** a partir del RSS público del canal y
permite filtrar la lista por ese estado. El umbral predeterminado es de 180 días.
**Darse de baja de los inactivos** actúa solo sobre canales inactivos con id
conocido, confirma la cantidad y pulsa el menú de cada tarjeta; los canales
desconocidos nunca se tocan. Las peticiones son anónimas y solo llevan ids o
handles públicos.

**Notificaciones de nuevas subidas** (desactivadas por defecto) comprueban los
canales elegidos cada 15–120 minutos mientras una pestaña de YouTube está abierta
y visible, guardan el vídeo más reciente de cada canal y muestran una notificación
de escritorio por subida nueva. La primera comprobación solo recuerda los vídeos
actuales, las horas tranquilas ocultan el mensaje sin perder el estado y el límite
por comprobación deja el resto para después. Añade el permiso
`GM_notification`; sin él, el mensaje aparece como aviso en la página. Las
peticiones son las mismas llamadas RSS anónimas.

### Grupos de suscripciones

**Ajustes → Grupos** organiza los canales a los que estás suscrito en grupos con
nombre y color; un canal puede estar en varios. En
**youtube.com/feed/subscriptions**, un selector sobre el feed deja solo las
tarjetas del grupo elegido, indica cuántas se muestran y avisa cuando el grupo no
tiene subidas cargadas; **Todos** restaura el feed. Un botón de cuadrícula en
cada tarjeta abre los mismos grupos, así que puedes asignar un canal sin salir de
la página. Los grupos se guardan en este dispositivo, viajan en la copia de
seguridad y nunca salen de ella.

**Feed de grupos** (desactivado por defecto) carga las últimas subidas públicas
de los canales de un grupo desde el RSS de YouTube en **Ajustes → Organizar**, de
un grupo a la vez. Hace falta un clic, las peticiones son anónimas y solo llevan
ids o nombres públicos de canales, y los resultados se cachean el tiempo
configurado. RSS devuelve las últimas 15 subidas por canal y no incluye
reproducciones.

### Reproductor

- **Calidad preferida** hasta 4320p (8K), limitada por lo que ofrece YouTube; se
  aplica una vez, se verifica una vez y se reintenta como máximo una vez
- **Volumen**: un volumen objetivo opcional. Con **Recordar volumen** activado se
  restaura el último volumen que fijaste a mano; hasta entonces (y siempre con la
  memoria desactivada) se aplica el porcentaje configurado
- **Repetir** el vídeo actual
- **Velocidad predeterminada** (0,25×–2×) aplicada al iniciar un vídeo
- **Recordar posición** (opcional): reanuda donde lo dejaste, de 10 a 15 s antes
  del final
- **Botón de imagen en imagen** en los controles del reproductor
- **Botón de captura**: captura el fotograma actual como PNG con el nombre del
  vídeo y su posición (`youtube-<id>-0105.png`). Guárdalo como archivo o cópialo
  al portapapeles; no se sube nada. La captura es local, así que un fotograma que
  el navegador no deja leer (un anuncio, un flujo de otro origen) muestra una
  notificación y deja el reproductor funcionando
- **Botones extra del reproductor**: retroceder o avanzar 10 segundos, cambiar la
  velocidad en pasos de 0,25×, copiar el enlace en el segundo actual o solo el ID
  del vídeo y —desactivado por defecto— copiar la transcripción (Mayús-clic
  descarga el mismo TXT que exporta Comment Kit). Cada botón tiene su propio
  interruptor. **Estadísticas para curiosos** es experimental y está desactivado
  por defecto: abre el propio elemento de menú de YouTube cuando el reproductor
  lo tiene y se oculta cuando no
- **Filtro de imagen**: preajustes (**Vívido**, **Cine**, **Cálido**, **Frío**) o
  **Personalizado** con controles de brillo, contraste, saturación y tono. El
  filtro llega solo al vídeo en reproducción, así que las miniaturas, las vistas
  previas, los subtítulos y los controles conservan sus colores, y un anuncio
  nunca se tiñe
- **Modo cine en cada vídeo** (opcional): abre cada vídeo en modo cine
  exactamente una vez. Se respeta que salgas del modo cine por ti mismo en ese
  vídeo
- **Atenuación de cine** (opcional): atenúa los vídeos relacionados y los
  comentarios alrededor del reproductor, opcionalmente solo mientras el vídeo se
  reproduce. La pantalla completa siempre gana, y las páginas que no son de vídeo
  nunca se atenúan
- **Botón de llenar la ventana**: estira el reproductor sobre la ventana del
  navegador sin la pantalla completa del navegador. Púlsalo otra vez, sal de la
  página o entra en pantalla completa y vuelve el diseño normal
- **Atajos de teclado**: vincula cualquier acción del reproductor —
  reproducir/pausar, saltar, velocidad, volumen, vídeo anterior/siguiente,
  pantalla completa, cine, PiP, repetir, subtítulos, me gusta/no me gusta,
  copiar el enlace o el ID del vídeo y capturas — a tus propias teclas. Los
  valores por defecto conservan `Alt+P` para PiP y `[` / `]` para la velocidad;
  todo lo demás empieza sin vincular para no arrebatar ningún atajo nativo de
  YouTube. Haz clic en un campo y pulsa una tecla para vincularla, Retroceso para
  desvincular, y usa **Restablecer valores** para volver al mapa original. Un
  acorde compartido se señala bajo la lista, y las combinaciones Ctrl/⌘
  pertenecen al navegador, así que se rechazan en lugar de no hacer nada en
  silencio.

La velocidad se aplica una vez por vídeo: una velocidad que elijas a mano no se
sobreescribe hasta el siguiente vídeo. La pestaña Reproductor se abre con un
ejemplo en vivo del reproductor que sigue los valores que eliges; cada opción
tiene una descripción de una línea, y al pasar el cursor se resalta la parte del
ejemplo que cambia.

### Shorts

Activa la función en **Ajustes → Interfaz → Shorts** para pasar al siguiente
Short automáticamente.
**Desplazamiento automático** pausa un Short terminado y muestra un anillo de
cuenta atrás rojo alrededor del botón de repetición. Pulsa el botón para empezar
de nuevo, o espera al siguiente Short.
**Saltar vídeos largos** avanza cuando el Short actual supera la duración
configurada. Ambos interruptores comparten un retraso de 0 a 10 segundos, con un
valor por defecto de 5 segundos. Un retraso de 0 avanza de inmediato. La función
empieza desactivada.

### No me gusta

Activa **No me gusta** en Ajustes para mostrar estimaciones de [Return YouTube
Dislike](https://returnyoutubedislike.com) en las páginas de vídeo y en Shorts.
Puedes elegir un formato de número y personalizar la barra de proporción y la
información sobre herramientas en las páginas de vídeo.
En Shorts, la estimación aparece bajo el control nativo de «no me gusta». Cuando
ese control no está presente, un icono de solo lectura y un recuento ocupan su
propio espacio bajo «Me gusta» y heredan el aspecto de los controles adyacentes
de Shorts.
La función empieza desactivada. Cuando se activa, envía el ID del vídeo actual a
`returnyoutubedislikeapi.com` y guarda los resultados en caché para la sesión
actual.
La pestaña No me gusta se abre con un ejemplo en vivo de la fila de valoración y
la información sobre herramientas; cada opción tiene una descripción de una línea,
y al pasar el cursor se resalta la parte que cambia.

### Comentarios

Activa **Comentarios** en Ajustes y luego abre el panel con el botón junto al
control de orden de comentarios de YouTube cuando la cabecera esté disponible.
Usa **Buscar** para filtrar y ordenar los comentarios cargados. **Resultados por página** en **Ajustes → Comentarios** define cuántas filas muestran a la vez Buscar, Cronología y Transcripción; 0, el valor predeterminado, mantiene toda la lista en una página. El cuadro de búsqueda coincide con el texto del comentario y el apodo del autor. En una página de
vídeo, **Cronología** agrupa los comentarios por marca de tiempo. Selecciona una
marca de tiempo para saltar allí, o usa **Desplazamiento automático** para seguir
la reproducción. El desplazamiento manual o la paginación pausan el seguimiento
hasta que vuelvas a activar el desplazamiento automático. Por defecto, un
comentario de la cronología se abre cuando la reproducción alcanza su marca de
tiempo. Selecciona **Mostrar comentario** para revelarlo antes, o desactiva este
comportamiento en **Ajustes → Comentarios**. La búsqueda pone **Filtros** y
**Acciones** bajo el campo de búsqueda. Filtros, Acciones, Descargar y el botón de
tres puntos abren menús sobre la lista. La búsqueda y la cronología muestran el
avatar de YouTube del autor cuando está disponible. Los comentarios con una imagen o GIF adjunto muestran una miniatura bajo el
texto; selecciónala para abrir la imagen completa. Las marcas de tiempo de un comentario se resaltan y son clicables: selecciona una para saltar a ese punto o mantenla pulsada para previsualizar desde ese momento hasta que sueltes el ratón.
Usa el recuento de respuestas bajo un comentario para expandir su hilo y cargar
más respuestas. Mientras se cargan las respuestas, el hilo muestra una fila de
marcador brillante por cada respuesta en camino (hasta ocho), y una vez que un
hilo está completamente cargado, el recuento coincide con las respuestas que
realmente muestra.
La cabecera muestra el número de comentarios cargados y ofrece controles de
actualización y de ajustes. **Cargar más** pide más comentarios a YouTube.
**Ajustes → Comentarios → Origen de comentarios** elige de dónde vienen: **Automático**
usa la API de comentarios de YouTube y recurre a la lista de la página si falla;
**Lista de la página** desplaza y lee la página como antes; **API de YouTube**
siempre usa la API.

El panel sigue la altura del reproductor por defecto. Arrastra su asa de tamaño o
elige una altura en **Ajustes → Comentarios**. Haz doble clic en el asa o pulsa
Intro mientras está enfocada para volver al tamaño automático. El botón de
anclaje de la parte inferior derecha ancla el panel a la altura del reproductor y
oculta el asa de tamaño; desancla para restaurar el comportamiento de altura
anterior. El estado fijado se recuerda. Los mismos ajustes te permiten elegir la
pestaña de apertura y **Abrir por defecto**, que está activado en una instalación
nueva. Cerrar el panel desactiva esa opción, abrirlo la vuelve a activar, y la
elección se recuerda.
El panel de comentarios tiene su propio ajuste de **Tema**: **Igual que YouTube** sigue la página, mientras que **Claro** u **Oscuro** repinta el panel, las tarjetas del reproductor y las vistas previas de la barra de progreso aunque YouTube use el otro tema. **Escape** cierra el panel.
El panel y su botón de apertura se mantienen fuera de la pantalla completa,
incluida la pantalla completa de ventana con F11, y vuelven cuando esta termina.

Al abrirse, el panel carga comentarios por lotes hasta llegar a 1.000 o hasta que
YouTube no tenga más que ofrecer. La carga mantiene la página y el panel en su
sitio.
Mientras un lote está en camino, la lista muestra filas de marcador brillantes;
los comentarios nuevos aparecen con un fundido, y las filas ya en pantalla
conservan su posición en lugar de volver a renderizarse.
Puedes detener la carga desde el panel y cambiar el objetivo en los ajustes.
Ponlo en 0 para la carga manual. El panel mantiene su estado abierto o cerrado al
pasar a otro vídeo y al recargar la página. El botón Comentarios es un abridor de
la página de vídeo; las páginas de canal nunca lo muestran, y las retransmisiones
en directo mantienen tanto el botón como el panel fuera de la página porque su
conversación vive en el chat.

En **Ajustes → Comentarios → Comentarios en el reproductor**, activa o desactiva
las tarjetas automáticas de comentarios o ajusta su posición, duración de
visualización, número máximo, opacidad y animación. Las tarjetas aparecen cuando
la reproducción alcanza la marca de tiempo de un comentario y muestran el avatar
del autor y el recuento de «me gusta» de YouTube. Por defecto, pueden aparecer
hasta dos tarjetas en la esquina superior derecha, cada una durante cinco segundos
de tiempo de vídeo. Un interruptor controla las tarjetas tanto en ventana como en
pantalla completa; **Ocultar tarjetas en pantalla completa** las desactiva solo
allí y está desactivado por defecto. La opacidad se aplica mientras no estás
señalando las tarjetas; pasar el cursor o enfocar una tarjeta la hace totalmente
opaca. **Mantener tarjetas al pasar el cursor** deja una tarjeta en pantalla
mientras el puntero o el foco del teclado descansa sobre ella, incluso después de
que haya pasado su tiempo, para que puedas terminar de leerla.
**Mínimo de «me gusta» en las tarjetas** oculta las tarjetas de comentarios por
debajo del recuento de «me gusta» elegido solo en la superposición del
reproductor; 0 conserva todos los comentarios. **Comentarios por marca de tiempo** limita cuántos comentarios de una misma
marca de tiempo aparecen en la pestaña Cronología, las tarjetas del reproductor y
las vistas previas de la barra; **Orden en una marca de tiempo** elige su orden.
Por defecto se muestran dos comentarios, primero los más votados, y 0 los muestra
todos.

**Destacar los «me gusta» populares** tiñe el recuento de «me gusta» de un
comentario con el color de acento en proporción a su popularidad entre los
comentarios cargados, para que los comentarios más populares destaquen de un
vistazo. El acento aparece en los resultados de búsqueda, la cronología, las
filas de respuestas, la vista previa de la barra de progreso y las tarjetas del
reproductor.

Cada control de la pestaña Comentarios lleva una descripción de una línea de su
efecto. Una vista previa en vivo en la parte superior de la pestaña muestra el
panel y las tarjetas del reproductor tal como se verán; al pasar el cursor o
enfocar un ajuste se resalta la parte de la vista previa que cambia, y la vista
previa sigue cada valor mientras lo editas.

El mapa de calor de la barra de progreso es opcional. Sus marcadores se sitúan en
la barra de progreso del vídeo. **Máximo de marcadores en la barra de progreso**
limita cuántos aparecen y fusiona los comentarios cercanos en los marcadores
restantes; 0 los ajusta al ancho de la barra. Pasa el cursor por un marcador o
enfócalo con el teclado para previsualizar los comentarios. Selecciónalo para
saltar a su primera marca de tiempo.
La pestaña **Transcripción** funciona con el contenido que YouTube ha cargado en
la página.
Exporta los resultados disponibles como CSV, JSON o TXT. Importa CSV como UTF-8
con separador de coma en Excel o LibreOffice.

La función Comentarios empieza desactivada. Procesa el contenido localmente y
guarda una caché opcional de corta duración de los comentarios. Los controles de
respuestas usan la propia paginación de YouTube. YouTube decide qué
transcripciones y comentarios están disponibles para el panel.

### Filtro de comentarios

Activa **Filtro de comentarios** en Ajustes para ocultar, desenfocar o marcar los
comentarios que parecen spam. La función empieza desactivada, y no se oculta nada
hasta que la activas.

Las reglas integradas puntúan el nombre visible del comentarista — apodos que
parecen dominios, palabras de spam transliteradas, sufijos numéricos y señales
similares — y, opcionalmente, el texto del comentario. Cada regla tiene un peso y
su propio interruptor. Los pesos de las reglas coincidentes se suman, y un
comentario solo se filtra a partir del **Umbral de puntuación** (4 por defecto),
así que una única regla coincidente de bajo peso — por ejemplo, un apodo con tres
guiones bajos — nunca oculta a un usuario normal. Las reglas de texto están
desactivadas por defecto.

Añade tus propias reglas en **Reglas personalizadas**: coincidir con el autor, el
texto o ambos, por subcadena, palabra completa, valor exacto o expresión regular,
con un nombre y un peso opcionales. Los patrones no válidos, vacíos y demasiado
complejos se marcan en el sitio y nunca se ejecutan. Los autores listados en
**Autores permitidos**, uno por línea, nunca se filtran sea cual sea la
puntuación; la coincidencia ignora mayúsculas, espacios extra y un `@` inicial.

Una acción se aplica a ambas superficies. **Ocultar** quita el comentario y ofrece
**Mostrar**, además de un interruptor **Mostrar filtrados** y un recuento de
filtrados en el panel.
**Desenfocar** mantiene el comentario en su sitio y lo revela al pasar el cursor
o al enfocar con el teclado.
**Marcar** lo mantiene con un distintivo de porcentaje en YouTube y un chip en el
panel. Cada fila filtrada del panel ofrece **Permitir autor**, y un comentario
nativo oculto ofrece **Permitir este autor**; una autorización hecha mientras los
ajustes están abiertos se conserva al guardar. El propietario del vídeo y los
autores verificados están exentos por defecto, y **Mostrar el distintivo de
puntuación** añade el porcentaje también a los avisos nativos de Ocultar y
Desenfocar; el chip de puntuación de una fila del panel siempre se muestra.

**Probar una regla** evalúa los ajustes en borrador mientras escribes un nombre de
autor y un texto de comentario, con una opción para tratar al autor como
propietario del canal o verificado. Muestra la puntuación, el umbral, cada regla
coincidente con su peso y cualquier exención, y funciona mientras el filtro está
desactivado.

El filtro se aplica a la propia sección de comentarios de YouTube, incluidos los
comentarios de las publicaciones de canal, y dentro de la Búsqueda y la
Cronología del panel de comentarios; cada superficie tiene su propio interruptor.
Un comentario principal oculto se lleva sus respuestas consigo, y las respuestas
filtradas bajo un principal visible se cuentan en el hilo. El filtrado del panel
ocurre al renderizar, así que las ediciones de reglas se aplican a los comentarios
ya cargados y nunca reescriben la caché local.

### Traducción

Activa **Traducción** en Ajustes para tener un botón **Traducir** en la
descripción del vídeo, en los comentarios de YouTube y en las filas del panel de
comentarios. En YouTube el botón está en la esquina superior derecha de un
comentario, junto a su menú de tres puntos, y bajo la descripción junto a los
propios controles de YouTube; en el panel de comentarios cada fila lo muestra en
el extremo derecho, junto al menú de la fila. El control de traducción de YouTube
se oculta mientras el nuestro está disponible. La función empieza activada y usa
Google Translate, que no necesita cuenta ni clave.

Un clic muestra la traducción bajo el texto original. Pulsa el botón otra vez para
ocultarla, usa el icono de copiar para copiar el resultado, o **Reintentar**
cuando el proveedor falla. Elige **En lugar del original** en **Mostrar
traducción** para ocultar el texto de origen mientras la traducción está abierta:
solo se oculta, nunca se elimina, y vuelve cuando cierras la traducción. Con
**Cuándo traducir → Automáticamente**, los comentarios visibles y la descripción
se traducen sin un clic, de dos en dos peticiones, y una petición automática
fallida se reintenta al cabo de un minuto.

**Traducir a** sigue el idioma de la interfaz por defecto y se aplica a todas las
superficies. **Traducir solo estos idiomas** y **No traducir nunca estos idiomas**
saltan el trabajo según el idioma que detecta el proveedor; un comentario que ya
está en el idioma de destino se queda como está y no recibe traducción. Un
comentario en un idioma omitido muestra un breve aviso en lugar de una
traducción. **Ocultar los mensajes de error** mantiene en silencio los fallos del
proveedor; el botón Traducir sigue disponible para reintentar.

Las traducciones se guardan en caché 24 horas por defecto, así que volver a un
vídeo o desplazarse de vuelta a un comentario es instantáneo. La pestaña **Caché**
muestra cuánto espacio usa la caché de traducciones junto al historial de vídeos
vistos, y borra cualquiera de los dos por separado o ambos juntos; 0 horas
desactiva la caché. Google Translate se usa sin clave; DeepL, Microsoft
Translator, OpenAI, Yandex Translate y un LibreTranslate autoalojado están
disponibles con tus propias credenciales, que se quedan en este navegador. El
texto se envía al proveedor seleccionado solo cuando traduces o se ejecuta el modo
automático; los ajustes, la caché y los filtros de idioma se quedan en local.

### Selectores CSS personalizados

Añade tus propios selectores CSS en la pestaña Interfaz para ocultar elementos
extra. Cada entrada se convierte en `selector { display: none !important }` en la
hoja de estilos generada. Para evitar que un selector pegado se salga de esa regla,
la entrada se limita a 300 caracteres y 50 entradas; los selectores que contienen
`{`, `}`, `;`, `@`, un salto de línea, una barra invertida o un delimitador de
comentario CSS (`/*`, `*/`) se rechazan, igual que las entradas vacías y
duplicadas.

### Registro

La pestaña **Registro** de Ajustes es un diario de diagnóstico solo para la
sesión actual: niveles de captura de **Desactivado** a **Depuración** (por
defecto **Advertencias**), una lista en vivo con filtros por nivel y área,
búsqueda, pausa, contadores por nivel, detalles y pila desplegables, copia de lo
filtrado o de todo, descarga como texto o JSON y borrado. El búfer guarda 1000
entradas por defecto (100–5000), no sobrevive a una recarga y no sale de este
navegador: no se registran cuerpos de petición, cabeceras, cookies, texto de
comentarios ni nombres de autores. Las migas de pan cubren el arranque, la
navegación, los cambios de ajustes, el inicio de funciones, las peticiones HTTP,
el tema y las acciones de la interfaz, y cada entrada lleva un área (`core`,
`interface`, `http`, `commentKit`, …) y el código `YP-####` en los errores.

## Ajustes

Guardados por el gestor de userscripts (almacenamiento GM) bajo `yp_settings_v1`;
cada opción de abajo vive en el esquema de la función, así que un blob de ajustes
antiguo se migra y normaliza al cargar.

- Abre los ajustes desde el engranaje de la cabecera, desde la fila **YouTube
  Plus** del menú expandido, desde el menú del gestor de userscripts, o con
  `Ctrl+M`. El engranaje, la fila del menú y el atajo alternan el panel.
- El panel se acopla a la derecha y empuja la página a un lado en lugar de
  cubrirla, así que cada cambio es visible mientras lo haces. La página sigue
  desplazándose y usable; el panel no es modal.
- Cada edición se previsualiza en la página de inmediato. **Guardar** la conserva
  y cierra; **Cancelar**, el botón de cierre, `Escape`, el engranaje, la fila del
  menú y `Ctrl+M` restauran los ajustes guardados. **Restablecer** previsualiza
  los valores por defecto sin guardarlos.
- Arrastra el borde izquierdo del panel, o enfócalo y usa
  Izquierda/Derecha/Inicio/Fin, para ajustar su tamaño entre 340 y 800 px. Se abre
  a 640 px, y el ancho se recuerda entre sesiones. Por debajo de 400 px la barra
  de pestañas se pliega en iconos. En una ventana del ancho de un teléfono
  (menos de 720 px) el panel ocupa todo el ancho, y tu ancho recordado vuelve
  cuando la ventana crece.
- El panel se reabre en la pestaña que usaste por última vez, incluso tras
  recargar. Abrirlo desde el panel de comentarios sigue yendo directo a la
  pestaña Comentarios.
- Con el estilo de YouTube en temas claros y oscuros, con una barra de pestañas
  vertical y un marcador activo deslizante. Navega por las pestañas con las
  flechas o enfoca la búsqueda con `/`. Cada fila de ajustes se ilumina con un
  lavado de acento suave al pasar el cursor, en todas las pestañas.
- Busca en todos los ajustes y descripciones de tarjetas, incluidas las pestañas
  que no has abierto; un resultado vacío muestra una pista y un **Borrar búsqueda**
  con un clic
- La pestaña General se abre con un ejemplo en vivo de la entrada de ajustes, la
  pista de `Ctrl+M` y una notificación en la esquina elegida. También muestra el
  idioma en borrador, para que veas el idioma de la interfaz antes de guardar.
- **Canales → Pestaña de destino** abre un enlace de canal en la pestaña que
  elijas — Vídeos, Shorts, Listas de reproducción, En directo, Comunidad o
  Información — en lugar del Inicio de YouTube. Todas las raíces de canal
  funcionan (`/@handle`, `/channel/ID`, `/c/name`, `/user/name`, incluido un
  `/featured` final), y se conservan la consulta y el hash. La redirección usa
  `replace`, así que Atrás no rebota a través de ella; las pestañas, las páginas
  en directo, los vídeos y la búsqueda no se tocan. **Predeterminado** conserva el
  comportamiento de YouTube.
- La pestaña Apariencia da estilo al panel y a toda la página: tema, acento,
  fondo, fuente y efectos, con vista previa en una miniatura mientras editas.
- La pestaña Traducción configura el proveedor, el idioma de destino, la
  traducción manual o automática, dónde aparece el resultado y qué superficies
  reciben un botón; también previsualiza un comentario traducido.
- La pestaña Caché reúne lo que el script guarda en este dispositivo: la caché de
  traducciones y el historial de vídeos vistos comparten un medidor, con un color
  y un valor para cada entidad, y se pueden configurar, borrar de uno en uno o
  borrar juntos.
- Pestaña Copia de seguridad: un resumen de lo que contiene una copia, descarga o
  copia los ajustes **guardados** como JSON —nunca el borrador previsualizado— y
  luego restaura desde un archivo arrastrado o texto pegado, que se valida antes
  de aplicar nada; un restablecimiento protegido devuelve todos los valores por
  defecto
- La pestaña Registro es un registro de diagnóstico solo de la sesión: elige el
  nivel de captura, sigue la lista en vivo con filtros por nivel y área y
  búsqueda, abre una entrada para ver sus detalles y su pila, copia lo filtrado
  o todo el registro, descárgalo como texto o JSON y bórralo. El búfer guarda
  1000 entradas y queda vacío tras recargar.
- Pestaña Actualizaciones: los aspectos destacados de cada versión, primero los
  más recientes, con el registro completo a un clic. Un punto en la pestaña marca
  una versión que aún no has abierto
- Pestaña Acerca de: una introducción guiada — versión, autor y enlaces al
  repositorio, las seis áreas de funciones, licencia, idiomas de la interfaz, una
  nota de privacidad y el registro de cambios completo
- Inglés, ruso, chino, español, portugués, alemán, francés y japonés

## Desarrollo

```bash
npm install
npm test             # pruebas unitarias de node:test
npm run build        # paquete de producción → dist/ + copia en la raíz del repositorio
npm run ci           # comprobación de i18n + compilación + verificación de artefactos
```

Arquitectura y recetas de funciones: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Bucle de desarrollo y verificación de selectores:
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Contribuir

Las contribuciones son bienvenidas. Lee [CONTRIBUTING.md](CONTRIBUTING.md) para
la configuración, las convenciones y la lista de comprobación de las pull
requests; la lista de tareas está en [TODO.md](TODO.md).

## Seguridad

Informa de las vulnerabilidades de forma privada — consulta
[SECURITY.md](SECURITY.md). No abras una incidencia pública para un problema de
seguridad.

## Más scripts Plus

El mismo enfoque —un panel de ajustes y el mismo aspecto— para otros sitios.

| Script | Qué hace | Instalar |
| --- | --- | --- |
| [Steam Plus](https://github.com/NemoKing1210/steam-plus) | Traducción y un panel de ajustes para la tienda y la comunidad de Steam. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/steam-plus/main/steam-plus.user.js) |
| [X Plus](https://github.com/NemoKing1210/x-plus) | Traducción, descarga de medios y limpieza de la interfaz para X. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/x-plus/main/x-plus.user.js) |
| [GitHub Plus](https://github.com/NemoKing1210/github-plus) | Un panel de ajustes y una galería a pantalla completa para imágenes en Markdown renderizado. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/github-plus/main/github-plus.user.js) |
| [Letterboxd Plus](https://github.com/NemoKing1210/letterboxd-plus) | Valoraciones de películas externas y mejoras de interfaz. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/letterboxd-plus/main/letterboxd-plus.user.js) |
| [Backloggd Plus](https://github.com/NemoKing1210/backloggd-plus) | Información extra de juegos y una interfaz más rica. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js) |

## Licencia

[MIT](LICENSE).

Un proyecto independiente, sin relación con YouTube ni con Google.
