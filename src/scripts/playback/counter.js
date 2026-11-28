/* ---------- Contador ---------- */
/* Con el botón Contador activo, al dar play primero suena una cuenta de un compás completo: tantos tics como indica el
   numerador del compás donde empieza la reproducción (4/4 → 4, 3/2 → 3, 7/8 → 7…), uno por cada pulso del denominador
   (negra en x/4, corchea en x/8…) al tempo de ese compás y con la velocidad de reproducción elegida. El primer tic es más agudo.
   Terminada la cuenta arranca la música. Play/pausa o Espacio durante la cuenta la cancelan. Los tics salen de Web Audio
   (programados con el reloj de audio, no con temporizadores), independientes del sintetizador de la partitura. */
var count = { on:false, active:false, ctx:null, timer:0, nodes:[] };

/* Compás (y su inicio en ticks de reproducción) que suena en un tick de reproducción.
   El motor devuelve «búsquedas» de compás (con el compás en .masterBar y su inicio en .start): se usa el compás de la partitura. */
function countBarAt(tick){
  var cache = S.api.tickCache, mbs = S.score.masterBars, mb = null, start = null, i;
  function fromLookup(lk){
    if (!lk) return;
    if (typeof lk.calculateDuration === 'function') mb = lk;
    else if (lk.masterBar && typeof lk.masterBar.calculateDuration === 'function'){ mb = lk.masterBar; if (typeof lk.start === 'number') start = lk.start; }
  }
  try { if (cache.findMasterBar) fromLookup(cache.findMasterBar(tick)); } catch (e) { mb = null; }
  if (!mb){
    try {
      var r = cache.findBeat(new Set([S.active]), tick);
      if (r){
        if (r.beat && r.beat.voice && r.beat.voice.bar) mb = r.beat.voice.bar.masterBar;
        if (mb && r.masterBar && typeof r.masterBar.start === 'number') start = r.masterBar.start;
      }
    } catch (e) { mb = null; }
  }
  if (!mb){ for (i = 0; i < mbs.length; i++){ if (mbs[i].start <= tick) mb = mbs[i]; else break; } }
  if (!mb) mb = mbs[0];
  return { mb:mb, start:start === null ? mb.start : start };
}
/* Tempo (BPM de negra) vigente al empezar en ese compás: el del archivo (o el que se puso en «Tempo») más los cambios de tempo anteriores */
function countTempoAt(bar, tick){
  var mbs = S.score.masterBars, bpm = S.score.tempo, dur = Math.max(1, bar.mb.calculateDuration()), pos = Math.min(1, Math.max(0, (tick - bar.start) / dur));
  for (var i = 0; i <= bar.mb.index && i < mbs.length; i++){
    var autos = mbs[i].tempoAutomations.slice().sort(function(a, b){ return a.ratioPosition - b.ratioPosition; });
    for (var j = 0; j < autos.length; j++){
      if (i < bar.mb.index || autos[j].ratioPosition <= pos + 1e-6) bpm = autos[j].value;
    }
  }
  return bpm;
}
/* Cantidad de tics y segundos entre uno y otro, con la velocidad con que va a sonar la pieza */
function countPlan(tick){
  if (!S.score) return null;
  var bar = countBarAt(tick), mb = bar.mb;
  var n = Math.max(1, Math.round(mb.timeSignatureNumerator)), den = Math.max(1, mb.timeSignatureDenominator);
  var bpm = countTempoAt(bar, tick);
  var speed = ((ramp.on && S.loopOn && !ramp.active) ? ramp.from : S.speed) / 100;      /* con el incremento de velocidad, la tanda arranca en «Desde» */
  if (!(bpm > 0) || !(speed > 0)) return null;
  return { n:n, gap:60 / bpm * (4 / den) / speed, bar:mb.index, bpm:bpm, num:n, den:den };
}
function countAudio(){
  if (!count.ctx){
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { count.ctx = new AC({ latencyHint:'interactive' }); } catch (e) { return null; }
  }
  if (count.ctx.state === 'suspended') { try { count.ctx.resume(); } catch (e) {} }
  return count.ctx;
}
function countClick(ctx, when, accent, gap){
  var o = ctx.createOscillator(), g = ctx.createGain(), len = Math.min(0.07, gap * 0.8);
  o.type = 'triangle';
  o.frequency.setValueAtTime(accent ? 1760 : 1175, when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(accent ? 0.9 : 0.6, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + len);
  o.connect(g); g.connect(ctx.destination);
  o.start(when); o.stop(when + len + 0.02);
  count.nodes.push(o);
  o.onended = function(){ var k = count.nodes.indexOf(o); if (k >= 0) count.nodes.splice(k, 1); try { o.disconnect(); g.disconnect(); } catch (e) {} };
}
function startCount(keep){
  var api = S.api;
  if (S.loopOn && !keep){ var r = api.playbackRange; if (r) api.tickPosition = r.startTick; }   /* con el Loop activo, se empieza en el inicio de la selección (salvo tras un clic dentro de ella) */
  var plan = null, ctx = null;
  try { plan = countPlan(api.tickPosition); ctx = plan && countAudio(); } catch (e) { console.error('Contador:', e); plan = null; }
  if (!plan || !ctx){ S.lapGap = false; api.playPause(); return; }  /* sin audio disponible, se reproduce sin contador */
  count.active = true; S.lapGap = false;
  refreshPlayIcon();
  var t0 = ctx.currentTime + 0.08, i;
  for (i = 0; i < plan.n; i++) countClick(ctx, t0 + i * plan.gap, i === 0, plan.gap);
  count.plan = plan; count.t0 = t0;
  var wait = (t0 + plan.n * plan.gap - ctx.currentTime) * 1000;
  count.timer = setTimeout(finishCount, Math.max(0, wait));
}
function finishCount(){
  if (!count.active) return;
  count.active = false; count.timer = 0;
  refreshPlayIcon();
  var api = S.api;
  if (api && api.isReadyForPlayback && !S.playing) api.play();
}
function cancelCount(keepRamp){
  if (!count.active) return;
  clearTimeout(count.timer); count.timer = 0;
  count.active = false;
  count.nodes.slice().forEach(function(o){ try { o.stop(); } catch (e) {} });
  S.lapGap = false;
  if (!S.playing && !keepRamp) rampEnd();                          /* cancelada entre dos vueltas: la tanda de velocidad termina */
  refreshPlayIcon();
}

/* Repeticiones con el Contador activo: cada vuelta (Repetir o Loop) debe empezar con la cuenta. Para eso el motor no se repite
   solo: al llegar al final del fragmento (o de la pieza) se detiene, el contador cuenta y, al terminar, se vuelve a reproducir
   desde el inicio. Sin el Contador, el motor se repite él mismo, sin pausa. */
function applyLooping(){
  if (S.api) S.api.isLooping = (S.loopOn || S.loop) && !count.on;
}
function onLapFinished(){
  rampLap();
  if (count.on && !count.active && (S.loopOn || S.loop)){
    S.lapGap = true;
    refreshPlayIcon();
    setTimeout(lapRestart, 0);
  }
}
/* Un clic en la partitura mientras suena la música (o durante una cuenta) lleva la reproducción a ese lugar. Con el Contador activo
   la música se detiene, suena la cuenta del compás donde se hizo clic (a su tempo) y la música sigue desde ahí. En pausa, el clic solo
   mueve el cursor, como siempre. En Loop, un clic fuera del fragmento cuenta desde el inicio del fragmento. */
function jumpCount(){
  var api = S.api;
  if (!count.on || !api || !api.isReadyForPlayback) return;
  if (!S.playing && !count.active) return;
  var target = api.tickPosition, keep = true;
  if (S.loopOn){
    var r = api.playbackRange;
    if (r && (target < r.startTick || target >= r.endTick)){ keep = false; target = r.startTick; }
  }
  if (count.active){                                                /* clic durante una cuenta: se cuenta de nuevo, ahora en el lugar nuevo */
    cancelCount(true);
    if (!keep) try { api.tickPosition = target; } catch (e) {}
    startCount(true);
    return;
  }
  S.lapGap = true;                                                  /* la tanda de velocidad (si hay) sigue: no termina por esta pausa */
  refreshPlayIcon();
  try { api.pause(); } catch (e) {}
  /* el reproductor termina de pausar un instante después y, si se le acaba de mover la posición, la devuelve al punto donde sonaba:
     la posición se vuelve a fijar cuando ya está pausado */
  setTimeout(function(){
    if (!S.lapGap || count.active) return;                          /* ya se canceló, o ya empezó otra cuenta */
    S.lapGap = false;
    if (!api.isReadyForPlayback){ refreshPlayIcon(); rampEnd(); return; }
    try { api.tickPosition = target; } catch (e) {}
    if (count.on) startCount(true); else api.play();
  }, 100);
}
function lapRestart(){
  if (!S.lapGap) return;
  S.lapGap = false;
  var api = S.api;
  if (!api || !api.isReadyForPlayback || !count.on || !(S.loopOn || S.loop)){ refreshPlayIcon(); rampEnd(); return; }
  var r = api.playbackRange;
  try { api.tickPosition = r ? r.startTick : 0; } catch (e) {}
  startCount();
}

