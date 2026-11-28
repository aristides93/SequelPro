/* ---------- pantalla encendida ----------
   En teléfonos y tabletas (pantalla táctil) la pantalla no se apaga mientras la página está a la vista, aunque no se toque nada durante un buen rato.
   Se usa el «Screen Wake Lock» del navegador; el sistema lo quita al ocultar la página (o con batería baja), así que se vuelve a pedir al volver y en el siguiente toque.
   Si el navegador no lo tiene (o la página no está en un contexto seguro), se reproduce en bucle un video diminuto, mudo y negro, que es lo que mantiene la pantalla encendida. */
var awake = { lock:null, video:null, pending:false, last:0 };
var AWAKE_MP4 = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAANDbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAm10cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHlbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAAAgABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABkG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAVBzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAK/+EAFmdCwArZHsBEAAADAAQAAAMAIDxImSABAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAAsEAAALBAAAABhzdHRzAAAAAAAAAAEAAAAIAAAQAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAIAAAAAQAAADRzdHN6AAAAAAAAAAAAAAAIAAACgAAAAAoAAAAKAAAACQAAAAkAAAAJAAAACQAAAAkAAAAUc3RjbwAAAAAAAAABAAADcwAAAGJ1ZHRhAAAAWm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALWlsc3QAAAAlqXRvbwAAAB1kYXRhAAAAAQAAAABMYXZmNjAuMTYuMTAwAAAACGZyZWUAAALJbWRhdAAAAm0GBf//adxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjQgcjMxMDggMzFlMTlmOSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjMgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0wIHJlZj0zIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDE6MHgxMTEgbWU9aGV4IHN1Ym1lPTcgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTEgOHg4ZGN0PTAgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MCB3ZWlnaHRwPTAga2V5aW50PTgga2V5aW50X21pbj0xIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9OCByYz1jcmYgbWJ0cmVlPTEgY3JmPTIzLjAgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IGlwX3JhdGlvPTEuNDAgYXE9MToxLjAwAIAAAAALZYiEBLyYoAA4o4AAAAAGQZo4CXqAAAAABkGaVAJeoAAAAAVBmmAS9QAAAAVBmoAS9QAAAAVBmqAS9QAAAAVBmsAR9QAAAAVBmuAQ9Q==';
var AWAKE_WEBM = 'data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAKEEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggEeTbuMU6uEHFO7a1OsggJu7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAwV0GNTGF2ZjYwLjE2LjEwMESJiECfQAAAAAAAFlSua8GuAQAAAAAAADjXgQFzxYhlFNHj63PXMZyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhA7msoDgibCBELqBEJqBAhJUw2f8c3OgY8CAZ8iaRaOHRU5DT0RFUkSHjUxhdmY2MC4xNi4xMDBzc9ZjwItjxYhlFNHj63PXMWfIoUWjh0VOQ09ERVJEh5RMYXZjNjAuMzEuMTAyIGxpYnZweGfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDIuMDAwMDAwMDAwAB9DtnVAyeeBAKOjgQAAgBACAJ0BKhAAEAAARwiFhYiFhIgCAgAMDWAA/v+rUICjlYEA+gCxAQABEBAAGAAYWC/0AAgAAKOVgQH0ALEBAAEQEAAYABhYL/QACAAAo5WBAu4AsQEAARAQABgAGFgv9AAIAACjlYED6ACxAQABEBAAGAAYWC/0AAgAAKOVgQTiALEBAAEQEAAYABhYL/QACAAAo5WBBdwAsQEAARAQABgAGFgv9AAIAACjlYEG1gCxAQABEBAUYABhYL/QACAAABxTu2uRu4+zgQC3iveBAfGCAZ/wgQM=';
function awakeWanted(){
  try { return window.matchMedia('(pointer:coarse)').matches; } catch (e) { return false; }
}
function awakeVideo(){
  var v = awake.video;
  if (!v){
    v = awake.video = document.createElement('video');
    v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('loop', ''); v.setAttribute('aria-hidden', 'true'); v.setAttribute('tabindex', '-1');
    v.muted = true; v.loop = true; v.playsInline = true;
    v.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:.01;pointer-events:none;z-index:-1';
    var a = document.createElement('source'); a.src = AWAKE_WEBM; a.type = 'video/webm';
    var b = document.createElement('source'); b.src = AWAKE_MP4; b.type = 'video/mp4';
    v.appendChild(a); v.appendChild(b);
    document.body.appendChild(v);
  }
  if (v.paused){ try { var pr = v.play(); if (pr && pr.catch) pr.catch(function(){}); } catch (e) {} }
}
function awakeRequest(force){
  if (!awakeWanted() || document.visibilityState === 'hidden') return;
  var now = Date.now();
  if (!force && now - awake.last < 2000) return;              /* no insistir en cada toque */
  awake.last = now;
  var wl = navigator.wakeLock;
  if (wl && wl.request){
    if (awake.lock || awake.pending) return;
    awake.pending = true;
    wl.request('screen').then(function(l){
      awake.pending = false; awake.lock = l;
      l.addEventListener('release', function(){ if (awake.lock === l) awake.lock = null; });
    }).catch(function(){ awake.pending = false; awake.lock = null; awakeVideo(); });
  } else {
    awakeVideo();
  }
}
function initAwake(){
  awakeRequest(true);
  document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') awakeRequest(true); });
  ['pointerdown', 'touchend', 'keydown'].forEach(function(t){ document.addEventListener(t, function(){ awakeRequest(false); }, true); });
  window.addEventListener('pageshow', function(){ awakeRequest(true); });
}

/* Teléfono: abajo de la pantalla hay una barra que siempre está pegada al borde. Cerrada, trae Pistas (izquierda) y el tiempo y el play (derecha);
   con el asa de arriba, o deslizándola hacia arriba, se expande ahí mismo y muestra BPM, Velocidad, Tono, Contador, Repetir y Loop (que en teléfono ya no están
   en la barra de arriba). Configuración queda arriba, hasta la derecha, a la altura del nombre. En pantallas más grandes todo vuelve a su lugar en la barra de herramientas.
   Los mismos botones cambian de sitio, así que conservan su id, sus atajos y sus menús. */
var BAR_Q = '(max-width:640px)';      /* pantalla angosta */
var LAND_Q = '(orientation:landscape) and (max-height:500px) and (pointer:coarse)';      /* teléfono acostado */
/* La barra de abajo es solo de pantallas angostas en vertical: con el teléfono acostado (LAND_Q) todo está en la barra de arriba, como en escritorio.
   Debe coincidir con la condición del CSS («@media (orientation:portrait), (min-height:501px), (pointer:fine), (pointer:none)» dentro del bloque de teléfono). */
function barsOnPhone(){ try { return window.matchMedia(BAR_Q).matches && !window.matchMedia(LAND_Q).matches; } catch (e) { return false; } }
var barsPhone = null;
function placeBars(){
  var phone = barsOnPhone();
  if (phone === barsPhone){ measureBar(); return; }
  barsPhone = phone;
  closeMenus();
  if (phone){
    if (el.tracksMenu.parentNode !== el.barMain) el.barMain.appendChild(el.tracksMenu);
    if (el.transport.parentNode !== el.barMain) el.barMain.appendChild(el.transport);
    if (el.rightGroup.parentNode !== el.barOptionsIn) el.barOptionsIn.appendChild(el.rightGroup);
    if (el.settingsBtn.parentNode !== el.nowWrap) el.nowWrap.appendChild(el.settingsBtn);
  } else {
    setSheet(false, true);
    if (el.rightGroup.parentNode !== el.toolbar) el.toolbar.insertBefore(el.rightGroup, el.seek);
    if (el.tracksMenu.parentNode !== el.rightGroup) el.rightGroup.insertBefore(el.tracksMenu, el.rightGroup.firstChild);
    if (el.transport.parentNode !== el.nowWrap) el.nowWrap.insertBefore(el.transport, el.libMenu.nextSibling);
    if (el.settingsBtn.parentNode !== el.rightGroup) el.rightGroup.appendChild(el.settingsBtn);
  }
  measureBar();
}
function measureBar(){
  var h = barsOnPhone() ? Math.round(el.bottomBar.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty('--bar-h', h + 'px');
}
/* alto con el que se ven todas las opciones; si la pantalla es muy baja, lo que deja ver la barra de arriba y la fila de Pistas */
var sheet = { open:false, drag:null, guard:false };
function sheetFull(){
  var room = window.innerHeight - el.toolbar.getBoundingClientRect().bottom - el.barGrip.offsetHeight - el.barMain.offsetHeight - 130;
  return Math.round(Math.min(el.barOptionsIn.offsetHeight, Math.max(120, room)));
}
function setSheet(open, instant){
  if (open && !barsOnPhone()) open = false;
  sheet.open = open;
  el.barGrip.setAttribute('aria-expanded', open ? 'true' : 'false');
  el.barGrip.setAttribute('aria-label', open ? 'Ocultar controles' : 'Mostrar más controles');
  el.barGrip.title = open ? 'Desliza hacia abajo para cerrar' : 'Desliza hacia arriba para ver más controles';
  if (open) el.barOptions.removeAttribute('inert'); else el.barOptions.setAttribute('inert', '');
  el.bottomBar.classList.toggle('is-open', open);
  if (instant){ el.barOptions.style.transition = 'none'; el.bottomBar.style.transition = 'none'; }
  setOptH(open ? sheetFull() : 0);
  if (instant){ void el.barOptions.offsetHeight; el.barOptions.style.transition = ''; el.bottomBar.style.transition = ''; }
}
/* alto de las opciones; --opt-h lo usa el CSS para que la barra se abra encima del diapasón sin empujarlo */
function setOptH(h){
  el.barOptions.style.height = h + 'px';
  el.bottomBar.style.setProperty('--opt-h', h + 'px');
}
function initSheet(){
  var bar = el.bottomBar, o = el.barOptions;
  /* el movimiento y la soltada se escuchan en la ventana mientras dura el gesto: con el ratón, el puntero sale de la barra al subir */
  function onMove(e){
    var d = sheet.drag;
    if (!d || e.pointerId !== d.id) return;
    var dy = d.y0 - e.clientY;
    if (!d.moved){
      if (Math.abs(dy) < 8) return;
      d.moved = true; d.full = sheetFull();
      closeMenus();
      if (!sheet.open) o.removeAttribute('inert');                 /* para que se vean mientras se desliza */
      bar.classList.add('is-drag');
      try { bar.setPointerCapture(e.pointerId); } catch (x) {}
    }
    setOptH(Math.round(Math.max(0, Math.min(d.full, d.h0 + dy))));
    d.pts.push({ t:e.timeStamp, y:e.clientY });
    while (d.pts.length > 2 && e.timeStamp - d.pts[0].t > 140) d.pts.shift();
    if (e.cancelable) e.preventDefault();
  }
  function onEnd(e){
    var d = sheet.drag;
    if (!d || e.pointerId !== d.id) return;
    sheet.drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    if (!d.moved) return;
    bar.classList.remove('is-drag');
    try { bar.releasePointerCapture(e.pointerId); } catch (x) {}
    sheet.guard = true; setTimeout(function(){ sheet.guard = false; }, 60);          /* el toque que sigue a un deslizamiento no pulsa botones */
    var first = d.pts[0], last = d.pts[d.pts.length - 1];
    var v = last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;          /* px/ms, positivo = hacia abajo */
    var cur = parseFloat(o.style.height) || 0;
    var open = Math.abs(v) > 0.3 ? v < 0 : cur > d.full / 2;
    setSheet(open);
  }
  bar.addEventListener('pointerdown', function(e){
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    sheet.drag = null;
    if (!barsOnPhone() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest && e.target.closest('.panel, input, select, textarea')) return;      /* menús y campos de texto: no inician el deslizamiento */
    sheet.drag = { id:e.pointerId, y0:e.clientY, h0:parseFloat(o.style.height) || 0, moved:false, full:0, pts:[{ t:e.timeStamp, y:e.clientY }] };
    window.addEventListener('pointermove', onMove, { passive:false });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  });
  bar.addEventListener('click', function(e){
    if (sheet.guard){ e.stopPropagation(); e.preventDefault(); }
  }, true);
  el.barGrip.addEventListener('click', function(){ closeMenus(); setSheet(!sheet.open); });
  /* Con la barra abierta, un toque fuera de ella la cierra (se desliza hacia abajo). Solo cuenta un toque: si el dedo se mueve (para desplazar la partitura) no se cierra.
     Si había un menú o Configuración abiertos, ese toque solo cierra a ese; la barra se cierra con el siguiente. */
  var outTap = null;
  document.addEventListener('pointerdown', function(e){
    outTap = null;
    if (!sheet.open || sheet.drag || !barsOnPhone()) return;
    var path = e.composedPath ? e.composedPath() : [];
    if (path.indexOf(bar) >= 0) return;
    outTap = { id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp, layer:anyMenuOpen() || !el.settingsPanel.hidden };
  }, true);
  document.addEventListener('pointerup', function(e){
    var o = outTap; outTap = null;
    if (!o || e.pointerId !== o.id || o.layer) return;
    if (Math.abs(e.clientX - o.x) > 10 || Math.abs(e.clientY - o.y) > 10 || e.timeStamp - o.t > 700) return;
    if (sheet.open && !sheet.drag) setSheet(false);
  }, true);
  document.addEventListener('pointercancel', function(){ outTap = null; }, true);
  if (window.ResizeObserver) new ResizeObserver(function(){ if (sheet.open && !sheet.drag) setOptH(sheetFull()); }).observe(el.barOptionsIn);
  window.addEventListener('resize', function(){ if (sheet.open && !sheet.drag) setOptH(sheetFull()); });
}
function initBars(){
  initSheet();
  placeBars();
  var q = null;
  try { q = window.matchMedia(BAR_Q); } catch (e) {}
  if (q){
    if (q.addEventListener) q.addEventListener('change', placeBars);
    else if (q.addListener) q.addListener(placeBars);
  }
  window.addEventListener('resize', measureBar);
  if (window.ResizeObserver) new ResizeObserver(measureBar).observe(el.bottomBar);
  var lq = null;
  try { lq = window.matchMedia(LAND_Q); } catch (e) {}
  if (lq){
    if (lq.addEventListener){ lq.addEventListener('change', applyLandscapeBoard); lq.addEventListener('change', placeBars); }
    else if (lq.addListener){ lq.addListener(applyLandscapeBoard); lq.addListener(placeBars); }
  }
}
function applyViewScale(){
  var k = viewK(), ph = isPhoneView();
  if (k === S.viewK && ph === S.viewPhone) return;
  S.viewK = k; S.viewPhone = ph;
  if (S.api && S.score){
    S.api.settings.display.scale = effScale();
    S.api.settings.display.padding = viewPadding();
    S.api.updateSettings();
    S.api.render();
  }
}
function setZoom(pct, noSave){
  pct = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, pct));
  S.zoom = pct;
  if (!noSave) saveSetting('lgp-zoom', String(pct));
  el.zoomLabel.textContent = pct + '%';
  el.zoomOut.disabled = !S.score || pct <= ZOOM_MIN;
  el.zoomIn.disabled = !S.score || pct >= ZOOM_MAX;
  el.zoomBtn.disabled = !S.score;
  el.zoomPanel.querySelectorAll('.opt').forEach(function(b){ b.setAttribute('aria-checked', Number(b.dataset.pct) === pct ? 'true' : 'false'); });
  if (S.api && S.score){
    S.api.settings.display.scale = effScale();
    S.api.updateSettings();
    S.api.render();
  }
}

