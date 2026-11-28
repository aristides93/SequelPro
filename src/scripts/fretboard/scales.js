/* ---------- Escalas ---------- */
/* Se abre con doble clic (o doble toque) en el diapasón. Con el interruptor encendido, el diapasón marca todas las notas de la tonalidad y la escala elegidas
   (la raíz resaltada) sobre cada cuerda, según la afinación de la pista; sin partitura usa la afinación estándar de guitarra. */
var SCALES = [
  { id:'major',        n:'Mayor',                          i:[0,2,4,5,7,9,11] },
  { id:'harmonic',     n:'Menor armónica',                 i:[0,2,3,5,7,8,11] },
  { id:'melodic',      n:'Menor melódica',                 i:[0,2,3,5,7,9,11] },
  { id:'minor',        n:'Menor',                          i:[0,2,3,5,7,8,10] },
  { id:'pent-major',   n:'Pentatónica mayor',              i:[0,2,4,7,9] },
  { id:'pent-minor',   n:'Pentatónica menor',              i:[0,3,5,7,10] },
  { id:'pent-blues',   n:'Pentatónica de blues',           i:[0,3,5,6,7,10] },
  { id:'pent-neutral', n:'Pentatónica neutral',            i:[0,2,5,7,10] },
  { id:'ionian',       n:'Jónica',                         i:[0,2,4,5,7,9,11] },
  { id:'dorian',       n:'Dórica',                         i:[0,2,3,5,7,9,10] },
  { id:'phrygian',     n:'Frigia',                         i:[0,1,3,5,7,8,10] },
  { id:'lydian',       n:'Lidia',                          i:[0,2,4,6,7,9,11] },
  { id:'mixolydian',   n:'Mixolidia',                      i:[0,2,4,5,7,9,10] },
  { id:'aeolian',      n:'Eólica',                         i:[0,2,3,5,7,8,10] },
  { id:'locrian',      n:'Locria',                         i:[0,1,3,5,6,8,10] },
  { id:'diatonic',     n:'Diatónica',                      i:[0,2,4,5,7,9,11] },
  { id:'diminished',   n:'Disminuida',                     i:[0,2,3,5,6,8,9,11] },
  { id:'half-dim',     n:'Semidisminuida',                 i:[0,2,3,5,6,8,10] },
  { id:'whole-tone',   n:'Disminuida de tonos enteros',    i:[0,2,4,6,8,10] },
  { id:'dim-whole',    n:'Disminuida de tono completo',    i:[0,1,3,4,6,8,10] },
  { id:'dominant7',    n:'Séptima dominante',              i:[0,2,4,6,7,9,10] },
  { id:'lyd-aug',      n:'Lidia aumentada',                i:[0,2,4,6,8,9,11] },
  { id:'lyd-minor',    n:'Lidia menor',                    i:[0,2,4,6,7,8,10] },
  { id:'lyd-dim',      n:'Lidia disminuida',               i:[0,2,3,6,7,9,11] }
];
var STD_TUNING = [64, 59, 55, 50, 45, 40];            /* guitarra de 6 cuerdas (de la 1.ª a la 6.ª) para cuando no hay partitura */
var SCL = { on:false, key:4, type:10, openedAt:0, hi:-1 };      /* por defecto: apagado, tonalidad E, escala Frigia */
(function(){
  try {
    SCL.on = localStorage.getItem('lgp-scale') === 'on';
    var k = parseInt(localStorage.getItem('lgp-scale-key'), 10);
    if (k >= 0 && k < 12) SCL.key = k;
    var id = localStorage.getItem('lgp-scale-type');
    for (var i = 0; i < SCALES.length; i++) if (SCALES[i].id === id) SCL.type = i;
  } catch (e) {}
})();
function scaleTuning(){
  if (FB.stringed && FB.tuning && FB.tuning.length) return FB.tuning;
  if (!S.score) return STD_TUNING;
  return null;
}
function scaleName(){ return NOTE_NAMES[SCL.key] + ' ' + SCALES[SCL.type].n.toLowerCase(); }
function scaleTitleText(){ return NOTE_NAMES[SCL.key] + ' ' + SCALES[SCL.type].n; }      /* «D Mixolidia», «F# Diatónica» */
/* Dibuja las notas de la escala: en cada cuerda (fila) y traste (0 = al aire) donde cae una nota de la escala */
function drawScale(){
  var host = el.scaleDots, tun = SCL.on ? scaleTuning() : null;
  if (!host) return;
  document.documentElement.dataset.scaleView = tun && FB.layout ? 'on' : 'off';      /* con la escala a la vista, las notas activas de la partitura no se dibujan */
  if (!tun || !FB.layout){ host.replaceChildren(); return; }
  var L = FB.layout, set = {}, f = document.createDocumentFragment();
  SCALES[SCL.type].i.forEach(function(i){ set[(SCL.key + i) % 12] = true; });
  for (var row = 0; row < tun.length && row < FB.n; row++){
    for (var fret = 0; fret <= FB.wires.length; fret++){
      var pc = ((tun[row] + fret) % 12 + 12) % 12;
      if (!set[pc]) continue;
      var d = document.createElement('div');
      d.className = pc === SCL.key ? 'sc root' : 'sc';
      d.style.left = fbCx(fretX(fret), 15);
      d.style.top = fbCy(stringCenter(L, row), 15);
      d.textContent = NOTE_NAMES[pc];
      f.appendChild(d);
    }
  }
  host.replaceChildren(f);
}
function scaleSync(){
  el.scalesPanel.dataset.scale = SCL.on ? 'on' : 'off';
  el.scaleSwitch.setAttribute('aria-checked', SCL.on ? 'true' : 'false');
  syncRadios(el.scaleKeys, 'data-k', String(SCL.key));
  el.scaleTitle.textContent = scaleTitleText();
  el.scaleBtnTxt.textContent = SCALES[SCL.type].n;
  el.scaleList.querySelectorAll('.sc-opt').forEach(function(b){ b.setAttribute('aria-selected', Number(b.dataset.i) === SCL.type ? 'true' : 'false'); });
  drawScale();
  FB.sig = null;
  if (typeof refreshFret === 'function') refreshFret(true);      /* el nombre accesible del diapasón incluye la escala; refreshFret también actualiza el teclado (piano.js), esté o no visible el diapasón */
}
function scaleSet(part){
  if (part.on !== undefined){ SCL.on = !!part.on; saveSetting('lgp-scale', SCL.on ? 'on' : 'off'); }
  if (part.key !== undefined){ SCL.key = part.key; saveSetting('lgp-scale-key', String(SCL.key)); }
  if (part.type !== undefined){ SCL.type = part.type; saveSetting('lgp-scale-type', SCALES[SCL.type].id); }
  scaleSync();
}
/* texto sin acentos ni mayúsculas, para buscar «pentatonica» y encontrar «Pentatónica» */
function scaleNorm(t){ return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
function scaleVisible(){ return [].slice.call(el.scaleList.querySelectorAll('.sc-opt:not([hidden])')); }
function scaleHi(k){
  var v = scaleVisible();
  el.scaleList.querySelectorAll('.is-hi').forEach(function(b){ b.classList.remove('is-hi'); });
  SCL.hi = v.length ? Math.max(0, Math.min(v.length - 1, k)) : -1;
  if (SCL.hi >= 0){
    v[SCL.hi].classList.add('is-hi');
    el.scaleSearch.setAttribute('aria-activedescendant', v[SCL.hi].id);
    var b = v[SCL.hi], l = el.scaleList;
    if (b.offsetTop < l.scrollTop) l.scrollTop = b.offsetTop;
    else if (b.offsetTop + b.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = b.offsetTop + b.offsetHeight - l.clientHeight;
  } else el.scaleSearch.removeAttribute('aria-activedescendant');
}
function scaleFilter(){
  var q = scaleNorm(el.scaleSearch.value).split(/\s+/).filter(Boolean), shown = 0;
  el.scaleList.querySelectorAll('.sc-opt').forEach(function(b){
    var t = scaleNorm(b.textContent), ok = q.every(function(w){ return t.indexOf(w) >= 0; });
    b.hidden = !ok; if (ok) shown++;
  });
  el.scaleEmpty.hidden = shown > 0;
  var v = scaleVisible(), cur = v.map(function(b){ return Number(b.dataset.i); }).indexOf(SCL.type);
  scaleHi(q.length ? 0 : (cur >= 0 ? cur : 0));
}
function scalePopOpen(){ return !el.scalePop.hidden; }
function scalePopHide(){
  if (!el.scalePop) return;
  el.scalePop.hidden = true;
  el.scaleBtn.setAttribute('aria-expanded', 'false');
}
function scalePopShow(focusSearch){
  el.scalePop.hidden = false;
  el.scaleBtn.setAttribute('aria-expanded', 'true');
  el.scaleSearch.value = '';
  scaleFilter();
  var sel = el.scaleList.querySelector('.sc-opt[aria-selected="true"]');
  if (sel) el.scaleList.scrollTop = Math.max(0, sel.offsetTop - (el.scaleList.clientHeight - sel.offsetHeight) / 2);
  if (focusSearch) el.scaleSearch.focus({ preventScroll:true });
  placeScales();
}
function scalePick(i){
  scaleSet({ type:i });
  scalePopHide();
  el.scaleBtn.focus({ preventScroll:true });
}
var PANEL_PHONE_Q = '(max-width:640px), (max-height:500px) and (pointer:coarse)';
var scaleX = null;
/* Junto al diapasón o al teclado (el que esté a la vista; encima si está abajo, debajo si está arriba) y centrado en el punto donde se hizo el doble clic; en teléfono lo centra el CSS */
function placeScales(cx){
  var p = el.scalesPanel;
  if (cx !== undefined) scaleX = cx;
  if (p.hidden) return;
  ['left','right','top','bottom','maxHeight'].forEach(function(k){ p.style[k] = ''; });
  var phone = false;
  try { phone = window.matchMedia(PANEL_PHONE_Q).matches; } catch (e) {}
  if (phone) return;
  var usingKeys = keysShown();
  var bar = usingKeys ? el.keyboardCard : el.fretbar;
  var pos = usingKeys ? document.documentElement.dataset.keysPos : document.documentElement.dataset.boardPos;
  var r = bar.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, w = p.offsetWidth;
  var x = scaleX == null ? r.left + r.width / 2 : scaleX;
  p.style.left = Math.round(Math.max(12, Math.min(x - w / 2, vw - w - 12))) + 'px';
  if (pos === 'top'){
    p.style.top = Math.round(r.bottom + 8) + 'px';
    p.style.maxHeight = Math.max(180, vh - r.bottom - 8 - 12) + 'px';
  } else {
    p.style.bottom = Math.round(vh - r.top + 8) + 'px';
    p.style.maxHeight = Math.max(180, r.top - 8 - 12) + 'px';
  }
}
function openScalesAt(cx){
  if (!boardShown() && !keysShown()) return;
  var now = Date.now();
  if (!el.scalesPanel.hidden && now - SCL.openedAt < 700) return;      /* un doble toque puede generar también un «dblclick» */
  closeMenus('scales');
  SCL.openedAt = now;
  scalePopHide();
  el.scalesPanel.hidden = false;
  menus.scales.btn.setAttribute('aria-expanded', 'true');
  placeScales(cx);
}
function bindScales(){
  /* opciones de tonalidad y de escala */
  el.scaleKeys.replaceChildren.apply(el.scaleKeys, NOTE_NAMES.map(function(n, i){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sc-key'; b.dataset.k = String(i); b.setAttribute('role', 'radio'); b.textContent = n;
    return b;
  }));
  el.scaleList.replaceChildren.apply(el.scaleList, SCALES.map(function(sc, i){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'opt sc-opt'; b.id = 'scaleOpt' + i; b.dataset.i = String(i); b.setAttribute('role', 'option'); b.tabIndex = -1;
    b.textContent = sc.n;
    return b;
  }));
  scaleSync();
  el.scaleSwitch.addEventListener('click', function(){ scaleSet({ on:!SCL.on }); });
  bindRadios(el.scaleKeys, 'data-k', function(k){ scaleSet({ key:parseInt(k, 10) || 0 }); });
  el.scaleBtn.addEventListener('click', function(){
    if (scalePopOpen()) scalePopHide();
    else scalePopShow(!(window.matchMedia && matchMedia('(pointer:coarse)').matches));      /* en pantallas táctiles no se abre el teclado hasta tocar el buscador */
  });
  el.scaleBtn.addEventListener('keydown', function(e){
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if (!scalePopOpen()) scalePopShow(true); }
  });
  el.scaleList.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.sc-opt');
    if (b) scalePick(Number(b.dataset.i));
  });
  el.scaleSearch.addEventListener('input', scaleFilter);
  el.scaleSearch.addEventListener('keydown', function(e){
    if (e.key === 'ArrowDown'){ e.preventDefault(); scaleHi(SCL.hi + 1); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); scaleHi(SCL.hi - 1); }
    else if (e.key === 'Home'){ e.preventDefault(); scaleHi(0); }
    else if (e.key === 'End'){ e.preventDefault(); scaleHi(1e6); }
    else if (e.key === 'Enter'){
      e.preventDefault();
      var v = scaleVisible();
      if (SCL.hi >= 0 && v[SCL.hi]) scalePick(Number(v[SCL.hi].dataset.i));
    }
    else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); scalePopHide(); el.scaleBtn.focus({ preventScroll:true }); }
  });
  /* doble clic (ratón) o doble toque (pantalla táctil o lápiz: dos toques seguidos, cerca uno del otro y sin arrastrar);
     igual en el diapasón y en el teclado, el que esté a la vista */
  function bindScaleOpener(node){
    node.addEventListener('dblclick', function(e){ openScalesAt(e.clientX); });
    var down = null, last = null;
    node.addEventListener('pointerdown', function(e){
      if (e.pointerType === 'mouse') return;
      down = { id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp };
    });
    node.addEventListener('pointerup', function(e){
      if (e.pointerType === 'mouse' || !down || down.id !== e.pointerId) return;
      var d = down; down = null;
      if (Math.abs(e.clientX - d.x) > 12 || Math.abs(e.clientY - d.y) > 12 || e.timeStamp - d.t > 450){ last = null; return; }
      if (last && e.timeStamp - last.t < 380 && Math.abs(e.clientX - last.x) < 32 && Math.abs(e.clientY - last.y) < 32){ last = null; openScalesAt(e.clientX); }
      else last = { x:e.clientX, y:e.clientY, t:e.timeStamp };
    });
    node.addEventListener('pointercancel', function(){ down = null; last = null; });
  }
  bindScaleOpener(el.fb);
  bindScaleOpener(el.keyboardCard);
  window.addEventListener('resize', function(){ if (!el.scalesPanel.hidden) placeScales(); });
}

/* El diapasón ocupa, como máximo, el ancho de la hoja de la partitura y nunca más de BOARD_MAX_W (el ancho de la hoja en modo Compacta).
   En Ancho Completo la hoja es más ancha que eso: el diapasón conserva su tamaño y queda centrado bajo la hoja. Su alto sigue a su ancho (--bh6). */
var BOARD_MAX_W = 1240, TUNE_GUTTER = 62, TUNE_GUTTER_PHONE = 42;
function alignBoard(){
  var r = el.sheet.getBoundingClientRect(), root = document.documentElement.style;
  if (!(r.width > 0)) return;
  var dpr = window.devicePixelRatio || 1;
  var w = Math.min(r.width, BOARD_MAX_W), x = r.left + (r.width - w) / 2, gutter = isPhoneView() ? TUNE_GUTTER_PHONE : TUNE_GUTTER;
  /* con la afinación visible hacen falta unos 60 px a la izquierda del diapasón; en pantallas angostas (donde la hoja casi llega al borde)
     el diapasón se recorta por su lado izquierdo en lo justo para dejarles sitio */
  if (FB.tune && x < gutter){ w -= gutter - x; x = gutter; }
  x = Math.round(x * dpr) / dpr; w = Math.round(w * dpr) / dpr;      /* el borde izquierdo del diapasón cae en un píxel entero del dispositivo */
  root.setProperty('--sheet-x', x + 'px');
  root.setProperty('--sheet-w', w + 'px');
  snapBoard();
}
/* Trastes y patrón de las cuerdas gruesas con medidas enteras en píxeles del dispositivo: así todos los trastes miden lo mismo
   y el patrón es siempre rectángulo blanco, rectángulo negro y espacio, sin importar el tamaño de la pantalla ni el zoom.
   1u = una unidad de la imagen de referencia (traste 7u con 3u de luz; rectángulos del patrón 1u y periodo 5u). */
function snapBoard(){
  var b = el.board, nut = b.querySelector('.nut');
  if (!nut) return;
  var nw = nut.getBoundingClientRect().width, bw = b.getBoundingClientRect().width;
  if (!(nw > 0) || !(bw > 0)) return;
  var dpr = window.devicePixelRatio || 1, d = nw / 32 * dpr;          /* píxeles del dispositivo por unidad */
  var wireW = Math.max(1, Math.round(7 * d)), light = Math.max(0, Math.min(wireW - 1, Math.round(3 * d)));
  var rect = Math.max(1, Math.round(d)), gap = Math.max(1, Math.round(3 * d));
  /* cuerdas: alto entero (delgada 3u, gruesa 7u) y capas de luz (1u delgada; 2u arriba y 2u abajo en la gruesa) siempre con al menos 1 px de cuerpo */
  var thinH = Math.max(1, Math.round(3 * d)), thickH = Math.max(2, Math.round(7 * d));
  var tl = Math.max(1, Math.min(thinH, Math.round(d)));
  if (thinH > 1) tl = Math.min(tl, thinH - 1);
  var kl = Math.max(1, Math.round(2 * d)), kd = Math.max(1, Math.round(2 * d));
  while (kl + kd > thickH - 1 && (kl > 1 || kd > 1)){ if (kd >= kl && kd > 1) kd--; else kl--; }
  var st = b.style;
  st.setProperty('--tl', tl / dpr + 'px');
  st.setProperty('--kl', kl / dpr + 'px');
  st.setProperty('--kd', kd / dpr + 'px');
  st.setProperty('--fw', wireW / dpr + 'px');
  st.setProperty('--fl', light / dpr + 'px');
  st.setProperty('--pw', rect / dpr + 'px');
  st.setProperty('--pp', (2 * rect + gap) / dpr + 'px');
  var strs = el.strs.children, L = FB.layout, i;
  for (i = 0; L && i < strs.length && i < L.tops.length; i++){
    strs[i].style.top = Math.round(L.tops[i] * d) / dpr + 'px';
    strs[i].style.height = (L.th[i] <= 3 ? thinH : thickH) / dpr + 'px';
  }
  var wires = el.frets.children;
  for (i = 0; i < wires.length && i < FB.wires.length; i++){
    wires[i].style.left = Math.round(FB.wires[i] / FB.W * bw * dpr - wireW / 2) / dpr + 'px';
  }
}

/* Posición (cuerda, traste, nombre) de una nota en el diapasón, o null si no se puede dibujar. */
function notePos(note, staff){
  var n = staff.tuning.length;
  if (note.isPercussion || note.string < 1 || note.string > n) return null;
  var fret = note.fret + staff.capo;
  if (fret < 0 || fret > FB.wires.length) return null;
  var v = note.calculateRealValue(false, false);
  return { row:n - note.string, fret:fret, label:note.isDead ? 'x' : NOTE_NAMES[((v % 12) + 12) % 12] };
}

/* Todas las posiciones del compás (todas las voces). Se calcula una vez por compás. */
function barPositions(bar){
  var hit = FB.bars.get(bar);
  if (hit) return hit;
  var staff = bar.staff, out = [];
  if (staff.isStringed){
    bar.voices.forEach(function(voice){
      voice.beats.forEach(function(beat){
        if (beat.isRest) return;
        beat.notes.forEach(function(note){ var p = notePos(note, staff); if (p) out.push(p); });
      });
    });
  }
  FB.bars.set(bar, out);
  return out;
}

/* Marca en rojo lo que suena en la posición actual de la pista visible y, en blanco con texto rojo,
   el resto de las notas de ese compás. Si el teclado está activo en vez del diapasón, marca ahí la tecla de la nota activa (piano.js). */
function refreshFret(force, tick){
  if (typeof refreshPianoKeys === 'function') refreshPianoKeys(force, tick);
  if (!boardShown()) return;
  if (!S.api || !S.score || !FB.stringed){ if (!FB.stringed) return; showMarkers([]); return; }
  var cache = S.api.tickCache;
  if (!cache){ showMarkers([]); return; }
  if (force) FB.sig = null;
  var res = null;
  try { res = cache.findBeat(new Set([S.active]), tick == null ? S.api.tickPosition : tick); } catch (e) { res = null; }
  var cells = new Map(), bar = null;
  if (res){
    var items = res.beatLookup && res.beatLookup.highlightedBeats && res.beatLookup.highlightedBeats.length
      ? res.beatLookup.highlightedBeats.map(function(i){ return i.beat; }) : [res.beat];
    items.forEach(function(beat){
      var staff = beat.voice.bar.staff;
      if (staff.track.index !== S.active || !staff.isStringed) return;
      bar = bar || beat.voice.bar;
      if (beat.isRest) return;
      beat.notes.forEach(function(note){
        var p = notePos(note, staff);
        if (p) cells.set(p.row + ':' + p.fret, { row:p.row, fret:p.fret, label:p.label, active:true });
      });
    });
    if (!bar && res.masterBar && res.masterBar.masterBar){
      var st = S.score.tracks[S.active].staves[0];
      bar = st && st.bars[res.masterBar.masterBar.index] || null;
    }
  }
  var out = [];
  if (bar) barPositions(bar).forEach(function(p){
    var k = p.row + ':' + p.fret;
    if (!cells.has(k)) cells.set(k, { row:p.row, fret:p.fret, label:p.label, active:false });
  });
  cells.forEach(function(c){ out.push(c); });
  /* las inactivas primero: así las rojas quedan siempre por encima */
  out.sort(function(a, b){ return (a.active ? 1 : 0) - (b.active ? 1 : 0); });
  showMarkers(out);
}

