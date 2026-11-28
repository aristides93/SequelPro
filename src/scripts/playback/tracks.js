/* ---------- pistas ---------- */
function trackName(t, i){ return (t.name && t.name.trim()) || t.shortName || ('Pista ' + (i + 1)); }

/* Iconos de instrumento (estilo Lucide, licencia ISC: © Lucide Contributors / Cole Bemis; el del bajo es propio, vertical para distinguirlo de la guitarra) */
var INSTR = {
  guitar:{ label:'Guitarra',      svg:'<path d="m11.9 12.1 4.514-4.514"/><path d="M20.1 2.3a1 1 0 0 0-1.4 0l-1.114 1.114A2 2 0 0 0 17 4.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 17.828 7h1.344a2 2 0 0 0 1.414-.586L21.7 5.3a1 1 0 0 0 0-1.4z"/><path d="m6 16 2 2"/><path d="M8.2 9.9C8.7 8.8 9.8 8 11 8c2.8 0 5 2.2 5 5 0 1.2-.8 2.3-1.9 2.8l-.9.4A2 2 0 0 0 12 18a4 4 0 0 1-4 4c-3.3 0-6-2.7-6-6a4 4 0 0 1 4-4 2 2 0 0 0 1.8-1.2z"/><circle cx="11.5" cy="12.5" r=".5" fill="currentColor"/>' },
  bass:  { label:'Bajo',          svg:'<path d="M10.6 1.5h2.8v4h-2.8z"/><path d="M12 5.5V14"/><path d="M9.4 11.8l.1 3.4C7.3 16 6.4 17.6 6.8 19.6c.4 1.9 2.4 2.7 5.2 2.7s4.8-.8 5.2-2.7c.4-2-.5-3.6-2.7-4.4l.1-3.4"/><path d="M9.6 18.6h4.8"/>' },
  drums: { label:'Batería',       svg:'<path d="m2 2 8 8"/><path d="m22 2-8 8"/><ellipse cx="12" cy="9" rx="10" ry="5"/><path d="M7 13.4v7.9"/><path d="M12 14v8"/><path d="M17 13.4v7.9"/><path d="M2 9v8a10 5 0 0 0 20 0V9"/>' },
  keys:  { label:'Teclado',       svg:'<path d="M18.5 8c-1.4 0-2.6-.8-3.2-2A6.87 6.87 0 0 0 2 9v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8.5C22 9.6 20.4 8 18.5 8"/><path d="M2 14h20"/><path d="M6 14v4"/><path d="M10 14v4"/><path d="M14 14v4"/><path d="M18 14v4"/>' },
  synth: { label:'Sintetizador',  svg:'<path d="M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2"/>' },
  voice: { label:'Voz',           svg:'<path d="m11 7.601-5.994 8.19a1 1 0 0 0 .1 1.298l.817.818a1 1 0 0 0 1.314.087L15.09 12"/><path d="M16.5 21.174C15.5 20.5 14.372 20 13 20c-2.058 0-3.928 2.356-6 2-2.072-.356-2.775-3.369-1.5-4.5"/><circle cx="16" cy="7" r="5"/>' },
  other: { label:'Instrumento',   svg:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' }
};
/* Tipo de instrumento a partir del programa MIDI (General MIDI), el canal de percusión y la afinación de la pista. */
function instrumentInfo(t){
  var st = t.staves && t.staves[0], pb = t.playbackInfo || {}, prog = pb.program;
  var strings = st && st.isStringed && st.tuning ? st.tuning.length : 0;
  var name = ((t.name || '') + ' ' + (t.shortName || '')).toLowerCase();
  var kind = 'other';
  if ((st && st.isPercussion) || pb.primaryChannel === 9) kind = 'drums';
  else if (prog >= 32 && prog <= 39) kind = 'bass';
  else if (strings && strings <= 5 && /\b(bass|bajo|baixo|basse)\b/.test(name)) kind = 'bass';
  else if (prog >= 24 && prog <= 31) kind = 'guitar';
  else if (strings && prog >= 104 && prog <= 106) kind = 'guitar';
  else if (prog <= 23) kind = 'keys';
  else if (prog >= 52 && prog <= 54) kind = 'voice';
  else if (prog >= 80 && prog <= 103) kind = 'synth';
  var text = INSTR[kind].label;
  if (kind === 'guitar' && strings >= 7) text += ' de ' + strings + ' cuerdas';
  else if (kind === 'bass' && strings >= 5) text += ' de ' + strings + ' cuerdas';
  return { kind:kind, text:text, label:INSTR[kind].label };
}

function buildTracks(){
  var score = S.score, list = el.tracksList;
  list.replaceChildren();
  if (!score) return;
  score.tracks.forEach(function(t, i){
    var li = document.createElement('li');
    li.className = 'track' + (i === S.active ? ' is-active' : '');

    var pick = document.createElement('button');
    pick.type = 'button'; pick.className = 'track-pick';
    pick.setAttribute('role', 'menuitemradio');
    pick.setAttribute('aria-checked', i === S.active ? 'true' : 'false');
    var radio = document.createElement('span'); radio.className = 'radio';
    var name = document.createElement('span'); name.className = 'track-name'; name.textContent = trackName(t, i);
    var info = instrumentInfo(t);
    var meta = document.createElement('span'); meta.className = 'track-meta'; meta.title = info.label;
    meta.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + INSTR[info.kind].svg + '</svg>';
    var metaText = document.createElement('span'); metaText.textContent = info.text; meta.appendChild(metaText);
    /* indicador junto al nombre: aparece solo si la pista tiene algo que sonar en el compás actual (lo actualiza refreshTrackNow) */
    var now = document.createElement('span'); now.className = 'track-now'; now.hidden = true;
    now.dataset.tip = 'trackNow'; now.setAttribute('role', 'img'); now.setAttribute('aria-label', 'Suena en este compás');
    now.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="7" width="2.6" height="7" rx="1.3"/><rect x="6.7" y="2" width="2.6" height="12" rx="1.3"/><rect x="11.4" y="5" width="2.6" height="9" rx="1.3"/></svg>';
    var title = document.createElement('span'); title.className = 'track-title';
    title.appendChild(name); title.appendChild(now);
    var text = document.createElement('span'); text.className = 'track-text';
    text.appendChild(title); text.appendChild(meta);
    pick.appendChild(radio); pick.appendChild(text);
    pick.addEventListener('click', function(){ showTrack(i); });

    var mute = document.createElement('button');
    mute.type = 'button'; mute.className = 'chip mute'; mute.textContent = 'Mute';
    mute.setAttribute('aria-pressed', S.muted.has(i) ? 'true' : 'false');
    mute.dataset.tip = 'chipMute';
    mute.addEventListener('click', function(){ toggleMix(i, 'mute'); });

    var solo = document.createElement('button');
    solo.type = 'button'; solo.className = 'chip solo'; solo.textContent = 'Solo';
    solo.setAttribute('aria-pressed', S.solo.has(i) ? 'true' : 'false');
    solo.dataset.tip = 'chipSolo';
    solo.addEventListener('click', function(){ toggleMix(i, 'solo'); });

    var vol = document.createElement('div'); vol.className = 'vol';

    var cv = document.createElement('div'); cv.className = 'ctl';
    cv.innerHTML = ICON_VOL;
    var range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.step = '1';
    range.value = String(volOf(i));
    range.style.setProperty('--p', volOf(i) + '%');
    range.setAttribute('aria-label', 'Volumen de ' + trackName(t, i));
    range.setAttribute('aria-valuetext', volOf(i) + ' %');
    range.title = 'Volumen de esta pista (doble clic: el valor del archivo)';
    var out = document.createElement('output'); out.textContent = volOf(i) + '%';
    function showVol(){
      var v = volOf(i);
      range.value = String(v); out.textContent = v + '%';
      range.style.setProperty('--p', v + '%');
      range.setAttribute('aria-valuetext', v + ' %');
    }
    range.addEventListener('input', function(){
      S.vol[i] = Number(range.value);
      showVol();
      if (S.score) S.api.changeTrackVolume([t], volGain(i));
    });
    range.addEventListener('dblclick', function(){
      delete S.vol[i]; showVol();
      if (S.score) S.api.changeTrackVolume([t], volGain(i));
    });
    range.addEventListener('change', function(){ if (usingPointer) focusScore(); });
    cv.appendChild(range); cv.appendChild(out);

    var cp = document.createElement('div'); cp.className = 'ctl pan';
    cp.innerHTML = ICON_PAN;
    var prange = document.createElement('input');
    prange.type = 'range'; prange.min = '-100'; prange.max = '100'; prange.step = '1';
    prange.setAttribute('aria-label', 'Pan de ' + trackName(t, i));
    prange.title = 'Pan: izquierda (\u2212) · centro (0) · derecha (+). Doble clic: el valor del archivo';
    var pout = document.createElement('output');
    function showPan(){
      var v = panOf(i);
      prange.value = String(v); pout.textContent = fmtPan(v);
      prange.setAttribute('aria-valuetext', panText(v));
      setPanFill(prange, v);
    }
    showPan();
    prange.addEventListener('input', function(){
      S.pan[i] = Number(prange.value);
      showPan();
      if (S.score) applyPan(i);
    });
    prange.addEventListener('dblclick', function(){
      delete S.pan[i]; showPan();
      if (S.score) applyPan(i);
    });
    prange.addEventListener('change', function(){ if (usingPointer) focusScore(); });
    cp.appendChild(prange); cp.appendChild(pout);

    vol.appendChild(cv); vol.appendChild(cp);

    li.appendChild(pick); li.appendChild(mute); li.appendChild(solo); li.appendChild(vol);
    list.appendChild(li);
  });
  var curName = trackName(score.tracks[S.active], S.active);
  el.curTrack.textContent = curName;
  el.tracksBtn.classList.add('has-cur');                       /* en teléfono, el botón dice el nombre de la pista elegida en vez de «Pistas» */
  el.tracksBtn.setAttribute('aria-label', 'Pistas: ' + curName);
  refreshTrackNow(true);
}

/* ---------- indicador «suena en este compás» del menú de Pistas ---------- */
/* ¿La pista tiene algo que reproducir en ese compás? Cuenta cualquier nota (también de batería o ligadas);
   los silencios y los compases vacíos no. Se revisan todos los pentagramas y voces de la pista. */
function trackSoundsInBar(track, idx){
  for (var si = 0; si < track.staves.length; si++){
    var bar = track.staves[si].bars[idx];
    if (!bar) continue;
    for (var vi = 0; vi < bar.voices.length; vi++){
      var beats = bar.voices[vi].beats;
      for (var bi = 0; bi < beats.length; bi++){
        if (!beats[bi].isEmpty && beats[bi].notes.length > 0) return true;
      }
    }
  }
  return false;
}
var TN = { score:null, idx:0 };
/* Índice del compás donde está la posición actual (-1 si todavía no se puede saber). */
function barIndexAt(tick){
  var api = S.api, cache = api && api.tickCache, res = null;
  if (!cache || !S.score) return -1;
  var t = tick == null ? api.tickPosition : tick;
  try {
    if (typeof cache.findMasterBar === 'function'){ var mb = cache.findMasterBar(t); if (mb && mb.masterBar) return mb.masterBar.index; }
    res = cache.findBeat(new Set(S.score.tracks.map(function(x){ return x.index; })), t);
  } catch (e) { res = null; }
  return res && res.masterBar && res.masterBar.masterBar ? res.masterBar.masterBar.index : -1;
}
function refreshTrackNow(force, tick){
  var score = S.score;
  if (!score){ TN.score = null; return; }
  if (TN.score !== score){ TN.score = score; TN.idx = 0; force = true; }    /* archivo nuevo: se empieza en el compás 1 */
  var idx = barIndexAt(tick);
  if (idx < 0) idx = TN.idx;
  if (!force && idx === TN.idx) return;
  TN.idx = idx;
  var items = el.tracksList.children;
  score.tracks.forEach(function(t, i){
    var dot = items[i] && items[i].querySelector('.track-now');
    if (dot) dot.hidden = !trackSoundsInBar(t, idx);
  });
}

/* «Ver detalles» del menú de pistas: muestra u oculta el volumen y el pan de todas las pistas. */
function setDetails(on){
  S.details = !!on;
  el.tracksPanel.classList.toggle('show-details', S.details);
  el.detailsSwitch.setAttribute('aria-checked', S.details ? 'true' : 'false');
}

function showTrack(i){
  if (!S.score) return;
  closeMenus();
  if (i === S.active) return;
  S.active = i;
  buildTracks();
  syncFretTrack();
  S.api.renderTracks([S.score.tracks[i]]);
  refreshFret(true);
  if (usingPointer) focusScore();
}

function toggleMix(i, kind){
  var mine = kind === 'mute' ? S.muted : S.solo;
  var other = kind === 'mute' ? S.solo : S.muted;
  var t = S.score.tracks[i], on = !mine.has(i), api = S.api;
  if (on){
    mine.add(i);
    if (other.has(i)){            /* nunca las dos a la vez: se desactiva la otra */
      other.delete(i);
      if (kind === 'mute') api.changeTrackSolo([t], false); else api.changeTrackMute([t], false);
    }
  } else {
    mine.delete(i);
  }
  if (kind === 'mute') api.changeTrackMute([t], on); else api.changeTrackSolo([t], on);
  buildTracks();
  if (usingPointer) focusScore();
}

/* Volumen y pan de cada pista tal como vienen en el archivo. Volumen: 0..100 (100 = máximo). Pan: -100 (izquierda) .. 0 (centro) .. +100 (derecha).
   En .gp/.gpx el motor guarda el valor redondeado a 0..16; aquí se usa el exacto que se parchea al leer el archivo. */
function fileMix(t){
  var pb = t.playbackInfo || {};
  var v16 = typeof pb.volume === 'number' ? pb.volume : 15;
  var b16 = typeof pb.balance === 'number' ? pb.balance : 8;
  var ev = typeof pb.exactVolume === 'number' && isFinite(pb.exactVolume) ? pb.exactVolume : v16 / 16;
  var eb = typeof pb.exactBalance === 'number' && isFinite(pb.exactBalance) ? (pb.exactBalance - .5) * 200 : (b16 - 8) / 8 * 100;
  return { vol:Math.min(100, Math.max(0, ev * 100)), base:v16 / 16 * 100, pan:Math.min(100, Math.max(-100, eb)) };
}
function rnd(x){ return Math.round(x + (x >= 0 ? 1e-6 : -1e-6)) || 0; }
function volOf(i){ return S.vol[i] != null ? S.vol[i] : rnd(fileMix(S.score.tracks[i]).vol); }
function panOf(i){ return S.pan[i] != null ? S.pan[i] : rnd(fileMix(S.score.tracks[i]).pan); }
/* El MIDI ya trae el volumen del archivo; el control multiplica sobre él (1 = como en el archivo). */
function volGain(i){
  var m = fileMix(S.score.tracks[i]);
  if (!(m.base > 0)) return 1;
  return (S.vol[i] != null ? S.vol[i] : m.vol) / m.base;
}
/* El pan manual se manda al sintetizador (parche del motor: canal+1000 = pan de ese canal, 0..1; >1 = volver al pan del archivo). */
function panCall(t, v){
  var pl = S.api && S.api.player;
  if (!pl) return;
  var pb = t.playbackInfo;
  pl.setChannelVolume(pb.primaryChannel + 1000, v);
  if (pb.secondaryChannel !== pb.primaryChannel) pl.setChannelVolume(pb.secondaryChannel + 1000, v);
}
function applyPan(i){
  var t = S.score.tracks[i];
  var manual = S.pan[i] != null && S.pan[i] !== rnd(fileMix(t).pan);
  panCall(t, manual ? (S.pan[i] + 100) / 200 : 2);
}
function clearPanOverrides(){
  if (!S.score || !S.api) return;
  S.score.tracks.forEach(function(t){ panCall(t, 2); });
}
function fmtPan(v){ return v > 0 ? '+' + v : v < 0 ? '\u2212' + (-v) : '0'; }
function panText(v){ return v === 0 ? 'centro' : Math.abs(v) + ' a la ' + (v < 0 ? 'izquierda' : 'derecha'); }
function setPanFill(range, v){
  var pos = (v + 100) / 2;
  range.style.setProperty('--lo', Math.min(pos, 50) + '%');
  range.style.setProperty('--hi', Math.max(pos, 50) + '%');
}

/* Deja el sintetizador exactamente como lo muestra el menú (también limpia lo que quedó de un archivo anterior). */
function syncMix(){
  if (!S.score || !S.api) return;
  var api = S.api, tr = S.score.tracks;
  api.changeTrackMute(tr, false);
  api.changeTrackSolo(tr, false);
  S.muted.forEach(function(i){ api.changeTrackMute([tr[i]], true); });
  S.solo.forEach(function(i){ api.changeTrackSolo([tr[i]], true); });
  tr.forEach(function(t, i){ api.changeTrackVolume([t], volGain(i)); applyPan(i); });
  applyPitch();
  api.playbackSpeed = S.speed / 100;
}

