/* ---------- navegación con las flechas ---------- */
/* ¿Hay notas (no silencios) de la pista visible en este tramo de la partitura? */
function regionHasNotes(res){
  var hl = res.beatLookup && res.beatLookup.highlightedBeats && res.beatLookup.highlightedBeats.length
    ? res.beatLookup.highlightedBeats.map(function(i){ return i.beat; }) : [res.beat];
  return hl.some(function(b){ return b && b.voice.bar.staff.track.index === S.active && !b.isRest && b.notes.length > 0; });
}

/* Desplaza la partitura (solo si hace falta) para que la línea de esa nota quede a la vista. */
function revealBeat(beat){
  var bl = S.api.renderer && S.api.renderer.boundsLookup, bb = null;
  try { bb = bl && bl.findBeat(beat); } catch (e) { bb = null; }
  var mb = bb && bb.barBounds && bb.barBounds.masterBarBounds, r = mb && mb.realBounds;
  if (!r) return;
  var vp = el.viewport, hostTop = el.host.getBoundingClientRect().top - vp.getBoundingClientRect().top + vp.scrollTop;
  var top = hostTop + r.y, bottom = top + r.h, view = vp.clientHeight;
  if (top >= vp.scrollTop + 8 && bottom <= vp.scrollTop + view - 8) return;
  /* si toda la hoja hasta esa línea cabe en pantalla se muestra desde arriba (con el título); si no, la línea queda arriba con un margen */
  vp.scrollTop = bottom <= view - 8 ? 0 : Math.max(0, top - 70);
}

/* Mueve la posición a la nota siguiente (dir = 1) o anterior (dir = -1) de la pista visible; los silencios se saltan. */
function stepNote(dir){
  var api = S.api, cache = api && api.tickCache;
  if (!cache || !S.score || !api.isReadyForPlayback) return;
  var vis = new Set([S.active]), tick = api.tickPosition, cur = null, target = null, guard = 0;
  try { cur = cache.findBeat(vis, tick); } catch (e) { cur = null; }
  if (!cur) return;
  if (dir > 0){
    var t = cur.end, r;
    while (guard++ < 20000){
      r = cache.findBeat(vis, t);
      if (!r) break;
      if (regionHasNotes(r)){ target = r; break; }
      if (r.end <= t) break;
      t = r.end;
    }
  } else {
    /* en pausa y a mitad de una nota, la primera flecha izquierda vuelve al inicio de esa nota */
    /* (el reproductor redondea la posición a milisegundos: se toleran unos pocos ticks) */
    if (!S.playing && tick > cur.start + 16 && regionHasNotes(cur)) target = cur;
    var u = cur.start, q;
    while (!target && u > 0 && guard++ < 20000){
      q = cache.findBeat(vis, u - 1);
      if (!q) break;
      if (regionHasNotes(q)){ target = q; break; }
      if (q.start >= u) break;
      u = q.start;
    }
  }
  if (target){
    if (target.start !== tick) api.tickPosition = target.start;
    revealBeat(target.beat);
  }
}

/* ---------- atajos de teclado ---------- */
/* Una sola lista alimenta los tooltips de los botones y la pantalla «Atajos de teclado» de Configuración.
   Las combinaciones con Alt usan la tecla física (e.code), así funcionan igual en Mac (donde Alt es Opción). */
var SHORTCUTS = [
  { title:'Reproducción', items:[
    { id:'play',      name:'Reproducir / pausar',        keys:['Espacio'] },
    { id:'stepL',     name:'Nota anterior',              keys:['←'] },
    { id:'stepR',     name:'Nota siguiente',             keys:['→'] },
    { id:'count',     name:'Contador',                   keys:['Alt','C'], sub:'Activa o desactiva' },
    { id:'repeat',    name:'Repetir',                    keys:['Alt','R'], sub:'Activa o desactiva' },
    { id:'loop',      name:'Loop',                       keys:['Alt','L'], sub:'Activa o desactiva' },
    { id:'esc',       name:'Salir del Loop o cerrar un menú', keys:['Esc'] }
  ] },
  { title:'Velocidad y tono', items:[
    { id:'speedUp',   name:'Aumentar velocidad',         keys:['Alt','+'] },
    { id:'speedDown', name:'Disminuir velocidad',        keys:['Alt','−'] },
    { id:'pitch',     name:'Menú de Tono',               keys:['Alt','T'], sub:'Lo abre o lo cierra' },
    { id:'pitchUp',   name:'Subir el tono',              keys:['→'], sub:'Con el menú de Tono abierto' },
    { id:'pitchDown', name:'Bajar el tono',              keys:['←'], sub:'Con el menú de Tono abierto' }
  ] },
  { title:'Pistas', items:[
    { id:'tracks',    name:'Menú de Pistas',             keys:['Alt','P'], sub:'Lo abre o lo cierra' },
    { id:'trackPrev', name:'Pista de arriba',            keys:['Alt','↑'] },
    { id:'trackNext', name:'Pista siguiente',            keys:['Alt','↓'] },
    { id:'mute',      name:'Mute de la pista actual',    keys:['Shift','M'], sub:'Activa o desactiva' },
    { id:'solo',      name:'Solo de la pista actual',    keys:['Shift','S'], sub:'Activa o desactiva' }
  ] },
  { title:'Zoom', items:[
    { id:'zoomIn',    name:'Zoom In',                    keys:['Shift','+'] },
    { id:'zoomOut',   name:'Zoom Out',                   keys:['Shift','−'] }
  ] },
  { title:'Menús y archivos', items:[
    { id:'lib',       name:'Biblioteca',                 keys:['Alt','S'], sub:'La abre o la cierra' },
    { id:'settings',  name:'Configuraciones',            keys:['Alt','X'], sub:'Las abre o las cierra' },
    { id:'board',     name:'Diapasón',                   keys:['Ctrl','Alt','G'], sub:'Lo muestra o lo oculta' },
    { id:'keys',      name:'Teclado',                    keys:['Ctrl','Alt','T'], sub:'Lo muestra o lo oculta' },
    { id:'scales',    name:'Escalas',                    keys:['Alt','E'], sub:'Las activa o desactiva' },
    { id:'keysList',  name:'Atajos de teclado',          keys:['Ctrl','Alt','H'], sub:'Abre o cierra esta lista' },
    { id:'upload',    name:'Cargar archivo',              keys:['Ctrl','O'] }
  ] }
];
var SC = {};
SHORTCUTS.forEach(function(g){ g.items.forEach(function(it){ SC[it.id] = it; }); });

function capsNode(keys){
  var f = document.createDocumentFragment();
  keys.forEach(function(k, i){
    if (i){ var p = document.createElement('span'); p.className = 'keys-plus'; p.textContent = '+'; p.setAttribute('aria-hidden', 'true'); f.appendChild(p); }
    var kb = document.createElement('kbd'); kb.textContent = k; f.appendChild(kb);
  });
  return f;
}
function buildKeysView(){
  var box = el.keysView;
  box.replaceChildren();
  SHORTCUTS.forEach(function(g){
    var h = document.createElement('p'); h.className = 'keys-title'; h.textContent = g.title; box.appendChild(h);
    var ul = document.createElement('ul'); ul.className = 'keys-list';
    g.items.forEach(function(it){
      var li = document.createElement('li');
      var nm = document.createElement('span'); nm.className = 'key-name'; nm.textContent = it.name;
      if (it.sub){ var sm = document.createElement('small'); sm.textContent = it.sub; nm.appendChild(sm); }
      var caps = document.createElement('span'); caps.className = 'key-caps';
      caps.appendChild(capsNode(it.keys));
      li.appendChild(nm); li.appendChild(caps); ul.appendChild(li);
    });
    box.appendChild(ul);
  });
  var note = document.createElement('p'); note.className = 'keys-note';
  note.textContent = 'En Mac, Alt es la tecla Opción (⌥) y Ctrl es ⌘.';
  box.appendChild(note);
}

function keyIsPlus(e){ return e.code === 'NumpadAdd' || e.code === 'Equal' || e.key === '+' || (e.code === 'BracketRight' && e.key !== ']' && e.key !== '}'); }
function keyIsMinus(e){ return e.code === 'NumpadSubtract' || /^[-_–—−]$/.test(e.key) || (e.code === 'Minus' && !/^['?¿¡]$/.test(e.key)); }

function toggleCount(){
  count.on = !count.on;
  applyLooping();
  el.countBtn.setAttribute('aria-pressed', count.on ? 'true' : 'false');
  if (count.on) countAudio();                                       /* el audio se prepara con este clic, para que el primer tic suene a tiempo */
}
function toggleRepeat(){
  S.loop = !S.loop;
  applyLooping();
  el.loopBtn.setAttribute('aria-pressed', S.loop ? 'true' : 'false');
  renderPill();
}
function toggleLoopMode(){
  if (S.loopOn) exitLoop(); else enterLoop();
}
function stepTrack(dir){
  if (!S.score) return;
  var i = Math.min(S.score.tracks.length - 1, Math.max(0, S.active + dir));
  if (i !== S.active) showTrack(i);
}

/* Devuelve true si la tecla era un atajo (y ya se atendió). */
function toggleKeysList(){
  var open = !el.settingsPanel.hidden;
  if (open && !el.keysView.hidden){ closeSettings(); focusScore(); return; }
  if (!open) openSettings();
  setSettingsView('keys');
  if (!usingPointer) el.settingsBack.focus();
}
function handleHotkeys(e){
  if (e.isComposing) return false;
  var t = e.target, c = e.code, rep = e.repeat;
  /* Ctrl + Alt (⌘ + ⌥ en Mac): diapasón, teclado y lista de atajos */
  if ((e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey){
    if (c !== 'KeyG' && c !== 'KeyT' && c !== 'KeyH') return false;
    e.preventDefault();
    if (rep) return true;
    if (c === 'KeyG'){ setBoardShown(!boardShown()); focusScore(); }
    else if (c === 'KeyT'){ setKeysShown(!keysShown()); focusScore(); }
    else toggleKeysList();
    return true;
  }
  if (e.ctrlKey || e.metaKey) return false;
  var typing = !!(t && t.closest && t.closest('input:not([type=range]):not([type=checkbox]), textarea, select, [contenteditable]'));

  /* con el menú de Tono abierto, las flechas izquierda y derecha bajan y suben el tono */
  if (!el.pitchPanel.hidden && !e.altKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !typing){
    e.preventDefault();
    setPitch(S.pitch + (e.key === 'ArrowRight' ? PITCH_STEP : -PITCH_STEP));
    return true;
  }

  if (e.altKey && !e.shiftKey){
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){ e.preventDefault(); stepTrack(e.key === 'ArrowDown' ? 1 : -1); return true; }
    if (keyIsPlus(e)){ e.preventDefault(); setSpeed(S.speed + SPEED_STEP); return true; }
    if (keyIsMinus(e)){ e.preventDefault(); setSpeed(S.speed - SPEED_STEP); return true; }
    var known = ['KeyS','KeyC','KeyT','KeyL','KeyR','KeyX','KeyP','KeyE'].indexOf(c) >= 0;
    if (!known) return false;
    e.preventDefault();
    if (rep) return true;
    if (c === 'KeyS'){ var wasOpen = !el.libPanel.hidden; toggleMenu('lib'); if (wasOpen) focusScore(); }
    else if (c === 'KeyC'){ toggleCount(); }
    else if (c === 'KeyT'){
      if (el.pitchBtn.disabled) return true;
      toggleMenu('pitch');
      focusScore();                                                  /* el foco se queda en la partitura: así las flechas y la barra espaciadora siguen siendo atajos */
    }
    else if (c === 'KeyL'){ if (!el.loopModeBtn.disabled){ toggleLoopMode(); focusScore(); } }
    else if (c === 'KeyR'){ if (!el.loopBtn.disabled){ toggleRepeat(); } }
    else if (c === 'KeyE'){ scaleSet({ on:!SCL.on }); if (el.scalesPanel.hidden) focusScore(); }     /* con el menú de Escalas abierto el foco no se mueve */
    else if (c === 'KeyX'){ var wasSet = !el.settingsPanel.hidden; toggleSettings(); if (wasSet) focusScore(); }
    else if (c === 'KeyP'){
      if (el.tracksBtn.disabled) return true;
      toggleMenu('tracks');
      focusScore();                                                  /* el foco se queda en la partitura, como con el menú de Tono */
    }
    return true;
  }

  if (e.shiftKey && !e.altKey){
    if (typing) return false;
    if (keyIsPlus(e)){ e.preventDefault(); if (S.score && !el.zoomIn.disabled) setZoom(S.zoom + ZOOM_STEP); return true; }
    if (keyIsMinus(e)){ e.preventDefault(); if (S.score && !el.zoomOut.disabled) setZoom(S.zoom - ZOOM_STEP); return true; }
    if (c === 'KeyM' || c === 'KeyS'){
      e.preventDefault();
      if (!rep && S.score) toggleMix(S.active, c === 'KeyM' ? 'mute' : 'solo');
      return true;
    }
  }
  return false;
}

