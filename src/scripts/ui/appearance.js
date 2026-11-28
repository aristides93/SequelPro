/* ---------- apariencia: Light / Mix / Dark ---------- */
/* La interfaz cambia solo con CSS (atributo data-theme en <html>). La partitura es un dibujo de alphaTab:
   en Light y Mix usa sus colores de siempre (negro sobre hoja blanca) y en Dark se redibuja con colores claros. */
var THEMES = ['light', 'mix', 'dark'];
var THEME_KEY = 'lgp-theme';
/* Colores del dibujo de la partitura ([r, g, b, a]). Hoja clara (Light y Mix): contenido #1F2229. Hoja oscura (Dark): contenido #AAAEB8.
   Las líneas del pentagrama y los números de compás que no aparecen en la lista conservan los colores de alphaTab. */
var SCORE_INK = {
  light:{
    barSeparatorColor:[31,34,41,255],
    mainGlyphColor:[31,34,41,255],
    secondaryGlyphColor:[31,34,41,100],
    scoreInfoColor:[31,34,41,255]
  },
  dark:{
    staffLineColor:[96,106,128,255],
    barSeparatorColor:[170,174,184,255],
    barNumberColor:[255,128,128,255],
    mainGlyphColor:[170,174,184,255],
    secondaryGlyphColor:[170,174,184,115],
    scoreInfoColor:[170,174,184,255]
  }
};
var SCORE_KEYS = ['staffLineColor', 'barSeparatorColor', 'barNumberColor', 'mainGlyphColor', 'secondaryGlyphColor', 'scoreInfoColor'];
var SCORE_INK_DEFAULT = null;        /* los colores originales de alphaTab, guardados al iniciar */
function paintScoreColors(settings, dark){
  var at = window.alphaTab, res = settings.display.resources;
  if (!SCORE_INK_DEFAULT){
    SCORE_INK_DEFAULT = {};
    SCORE_KEYS.forEach(function(k){ SCORE_INK_DEFAULT[k] = res[k]; });
  }
  var pal = SCORE_INK[dark ? 'dark' : 'light'];
  SCORE_KEYS.forEach(function(k){
    var c = pal[k];
    res[k] = c ? new at.model.Color(c[0], c[1], c[2], c[3]) : SCORE_INK_DEFAULT[k];
  });
}
/* Grupo de opciones tipo radio (role="radiogroup"): una sola marcada y con tabindex 0; flechas, Inicio y Fin cambian la selección. */
function syncRadios(list, attr, value){
  [].forEach.call(list.querySelectorAll('[' + attr + ']'), function(b){
    var on = b.getAttribute(attr) === value;
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
  });
}
function bindRadios(list, attr, pick){
  var opts = [].slice.call(list.querySelectorAll('[' + attr + ']'));
  opts.forEach(function(b){
    b.addEventListener('click', function(){ pick(b.getAttribute(attr)); });
  });
  list.addEventListener('keydown', function(e){
    var i = opts.indexOf(document.activeElement), j = -1;
    if (i < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % opts.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + opts.length) % opts.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = opts.length - 1;
    if (j < 0) return;
    e.preventDefault();
    pick(opts[j].getAttribute(attr));
    opts[j].focus();
  });
}
function syncThemeUi(){ syncRadios(el.themeList, 'data-theme-opt', S.theme); }
function setTheme(name){
  if (THEMES.indexOf(name) < 0) name = 'light';
  S.theme = name;
  document.documentElement.dataset.theme = name;
  try { localStorage.setItem(THEME_KEY, name); } catch (e) {}
  syncThemeUi();
  var dark = name === 'dark';
  if (!S.api || dark === S.scoreDark) return;
  S.scoreDark = dark;
  paintScoreColors(S.api.settings, dark);
  S.api.updateSettings();
  if (S.score) rerenderKeepingScroll();
}
/* alphaTab, al terminar de dibujar, desplaza la vista hasta el cursor (unas centésimas después del aviso de fin).
   Al cambiar de modo eso haría saltar la partitura al inicio, así que ese desplazamiento se apaga mientras se redibuja
   y un instante más, y la vista se queda donde estaba. */
function rerenderKeepingScroll(){
  var pl = S.api.settings.player;
  if (S.restoreScroll === null) S.scrollMode = pl.scrollMode;
  S.restoreScroll = el.viewport.scrollTop;
  pl.scrollMode = 0;
  clearTimeout(S.scrollTimer);
  S.scrollTimer = setTimeout(endKeepScroll, 20000);
  S.api.render();
}
function settleKeepScroll(){
  if (S.restoreScroll === null) return;
  var vp = el.viewport;
  /* al cambiar el ancho de la hoja el contenido se reacomoda: se conserva la posición relativa dentro de la partitura */
  vp.scrollTop = S.restoreRatio === null ? S.restoreScroll : Math.round(S.restoreRatio * Math.max(0, vp.scrollHeight - vp.clientHeight));
  clearTimeout(S.scrollTimer);
  S.scrollTimer = setTimeout(endKeepScroll, 700);
}
function endKeepScroll(){
  if (S.restoreScroll === null) return;
  clearTimeout(S.scrollTimer);
  S.restoreScroll = null;
  S.restoreRatio = null;
  S.api.settings.player.scrollMode = S.scrollMode;
}
function bindTheme(){
  syncThemeUi();
  bindRadios(el.themeList, 'data-theme-opt', setTheme);
}

/* ---------- Modo de Partitura: Ancho Completo / Compacta ---------- */
/* Compacta: la hoja mide como máximo 1240 px (como siempre). Ancho Completo: la hoja ocupa todo el ancho de la pantalla.
   El diapasón sigue el ancho de la hoja (alignBoard). Como el ancho cambia, alphaTab vuelve a acomodar los compases. */
function sheetModeNow(){ return document.documentElement.dataset.sheetMode === 'full' ? 'full' : 'compact'; }
function setSheetMode(name){
  name = name === 'full' ? 'full' : 'compact';
  var prev = sheetModeNow();
  document.documentElement.dataset.sheetMode = name;
  saveSetting('lgp-sheet-mode', name);
  syncRadios(el.sheetModeList, 'data-sheet-opt', name);
  alignBoard();
  if (name === prev || !S.api || !S.score) return;
  var vp = el.viewport, span = vp.scrollHeight - vp.clientHeight;
  S.restoreRatio = span > 0 ? vp.scrollTop / span : 0;
  rerenderKeepingScroll();
}
function bindSheetMode(){
  syncRadios(el.sheetModeList, 'data-sheet-opt', sheetModeNow());
  bindRadios(el.sheetModeList, 'data-sheet-opt', setSheetMode);
}

