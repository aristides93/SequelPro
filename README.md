# Lector de Guitar Pro

Visor y reproductor de archivos Guitar Pro (`.gp`, `.gp3`, `.gp4`, `.gp5`, `.gpx`) para el navegador, construido sobre [alphaTab](https://www.alphatab.net/). Permite cambiar de pista, tono, tempo y velocidad de reproducción, hacer loop de un fragmento, ver el diapasón con las notas y escalas, y abrir canciones desde una biblioteca propia alojada en GitHub.

Se publica como sitio estático en **https://aristides93.github.io/SequelPro/**.

## Estructura del proyecto

```
index.html                     Página principal (shell): head, marcado y <link>/<script> a todo lo demás
src/
  styles/                       CSS, una hoja por zona de la interfaz
    base.css                      reset, variables y tipografía (Figtree)
    toolbar.css                   barra superior, menú de pistas, lista de velocidad
    library.css                   ventana de la Biblioteca
    sheet.css                     partitura, botón de Loop, estado vacío, aviso flotante
    fretboard.css                 diapasón y escalas
    settings-panel.css            panel de configuración
    responsive.css                teclas/tooltips y pantallas pequeñas
  scripts/                      JS de la aplicación (scripts clásicos, mismo orden de carga que antes)
    core/                          estado compartido ($, el, S), aviso flotante, wake lock
    engine/                        arranque de alphaTab y apertura/lectura de archivos .gp
    playback/                      pistas, velocidad, tono, tempo, loop (+ rampa), contador, zoom/repetir
    ui/                            menús, apariencia, panel de configuración, teclado, tooltips, cableado final
    library/                       biblioteca de GitHub (listado, búsqueda, carátulas)
    fretboard/                     diapasón y escalas
  data/
    library-snapshot.js            instantánea cacheada de la lista de canciones de la Biblioteca
vendor/
  alphatab/alphaTab.min.js       alphaTab v1.8.4 sin modificar (MPL-2.0)
assets/
  fonts/figtree/                 tipografía de la interfaz
  fonts/bravura/                 fuente musical SMuFL que usa alphaTab para dibujar la partitura
  soundfonts/default.sf2         banco de sonidos General MIDI para la reproducción
```

Todo el JavaScript corre en el ámbito global, en el mismo orden en que aparecía originalmente en un único archivo: no hay módulos ni paso de build, así que basta con abrir `index.html` desde un servidor estático.

## Desarrollo local

Cualquier servidor estático sirve. Por ejemplo, con Python:

```powershell
python -m http.server 4173
```

y abrir `http://localhost:4173/`. También hay una configuración lista en `.claude/launch.json` para previsualizarlo desde Claude Code.

No abras `index.html` con doble clic (protocolo `file://`): alphaTab necesita cargar su *web worker* y los assets por HTTP, igual que en GitHub Pages.

## Origen

Este proyecto empezó como un único archivo `index.html` (HTML + CSS + JS + el motor de alphaTab, la SoundFont y la fuente Bravura embebidos en base64) para poder abrirse con doble clic sin servidor. Al pasar a publicarse en GitHub Pages se separó en los archivos de arriba y se simplificó la carga del motor para usar rutas reales en vez del truco de URLs `data:`.
