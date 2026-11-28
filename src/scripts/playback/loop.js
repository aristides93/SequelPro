/* ---------- Loop ---------- */
/* Selecciona un fragmento (por defecto, el compás actual) y lo repite. Las dos barras verdes se arrastran de nota en nota
   (con Mayús, de compás en compás); el mínimo son dos notas. La reproducción empieza siempre al inicio de la selección y,
   al llegar al final, vuelve a empezar. Se sale con el botón Loop o con Esc. Usa el rango de reproducción del motor
   (highlightPlaybackRange / applyPlaybackRangeFromHighlight), que es la forma prevista para selecciones con asas. */
var loop = { list:null, rows:null, barFirst:null, barLast:null, a:0, b:1, drag:null, last:null, layer:null, hA:null, hB:null, raf:0, down:null };
var LOOP_PAD = 14;                                              /* las barras sobresalen un poco del alto del compás */

function loopBounds(){ var r = S.api && S.api.renderer; return r && r.boundsLookup; }

/* Lista plana de los golpes (notas y silencios) de la pista visible, en orden, con su posición en pantalla. */
function buildLoopList(){
  var bl = loopBounds(), cache = S.api && S.api.tickCache;
  if (!bl || !cache) return null;
  var list = [], rows = [], barFirst = {}, barLast = {};
  bl.staffSystems.forEach(function(sys){
    var row = { first:list.length, last:-1, top:Infinity, bottom:-Infinity };
    sys.bars.forEach(function(mb){
      var bar = mb.bars && mb.bars[0];
      if (!bar) return;
      var vb = mb.visualBounds, rb = mb.realBounds;
      bar.beats.forEach(function(bb){
        var b = bb.beat;
        if (!b || b.voice.index !== 0 || b.isEmpty) return;
        var first = b.index === 0, last = b.index === b.voice.beats.length - 1, i = list.length;
        list.push({
          beat:b, mb:mb, bar:mb.index,
          xL: first ? rb.x : bb.realBounds.x,
          xR: last ? rb.x + rb.w : bb.realBounds.x + bb.realBounds.w,
          t0: cache.getBeatStart(b)
        });
        if (barFirst[mb.index] === undefined) barFirst[mb.index] = i;
        barLast[mb.index] = i;
        row.top = Math.min(row.top, vb.y); row.bottom = Math.max(row.bottom, vb.y + vb.h);
      });
    });
    row.last = list.length - 1;
    if (row.last >= row.first) rows.push(row);
  });
  if (!list.length) return null;
  loop.rows = rows; loop.barFirst = barFirst; loop.barLast = barLast;
  return list;
}

/* Índice (en la lista) del golpe que suena en un tick de reproducción. */
function loopIndexAt(tick){
  var L = loop.list, cache = S.api.tickCache, r = null, i;
  try { r = cache.findBeat(new Set([S.active]), tick); } catch (e) { r = null; }
  if (r && r.beat){
    for (i = 0; i < L.length; i++) if (L[i].beat === r.beat) return i;
  }
  var best = 0;
  for (i = 0; i < L.length; i++){ if (L[i].t0 <= tick) best = i; else break; }
  return best;
}

function loopFixMin(){
  var N = loop.list.length;
  loop.a = Math.max(0, Math.min(loop.a, N - 2));
  loop.b = Math.min(N - 1, Math.max(loop.b, loop.a + 1));
}

function ensureLoopLayer(){
  if (loop.layer && loop.layer.isConnected) return;
  var layer = document.createElement('div');
  layer.className = 'loop-layer';
  layer.setAttribute('aria-hidden', 'true');
  ['a', 'b'].forEach(function(w){
    var h = document.createElement('div');
    h.className = 'loop-handle';
    h.dataset.w = w;
    h.title = (w === 'a' ? 'Inicio' : 'Fin') + ' del loop: arrástralo (con Mayús, de compás en compás)';
    h.innerHTML = '<span class="loop-bar"></span><span class="loop-knob">' + ICON_PAN.replace('stroke-width="1.5"', 'stroke-width="1.9"') + '</span>';
    h.addEventListener('pointerdown', function(e){ loopDragStart(e, w); });
    h.addEventListener('pointermove', loopDragMove);
    h.addEventListener('pointerup', loopDragEnd);
    h.addEventListener('pointercancel', loopDragEnd);
    layer.appendChild(h);
    loop[w === 'a' ? 'hA' : 'hB'] = h;
  });
  el.host.appendChild(layer);
  loop.layer = layer;
}
function removeLoopLayer(){
  if (loop.layer && loop.layer.parentNode) loop.layer.parentNode.removeChild(loop.layer);
  loop.layer = loop.hA = loop.hB = null;
}

function placeLoopHandles(){
  var L = loop.list;
  if (!S.loopOn || !L || !loop.layer) return;
  var A = L[loop.a], B = L[loop.b];
  [[loop.hA, A.xL, A.mb], [loop.hB, B.xR, B.mb]].forEach(function(p){
    var vb = p[2].visualBounds;
    p[0].style.left = p[1] + 'px';
    p[0].style.top = (vb.y - LOOP_PAD) + 'px';
    p[0].style.height = (vb.h + LOOP_PAD * 2) + 'px';
  });
}

/* Solo el resaltado verde (sin tocar todavía lo que se reproduce) */
function loopHighlight(){
  var L = loop.list;
  S.api.highlightPlaybackRange(L[loop.a].beat, L[loop.b].beat);
}
/* Fija el fragmento que se reproduce: el cursor va al inicio y al llegar al final vuelve a empezar */
function loopCommit(){
  ramp.laps = 0;                                                 /* un fragmento nuevo vuelve a contar las vueltas */
  loopHighlight();
  S.api.applyPlaybackRangeFromHighlight();
}

function enterLoop(){
  var api = S.api;
  if (!api || !S.score || !S.ready || S.loopOn) return;
  var list = buildLoopList();
  if (!list || list.length < 2){ setMsg({ text:'Esta pista no tiene suficientes notas para hacer un loop.', kind:'info' }, 4000); return; }
  loop.list = list;
  /* si hay un fragmento seleccionado en la partitura, ese es el rango del loop; si no, el compás actual (el de la posición del cursor) */
  var sel = null;
  try { sel = api.playbackRange; } catch (e) { sel = null; }
  if (sel && sel.endTick > sel.startTick){
    loop.a = loopIndexAt(sel.startTick); loop.b = loopIndexAt(sel.endTick);
  } else {
    var cur = loopIndexAt(api.tickPosition), bar = list[cur].bar;
    loop.a = loop.barFirst[bar]; loop.b = loop.barLast[bar];
  }
  loopFixMin();                                                  /* una sola nota (o un compás de una sola nota) se amplía a dos */
  S.loopOn = true;
  document.body.classList.add('loop-on');
  el.loopModeBtn.setAttribute('aria-pressed', 'true');
  applyLooping();
  ensureLoopLayer();
  loopCommit();
  placeLoopHandles();
  revealBeat(list[loop.a].beat);
  renderPill();
  if (S.playing) rampStart();
}

function exitLoop(){
  if (!S.loopOn) return;
  rampEnd();
  S.loopOn = false;
  loop.drag = null; loop.list = null; loop.down = null;
  cancelAnimationFrame(loop.raf);
  document.body.classList.remove('loop-on', 'loop-drag');
  el.loopModeBtn.setAttribute('aria-pressed', 'false');
  removeLoopLayer();
  var api = S.api;
  if (api){
    try { api.playbackRange = null; api.clearPlaybackRangeHighlight(); } catch (e) {}   /* (el motor parchado también olvida la selección guardada) */
  }
  applyLooping();
  S.range = false;
  renderPill();
}

/* Se vuelve a dibujar después de cada renderizado (zoom, cambio de pista visible, tamaño de ventana…): las posiciones cambian. */
function refreshLoop(){
  if (!S.loopOn || !S.api) return;
  var list = buildLoopList();
  if (!list || list.length < 2){ exitLoop(); return; }
  loop.list = list;
  var r = S.api.playbackRange;
  if (r){ loop.a = loopIndexAt(r.startTick); loop.b = loopIndexAt(r.endTick); }
  loopFixMin();
  ensureLoopLayer();
  loopHighlight();
  placeLoopHandles();
}

/* ---- arrastre de las barras ---- */
function loopPick(x, y, which, shift){
  var L = loop.list, rows = loop.rows, ri = 0, bd = Infinity, i;
  for (i = 0; i < rows.length; i++){
    var r = rows[i], d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    if (d < bd){ bd = d; ri = i; }
  }
  var row = rows[ri], best = row.first, bx = Infinity;
  for (i = row.first; i <= row.last; i++){
    var dx = Math.abs(x - (which === 'a' ? L[i].xL : L[i].xR));
    if (dx < bx){ bx = dx; best = i; }
  }
  if (shift) best = which === 'a' ? loop.barFirst[L[best].bar] : loop.barLast[L[best].bar];
  return best;
}
function loopApplyPointer(){
  var d = loop.drag, p = loop.last;
  if (!d || !p || !loop.list) return;
  var hr = el.host.getBoundingClientRect();
  var idx = loopPick(p.cx - hr.left, p.cy - hr.top, d, p.shift), N = loop.list.length;
  if (d === 'a') loop.a = Math.max(0, Math.min(idx, loop.b - 1));
  else loop.b = Math.min(N - 1, Math.max(idx, loop.a + 1));
  loopHighlight();
  placeLoopHandles();
}
function loopDragStart(e, which){
  if (!S.loopOn || e.button > 0) return;
  e.preventDefault();
  loop.drag = which;
  loop.last = { cx:e.clientX, cy:e.clientY, shift:e.shiftKey };
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  e.currentTarget.classList.add('drag');
  document.body.classList.add('loop-drag');
  loopAutoScroll();
}
function loopDragMove(e){
  if (!loop.drag) return;
  loop.last = { cx:e.clientX, cy:e.clientY, shift:e.shiftKey };
  loopApplyPointer();
}
function loopShiftChanged(on){
  if (!loop.drag || !loop.last) return;
  loop.last.shift = on;
  loopApplyPointer();
}
function loopDragEnd(e){
  if (!loop.drag) return;
  loop.drag = null;
  cancelAnimationFrame(loop.raf);
  if (e.currentTarget && e.currentTarget.classList) e.currentTarget.classList.remove('drag');
  document.body.classList.remove('loop-drag');
  if (S.loopOn && loop.list){ loopCommit(); placeLoopHandles(); }
  focusScore();
}
/* al arrastrar cerca del borde de la partitura, esta se desplaza sola (así se puede seleccionar más de una línea) */
function loopAutoScroll(){
  cancelAnimationFrame(loop.raf);
  function tick(){
    if (!loop.drag) return;
    var vr = el.viewport.getBoundingClientRect(), y = loop.last ? loop.last.cy : -1, edge = 56, v = 0;
    if (y < vr.top + edge) v = -Math.min(14, (vr.top + edge - y) / 4 + 2);
    else if (y > vr.bottom - edge) v = Math.min(14, (y - (vr.bottom - edge)) / 4 + 2);
    if (v){ el.viewport.scrollTop += v; loopApplyPointer(); }
    loop.raf = requestAnimationFrame(tick);
  }
  loop.raf = requestAnimationFrame(tick);
}

/* Con el Loop activo, el motor no debe ver los clics sobre la partitura (cambiarían o borrarían la selección).
   Un clic simple sí mueve el cursor a esa nota, como siempre. */
function bindLoopMouse(){
  ['mousedown','mouseup','mousemove'].forEach(function(type){
    el.host.addEventListener(type, function(e){
      if (!S.loopOn) return;
      if (e.target.closest && e.target.closest('.loop-layer')) return;
      e.stopPropagation();
      if (e.button > 0) return;
      if (type === 'mousedown') loop.down = { x:e.clientX, y:e.clientY };
      else if (type === 'mouseup' && loop.down){
        var moved = Math.abs(e.clientX - loop.down.x) + Math.abs(e.clientY - loop.down.y);
        loop.down = null;
        if (moved > 6) return;
        var bl = loopBounds(), cache = S.api.tickCache, hr = el.host.getBoundingClientRect(), beat = null;
        try { beat = bl && bl.getBeatAtPos(e.clientX - hr.left, e.clientY - hr.top); } catch (err) { beat = null; }
        if (beat && cache){ S.api.tickPosition = cache.getBeatStart(beat); jumpCount(); }
      }
    }, true);
  });
}

/* Play / pausa (botón y barra espaciadora): con el Loop activo, la reproducción siempre empieza al inicio de la selección. */
function togglePlay(){
  var api = S.api;
  if (!api || !api.isReadyForPlayback) return;
  if (count.active){ cancelCount(); return; }                    /* durante la cuenta, play/pausa la cancela */
  if (count.on && !S.playing){ startCount(); return; }
  if (S.loopOn && !S.playing){
    var r = api.playbackRange;
    if (r) api.tickPosition = r.startTick;
  }
  api.playPause();
}

