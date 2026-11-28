/* ---------- arranque del motor ---------- */
/* El motor de alphaTab (vendor/alphatab/alphaTab.min.js) se carga con una
   etiqueta <script> normal antes que este archivo (ver index.html), así que
   aquí solo se inicializa la API con la ruta real de sus recursos. */
function init(){
  var at = window.alphaTab;
  var settings = new at.Settings();
  settings.core.scriptFile = new URL('vendor/alphatab/alphaTab.min.js', document.baseURI).href;
  settings.core.smuflFontSources = new Map([[ at.FontFileFormat.Woff2, new URL('assets/fonts/bravura/Bravura.woff2', document.baseURI).href ]]);
  settings.player.playerMode = at.PlayerMode.EnabledSynthesizer;
  settings.player.enableCursor = true;
  settings.player.enableUserInteraction = true;
  settings.player.scrollElement = el.viewport;
  settings.player.scrollOffsetY = -70;
  S.viewK = viewK(); S.viewPhone = isPhoneView();
  settings.display.scale = effScale();
  settings.display.padding = viewPadding();
  S.scoreDark = S.theme === 'dark';
  paintScoreColors(settings, S.scoreDark);

  var api = new at.AlphaTabApi(el.host, settings);
  S.api = api;
  if (!api.loadSoundFont(new URL('assets/soundfonts/default.sf2', document.baseURI).href, false)) console.error('No se pudo cargar el banco de sonidos');

  api.renderFinished.on(function(){
    if (S.msg && S.msg.kind === 'busy'){
      if (S.ready) setMsg(null); else setMsg({ text:'Preparando el sonido…', kind:'busy' });
    }
  });
  api.playerReady.on(function(){
    S.ready = true;
    el.play.disabled = false;
    el.seek.disabled = false;
    el.loopBtn.disabled = false;
    el.loopModeBtn.disabled = false;
    el.loopMenuBtn.disabled = false;
    el.tempoInput.disabled = false;
    if (S.msg && S.msg.kind === 'busy') setMsg(null);
    /* si el sonido se recargó por un cambio de tempo, se vuelve al mismo punto y, si sonaba, se sigue reproduciendo */
    var back = S.resume; S.resume = null;
    /* alphaTab fija el volumen de la pista visible justo después de este aviso: se reaplica en el siguiente turno */
    setTimeout(function(){
      syncMix(); refreshFret(true); refreshTrackNow(true);
      /* al regenerar el audio el reproductor olvida el fragmento seleccionado (Loop o Repetir): se le vuelve a dar */
      try { var pr = api.playbackRange; if (pr && (S.loopOn || S.range)) api.playbackRange = { startTick:pr.startTick, endTick:pr.endTick }; } catch (e) {}
      if (back){
        try { api.tickPosition = back.tick; } catch (e) {}
        if (back.play) api.play();
      }
    }, 0);
  });
  api.playerStateChanged.on(function(e){
    S.playing = e.state === 1;
    if (S.playing){ S.holdTop = false; S.lapGap = false; rampStart(); }
    else if (!S.lapGap && !count.active) rampEnd();          /* entre una vuelta y la siguiente (con contador) la tanda de velocidad sigue */
    refreshPlayIcon();
  });
  api.beatMouseUp.on(function(){ jumpCount(); });  /* clic (o selección) en la partitura: con el Contador activo, ahí también suena la cuenta */
  api.playerFinished.on(onLapFinished);           /* el reproductor avisa al terminar cada vuelta (o al llegar al final de la pieza) */
  api.playerPositionChanged.on(function(e){
    S.endTime = e.endTime;
    el.time.innerHTML = '<b>' + fmt(e.currentTime) + '</b> / ' + fmt(e.endTime);
    if (!S.scrubbing && e.endTime > 0){
      el.seek.value = Math.round(e.currentTime / e.endTime * 1000);
      setSeekFill();
    }
    refreshFret(false, e.currentTick);
    refreshTrackNow(false, e.currentTick);
  });
  api.postRenderFinished.on(function(){
    settleKeepScroll();
    refreshFret(true);
    refreshLoop();
  });
  api.playbackRangeChanged.on(function(e){
    S.range = !!e.playbackRange;
    renderPill();
  });

  el.play.innerHTML = ICON_PLAY;
  bindUi();
  setMsg(null);
}

/* El botón de play muestra «pausa» mientras suena la música y también durante la cuenta del contador (así se puede cancelar). */
function refreshPlayIcon(){
  var on = S.playing || count.active || S.lapGap;
  el.play.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
  var label = on ? 'Pausar' : 'Reproducir';
  el.play.setAttribute('aria-label', label);
}

