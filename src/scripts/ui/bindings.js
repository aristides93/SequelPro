/* ---------- foco ---------- */
/* Tras usar un control con el mouse, el foco vuelve a la partitura para que la barra
   espaciadora siempre reproduzca o pause (y no active el último botón pulsado). */
var usingPointer = false;
function focusScore(){ el.viewport.focus({ preventScroll:true }); }

/* ---------- interfaz ---------- */
function bindUi(){
  var api = S.api;

  buildSpeedList();
  setSpeed(S.speed);
  el.speedDown.addEventListener('click', function(){ setSpeed(S.speed - SPEED_STEP); });
  el.speedUp.addEventListener('click', function(){ setSpeed(S.speed + SPEED_STEP); });
  el.speedBtn.addEventListener('click', function(){ toggleMenu('speed'); });

  setPitch(S.pitch);
  el.pitchDown.addEventListener('click', function(){ setPitch(S.pitch - PITCH_STEP); });
  el.pitchUp.addEventListener('click', function(){ setPitch(S.pitch + PITCH_STEP); });
  el.pitchBtn.addEventListener('click', function(){ toggleMenu('pitch'); });

  el.play.addEventListener('click', togglePlay);
  el.countBtn.addEventListener('click', toggleCount);

  el.seek.addEventListener('input', function(){
    S.scrubbing = true;
    setSeekFill();
    if (S.endTime > 0) api.timePosition = Number(el.seek.value) / 1000 * S.endTime;
  });
  el.seek.addEventListener('change', function(){ S.scrubbing = false; });
  el.seek.addEventListener('pointerup', function(){ S.scrubbing = false; });

  el.loopBtn.addEventListener('click', toggleRepeat);

  el.loopModeBtn.addEventListener('click', function(){
    if (S.loopOn) exitLoop(); else enterLoop();
    focusScore();
  });
  bindLoopMouse();
  bindRamp();

  bindTempo();
  buildZoomList();
  try {
    var zs = parseInt(localStorage.getItem('lgp-zoom'), 10);
    if (zs >= ZOOM_MIN && zs <= ZOOM_MAX) S.zoom = Math.round(zs / ZOOM_STEP) * ZOOM_STEP;      /* el zoom que dejó la persona se recuerda; por defecto 100 % */
  } catch (e) {}
  setZoom(S.zoom, true);
  el.zoomIn.addEventListener('click', function(){ setZoom(S.zoom + ZOOM_STEP); });
  el.zoomOut.addEventListener('click', function(){ setZoom(S.zoom - ZOOM_STEP); });
  el.zoomBtn.addEventListener('click', function(){ toggleMenu('zoom'); });
  /* pantalla que cambia de ancho (girar el teléfono, cambiar el tamaño de la ventana): la escala de la partitura se reajusta */
  var viewTimer = 0;
  window.addEventListener('resize', function(){ clearTimeout(viewTimer); viewTimer = setTimeout(applyViewScale, 160); });
  initBars();
  initAwake();
  bindScales();

  el.tracksBtn.addEventListener('click', function(){ toggleMenu('tracks'); });
  bindLibrary();
  el.detailsSwitch.addEventListener('click', function(){ setDetails(!S.details); });
  bindTheme();
  bindSheetMode();
  bindLibStr();
  bindBoardSettings();
  applyLandscapeBoard();                /* si la página se abre con el teléfono acostado, el diapasón empieza apagado */
  el.settingsBtn.addEventListener('click', toggleSettings);
  el.settingsClose.addEventListener('click', closeSettings);
  el.keysLink.addEventListener('click', function(){ setSettingsView('keys'); if (!usingPointer) el.settingsBack.focus(); });
  el.settingsBack.addEventListener('click', function(){ setSettingsView('main'); if (!usingPointer) el.keysLink.focus(); });
  buildKeysView();
  initTips();
  /* acordeón: solo una sección extendida a la vez */
  var heads = [].slice.call(el.settingsPanel.querySelectorAll('.set-head'));
  function setSection(h, open){
    h.setAttribute('aria-expanded', open ? 'true' : 'false');
    $(h.getAttribute('aria-controls')).hidden = !open;
  }
  heads.forEach(function(h){
    h.addEventListener('click', function(){
      var open = h.getAttribute('aria-expanded') === 'true';
      heads.forEach(function(o){ if (o !== h) setSection(o, false); });
      setSection(h, !open);
      if (!open) h.scrollIntoView({ block:'nearest' });
    });
  });
  window.addEventListener('resize', function(){ if (!el.settingsPanel.hidden) placeDrawer(); });
  if (window.ResizeObserver) new ResizeObserver(function(){ if (!el.settingsPanel.hidden) placeDrawer(); }).observe(el.toolbar);
  /* Se cierra al pulsar fuera. Se usa pointerdown (no click) para que arrastrar un slider y soltar fuera del menú no lo cierre. */
  document.addEventListener('pointerdown', function(e){
    var path = e.composedPath ? e.composedPath() : [];
    if (libPopOpen() && path.indexOf(el.libPop) < 0 && path.indexOf(el.libFilterTun) < 0 && path.indexOf(el.libFilterStr) < 0) libPopClose(false, true);
    Object.keys(menus).forEach(function(k){
      var m = menus[k];
      if (!m.panel.hidden && path.indexOf(m.panel) < 0 && path.indexOf(m.btn) < 0) closeMenus();
    });
    /* dentro del menú del Loop, pulsar fuera de una lista abierta la cierra */
    if (anySubOpen() && !Object.keys(subs).some(function(k){ return path.indexOf(subs[k].list) >= 0 || path.indexOf(subs[k].btn) >= 0; })) closeSubs();
    /* el panel de Configuración también se cierra al pulsar fuera de él (el botón de Configuración lo abre y cierra por su cuenta) */
    if (!el.settingsPanel.hidden && path.indexOf(el.settingsPanel) < 0 && path.indexOf(el.settingsBtn) < 0) closeSettings();
  }, true);

  function pickFile(){ el.file.value = ''; el.file.click(); }
  el.libMoreBtn.addEventListener('click', function(){ toggleMenu('libmore'); });
  el.uploadBtn.addEventListener('click', function(){ closeMenus(); pickFile(); });
  el.downloadBtn.addEventListener('click', function(){ closeMenus(); focusScore(); downloadTab(); });
  el.emptyOpen.addEventListener('click', pickFile);
  el.emptyLib.addEventListener('click', function(){ openMenu('lib'); });
  el.file.addEventListener('change', function(){ openFile(el.file.files && el.file.files[0]); });

  document.addEventListener('keyup', function(e){ if (e.key === 'Shift' && loop.drag) loopShiftChanged(false); });
  document.addEventListener('keydown', function(e){
    /* si se maneja un control con el teclado (Tab o flechas), el foco ya no se devuelve a la partitura */
    if (e.key === 'Tab' || e.key === 'Enter' || e.key.indexOf('Arrow') === 0 || e.key === 'Home' || e.key === 'End') usingPointer = false;
    if (e.key === 'Escape' && libPopOpen()){          /* en la Biblioteca, primero se cierra la lista del filtro y, con otro Esc, la ventana */
      libPopClose(!usingPointer);
      if (usingPointer) el.libSearch.focus({ preventScroll:true });
      return;
    }
    if (e.key === 'Escape' && anySubOpen()){          /* primero se cierra la lista desplegable y, con otro Esc, el menú */
      var sb = subs[Object.keys(subs).filter(function(k){ return !subs[k].list.hidden; })[0]].btn;
      closeSubs();
      if (!usingPointer && document.activeElement !== el.rampLaps) sb.focus(); else focusScore();
      return;
    }
    if (e.key === 'Escape' && anyMenuOpen()){ closeMenus(); focusScore(); return; }
    if (e.key === 'Escape' && !el.settingsPanel.hidden){
      if (!el.keysView.hidden){ setSettingsView('main'); if (!usingPointer) el.keysLink.focus(); else focusScore(); return; }   /* en «Atajos de teclado», Esc vuelve a Configuración */
      closeSettings(); focusScore(); return;
    }
    if (e.key === 'Escape' && S.loopOn && e.target !== el.tempoInput){ exitLoop(); focusScore(); return; }
    if (e.key === 'Shift' && loop.drag) loopShiftChanged(true);
    tipClear();
    if (handleHotkeys(e)) return;
    var lst = document.activeElement && document.activeElement.closest && document.activeElement.closest('.speed-panel, .sub-list, .lib-more');
    if (lst && !lst.hidden && ['ArrowDown','ArrowUp','Home','End'].indexOf(e.key) >= 0){
      e.preventDefault();
      var opts = [].slice.call(lst.querySelectorAll('.opt:not(:disabled)')), k = opts.indexOf(document.activeElement);
      k = e.key === 'Home' ? 0 : e.key === 'End' ? opts.length - 1 : Math.min(opts.length - 1, Math.max(0, k + (e.key === 'ArrowDown' ? 1 : -1)));
      opts[k].focus();
      return;
    }
    /* flechas izquierda / derecha: nota anterior / siguiente (los controles con flechas propias no se tocan) */
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey){
      if (anyMenuOpen()) return;
      if (e.target && e.target.closest && e.target.closest('input, select, textarea, [contenteditable], .drawer')) return;
      if (!S.score || !api.isReadyForPlayback) return;
      e.preventDefault();
      stepNote(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'o' || e.key === 'O')){ e.preventDefault(); pickFile(); return; }
    if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey){
      if (e.target && e.target.closest && e.target.closest('button, select, input, a')) return;
      e.preventDefault();
      togglePlay();
    }
  });

  /* Al abrir un archivo, alphaTab salta al cursor y tapa el título: se mantiene el inicio
     visible hasta que la persona interactúe (clic, rueda, teclado, tacto) o se reproduzca. */
  function releaseTop(){ S.holdTop = false; }
  ['pointerdown','wheel','touchstart','keydown'].forEach(function(ev){ document.addEventListener(ev, releaseTop, { capture:true, passive:true }); });
  el.viewport.addEventListener('scroll', function(){ if (S.holdTop && el.viewport.scrollTop !== 0) el.viewport.scrollTop = 0; });

  document.addEventListener('pointerdown', function(){ usingPointer = true; }, true);
  document.addEventListener('click', function(){
    if (!usingPointer) return;
    var a = document.activeElement;
    if (a === el.tempoInput || a === el.rampLaps || a === el.libSearch || a === el.scaleSearch) return;    /* los campos de tempo, de vueltas y de búsqueda conservan el foco para poder escribir */
    if (a && a.closest && a.closest('.lib-pop')) return;                             /* y la lista de filtros de la Biblioteca, para moverse con el teclado */
    if (a && a !== el.viewport && a !== document.body && a.closest && a.closest('.toolbar, .bottombar, .panel, .drawer')) focusScore();
  });

  var depth = 0;
  window.addEventListener('dragenter', function(e){ e.preventDefault(); depth++; document.body.classList.add('dragging'); });
  window.addEventListener('dragover', function(e){ e.preventDefault(); });
  window.addEventListener('dragleave', function(){ depth = Math.max(0, depth - 1); if (!depth) document.body.classList.remove('dragging'); });
  window.addEventListener('drop', function(e){
    e.preventDefault(); depth = 0; document.body.classList.remove('dragging');
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) openFile(f);
  });
}

S.theme = THEMES.indexOf(document.documentElement.dataset.theme) >= 0 ? document.documentElement.dataset.theme : 'light';
buildFretboard();
buildPiano();
alignBoard();
window.addEventListener('resize', alignBoard);
if (window.ResizeObserver){ var roAlign = new ResizeObserver(alignBoard); roAlign.observe(el.sheet); roAlign.observe(el.viewport); }
setMsg({ text:'Iniciando…', kind:'busy' });
try {
  init();
} catch (err) {
  console.error(err);
  setMsg({ text:'No se pudo iniciar el programa: ' + err.message, kind:'error' });
}
