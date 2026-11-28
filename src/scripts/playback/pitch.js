/* ---------- tono ---------- */
/* El control se muestra en tonos (0.5 = un semitono, 1 = un tono completo) y se manda al sintetizador en semitonos.
   Afecta solo al sonido: la partitura, la tablatura y el diapasón siguen mostrando lo que se toca. La batería no se transpone. */
var PITCH_STEP = 0.5, PITCH_MAX = 6;                       /* ±6 tonos = ±12 semitonos (una octava) */
function fmtPitch(v){
  if (v === 0) return '0';
  var n = String(Math.abs(v));
  return (v > 0 ? '+' : '−') + n;
}
function pitchSemis(){ return Math.round(S.pitch * 2); }
function isDrumTrack(t){ return instrumentInfo(t).kind === 'drums'; }
function pitchCall(tracks, semis){
  if (!S.api) return;
  tracks.forEach(function(t){
    try { S.api.changeTrackTranspositionPitch([t], isDrumTrack(t) ? 0 : semis); } catch (e) {}
  });
}
function applyPitch(){ if (S.score) pitchCall(S.score.tracks, pitchSemis()); }
function clearPitchOverrides(){ if (S.score) pitchCall(S.score.tracks, 0); }   /* limpia lo que quedó de un archivo anterior */
function setPitch(v){
  v = Math.round(v / PITCH_STEP) * PITCH_STEP;
  v = Math.min(PITCH_MAX, Math.max(-PITCH_MAX, v));
  S.pitch = v;
  var txt = fmtPitch(v), semis = pitchSemis();
  el.pitchLabel.textContent = txt;
  el.pitchBox.dataset.changed = v !== 0 ? 'true' : 'false';
  el.pitchBtn.dataset.on = v !== 0 ? 'true' : 'false';                  /* el botón del Tono se ve encendido cuando el tono no es 0 */
  el.pitchBtn.setAttribute('aria-label', v === 0 ? 'Tono' : 'Tono: ' + txt);
  el.pitchBtn.disabled = !S.score;
  el.pitchDown.disabled = !S.score || v <= -PITCH_MAX;
  el.pitchUp.disabled = !S.score || v >= PITCH_MAX;
  applyPitch();
}

