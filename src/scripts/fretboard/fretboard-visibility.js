/* ---------- diapasón: mostrar / ocultar y apariencia (Dark, Amarillo) ---------- */
var BOARD_THEMES = ['dark', 'yellow', 'light', 'brown'];
function saveSetting(key, value){ try { localStorage.setItem(key, value); } catch (e) {} }
function boardShown(){ return document.documentElement.dataset.board !== 'off'; }
/* Con el teléfono acostado el diapasón se apaga solo (sin tocar lo que el usuario tiene guardado) y, al volver a vertical, se enciende de nuevo si estaba así.
   Si el usuario lo enciende o apaga a mano mientras tanto, esa decisión manda. */
var boardAuto = { was:null };
function phoneLandscape(){ try { return window.matchMedia(LAND_Q).matches; } catch (e) { return false; } }
function applyLandscapeBoard(){
  if (phoneLandscape()){
    if (boardAuto.was === null && boardShown()){ boardAuto.was = true; setBoardShown(false, true); }
  } else if (boardAuto.was !== null){
    var was = boardAuto.was; boardAuto.was = null;
    if (was && !boardShown()) setBoardShown(true, true);
  }
}
function setBoardShown(on, auto){
  document.documentElement.dataset.board = on ? 'on' : 'off';
  if (!auto){ saveSetting('lgp-board', on ? 'on' : 'off'); boardAuto.was = null; }
  el.boardSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
  if (on && !auto && keysShown()) setKeysShown(false);    /* el diapasón y el teclado no se muestran a la vez; esto debe ocurrir antes de refreshFret, para que vea el teclado ya oculto */
  if (on){ alignBoard(); refreshFret(true); }     /* mientras estuvo oculto no se actualizó */
  else if (!el.scalesPanel.hidden) closeMenus();   /* sin diapasón, el menú de Escalas no tiene a qué estar pegado */
}
/* ---------- teclado: mostrar / ocultar (no puede estar activo junto con el diapasón) ---------- */
function keysShown(){ return document.documentElement.dataset.keys === 'on'; }
function setKeysShown(on){
  document.documentElement.dataset.keys = on ? 'on' : 'off';
  saveSetting('lgp-keys', on ? 'on' : 'off');
  el.keysSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
  if (on && boardShown()) setBoardShown(false);
  if (typeof refreshPianoKeys === 'function') refreshPianoKeys(true);     /* al encender, actualiza lo que no se refrescó mientras estuvo oculto; al apagar, oculta el nombre de escala (vive fuera de la tarjeta del teclado) */
  if (!on && !el.scalesPanel.hidden) closeMenus();   /* sin teclado, el menú de Escalas no tiene a qué estar pegado */
}
var KEYS_POS = ['bottom', 'top'];
function setKeysPos(name){
  if (KEYS_POS.indexOf(name) < 0) name = 'bottom';
  document.documentElement.dataset.keysPos = name;
  saveSetting('lgp-keys-pos', name);
  syncRadios(el.keysPosList, 'data-keys-pos-opt', name);
}
/* ---------- teclado: mostrar u ocultar el nombre de cada nota activa sobre su tecla ---------- */
function keysNamesShown(){ return document.documentElement.dataset.keysNames === 'on'; }
function setKeysNamesShown(on){
  document.documentElement.dataset.keysNames = on ? 'on' : 'off';
  saveSetting('lgp-keys-names', on ? 'on' : 'off');
  el.keysNamesSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
}
var RAIL_COLORS = ['red', 'yellow', 'green', 'blue', 'pink', 'celeste', 'black'];
function setRailColor(name){
  if (RAIL_COLORS.indexOf(name) < 0) name = 'red';
  document.documentElement.dataset.railColor = name;
  saveSetting('lgp-rail-color', name);
  syncRadios(el.railColorList, 'data-rail-opt', name);
}
function setBoardTheme(name){
  if (BOARD_THEMES.indexOf(name) < 0) name = 'light';
  document.documentElement.dataset.boardTheme = name;
  saveSetting('lgp-board-theme', name);
  syncRadios(el.boardThemeList, 'data-board-opt', name);
}
var BOARD_POS = ['bottom', 'top'];
function setBoardPos(name){
  if (BOARD_POS.indexOf(name) < 0) name = 'bottom';
  document.documentElement.dataset.boardPos = name;
  saveSetting('lgp-board-pos', name);
  syncRadios(el.boardPosList, 'data-pos-opt', name);
  alignBoard();
}
var INLAYS = ['none', 'dot', 'diamond', 'ring', 'rect', 'trap', 'tri'];
function inlayKind(){ var k = document.documentElement.dataset.inlay; return INLAYS.indexOf(k) >= 0 ? k : 'diamond'; }
function setInlay(name){
  if (INLAYS.indexOf(name) < 0) name = 'dot';
  document.documentElement.dataset.inlay = name;
  saveSetting('lgp-inlay', name);
  syncRadios(el.inlayList, 'data-inlay-opt', name);
  buildInlays();
}
var NOTE_COLORS = ['red', 'yellow', 'green', 'blue', 'pink'];
function setNoteColor(name){
  if (NOTE_COLORS.indexOf(name) < 0) name = 'red';
  document.documentElement.dataset.noteColor = name;
  saveSetting('lgp-note-color', name);
  syncRadios(el.noteColorList, 'data-note-opt', name);
}
var KEYS_THEMES = ['beige', 'white'];
function setKeysTheme(name){
  if (KEYS_THEMES.indexOf(name) < 0) name = 'white';
  document.documentElement.dataset.keysTheme = name;
  saveSetting('lgp-keys-theme', name);
  syncRadios(el.keysThemeList, 'data-keys-theme-opt', name);
}
var KEYS_NOTE_COLORS = ['red', 'yellow', 'green', 'blue', 'pink', 'celeste', 'rainbow'];
function setKeysNoteColor(name){
  if (KEYS_NOTE_COLORS.indexOf(name) < 0) name = 'rainbow';
  document.documentElement.dataset.keysNoteColor = name;
  saveSetting('lgp-keys-note-color', name);
  syncRadios(el.keysNoteColorList, 'data-keys-note-opt', name);
}
function bindBoardSettings(){
  el.boardSwitch.setAttribute('aria-checked', boardShown() ? 'true' : 'false');
  el.boardSwitch.addEventListener('click', function(){ setBoardShown(!boardShown()); });
  el.keysSwitch.setAttribute('aria-checked', keysShown() ? 'true' : 'false');
  el.keysSwitch.addEventListener('click', function(){ setKeysShown(!keysShown()); });
  syncRadios(el.keysPosList, 'data-keys-pos-opt', document.documentElement.dataset.keysPos === 'top' ? 'top' : 'bottom');
  bindRadios(el.keysPosList, 'data-keys-pos-opt', setKeysPos);
  el.keysNamesSwitch.setAttribute('aria-checked', keysNamesShown() ? 'true' : 'false');
  el.keysNamesSwitch.addEventListener('click', function(){ setKeysNamesShown(!keysNamesShown()); });
  syncRadios(el.railColorList, 'data-rail-opt', RAIL_COLORS.indexOf(document.documentElement.dataset.railColor) >= 0 ? document.documentElement.dataset.railColor : 'red');
  bindRadios(el.railColorList, 'data-rail-opt', setRailColor);
  syncRadios(el.boardPosList, 'data-pos-opt', document.documentElement.dataset.boardPos === 'top' ? 'top' : 'bottom');
  bindRadios(el.boardPosList, 'data-pos-opt', setBoardPos);
  syncRadios(el.boardThemeList, 'data-board-opt', BOARD_THEMES.indexOf(document.documentElement.dataset.boardTheme) >= 0 ? document.documentElement.dataset.boardTheme : 'light');
  bindRadios(el.boardThemeList, 'data-board-opt', setBoardTheme);
  syncRadios(el.inlayList, 'data-inlay-opt', inlayKind());
  bindRadios(el.inlayList, 'data-inlay-opt', setInlay);
  syncRadios(el.noteColorList, 'data-note-opt', NOTE_COLORS.indexOf(document.documentElement.dataset.noteColor) >= 0 ? document.documentElement.dataset.noteColor : 'blue');
  bindRadios(el.noteColorList, 'data-note-opt', setNoteColor);
  syncRadios(el.keysThemeList, 'data-keys-theme-opt', KEYS_THEMES.indexOf(document.documentElement.dataset.keysTheme) >= 0 ? document.documentElement.dataset.keysTheme : 'white');
  bindRadios(el.keysThemeList, 'data-keys-theme-opt', setKeysTheme);
  syncRadios(el.keysNoteColorList, 'data-keys-note-opt', KEYS_NOTE_COLORS.indexOf(document.documentElement.dataset.keysNoteColor) >= 0 ? document.documentElement.dataset.keysNoteColor : 'rainbow');
  bindRadios(el.keysNoteColorList, 'data-keys-note-opt', setKeysNoteColor);
}

