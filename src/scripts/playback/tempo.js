/* ---------- tempo ---------- */
/* El tempo del archivo vive en las automatizaciones de tempo de cada compás. Al editarlo se escalan todas
   (así los cambios de tempo de la canción se conservan en proporción), se regenera el audio y se vuelve a dibujar
   la partitura para que el «♩ = N» impreso también cambie. La Velocidad sigue actuando encima de este tempo. */
var TEMPO_MIN = 20, TEMPO_MAX = 400;
function fmtTempo(n){ return String(Math.round(n * 100) / 100); }
function parseTempo(txt){
  var m = /^\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:bpm)?\s*$/i.exec(String(txt));
  return m ? parseFloat(m[1].replace(',', '.')) : NaN;
}
function initTempo(score){
  var list = [];
  score.masterBars.forEach(function(mb){ mb.tempoAutomations.forEach(function(a){ list.push({ a:a, v:a.value }); }); });
  S.tempoList = list;
  S.tempoBase = score.tempo;
  S.tempo = score.tempo;
  S.resume = null;
  clearTimeout(S.tempoTimer);
  el.tempoInput.disabled = true;           /* se habilita cuando el sonido está listo */
  showTempo();
}
function showTempo(){
  var changed = Math.abs(S.tempo - S.tempoBase) > 0.0005;
  el.tempoInput.value = S.score ? fmtTempo(S.tempo) : '';
  el.tempoBox.dataset.changed = changed ? 'true' : 'false';
}
function applyTempo(bpm){
  var api = S.api, score = S.score;
  if (!api || !score || !S.ready) { showTempo(); return; }
  bpm = Math.min(Math.max(TEMPO_MAX, S.tempoBase), Math.max(Math.min(TEMPO_MIN, S.tempoBase), bpm));
  if (Math.abs(bpm - S.tempo) < 0.0005){ showTempo(); return; }
  var first = score.masterBars[0];
  if (first && !first.tempoAutomations.length){            /* el archivo no traía tempo: se crea el inicial */
    try {
      var au = window.alphaTab.model.Automation.buildTempoAutomation(false, 0, S.tempoBase, 0);
      first.tempoAutomations.push(au);
      S.tempoList.unshift({ a:au, v:S.tempoBase });
    } catch (e) { showTempo(); return; }
  }
  var ratio = bpm / S.tempoBase;
  S.tempoList.forEach(function(x){ x.a.value = Math.round(x.v * ratio * 1000) / 1000; });
  S.tempo = bpm;
  showTempo();
  if (!S.resume) S.resume = { tick:api.tickPosition, play:S.playing };
  api.loadMidiForScore();                                   /* regenera el audio (detiene la reproducción un instante) */
  rerenderKeepingScroll();                                  /* vuelve a enviar la partitura para actualizar el «♩ = N» */
}
function commitTempo(){
  var v = parseTempo(el.tempoInput.value);
  if (!isFinite(v) || v <= 0){ showTempo(); return; }
  applyTempo(v);
}
function bindTempo(){
  var inp = el.tempoInput;
  inp.addEventListener('focus', function(){ inp.select(); });
  inp.addEventListener('input', function(){
    var clean = inp.value.replace(/[^\d.,]/g, '');
    if (clean !== inp.value) inp.value = clean;
  });
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){
      e.preventDefault(); clearTimeout(S.tempoTimer); commitTempo(); focusScore();
    } else if (e.key === 'Escape'){
      e.preventDefault(); e.stopPropagation(); clearTimeout(S.tempoTimer); showTempo(); focusScore();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){
      e.preventDefault();
      var cur = parseTempo(inp.value); if (!isFinite(cur)) cur = S.tempo;
      var next = Math.round(cur) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1);
      next = Math.min(Math.max(TEMPO_MAX, S.tempoBase), Math.max(Math.min(TEMPO_MIN, S.tempoBase), next));
      inp.value = fmtTempo(next);
      clearTimeout(S.tempoTimer);
      S.tempoTimer = setTimeout(commitTempo, 450);          /* varias pulsaciones seguidas se aplican de una vez */
    }
  });
  inp.addEventListener('blur', function(){ clearTimeout(S.tempoTimer); commitTempo(); });
  /* doble clic en «BPM»: vuelve al tempo original de la canción */
  el.tempoUnit.addEventListener('dblclick', function(e){
    e.preventDefault();
    if (!S.score) return;
    clearTimeout(S.tempoTimer);
    applyTempo(S.tempoBase);
    focusScore();
  });
}

