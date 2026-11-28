/* ---------- teclado: piano de 7 octavas (imagen fija, sin interacción) ---------- */
var PIANO_OCTAVES = 7;
var PIANO_WHITE_PC = [0, 2, 4, 5, 7, 9, 11];          /* semitono (0 = Do) de cada tecla blanca: Do, Re, Mi, Fa, Sol, La, Si */
var PIANO_BLACK_OFFSETS = [1, 2, 4, 5, 6];           /* en teclas blancas desde el Do de cada octava: Do#, Re#, Fa#, Sol#, La# */
var PIANO_BLACK_PC = [1, 3, 6, 8, 10];               /* semitono de cada tecla negra, mismo orden que PIANO_BLACK_OFFSETS */
var PIANO_MIDDLE_OCTAVE = 3;                         /* el 4.º Do del teclado (0-based) es el Do central */
var PIANO_KEY_EL = [];                               /* índice (octava * 12 + semitono) -> elemento de la tecla */
var PIANO_NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function pianoLabel(pc){
  var lab = document.createElement('span'); lab.className = 'pk-label'; lab.textContent = PIANO_NOTE_NAMES[pc]; lab.setAttribute('aria-hidden', 'true');
  return lab;
}
function buildPiano(){
  var wf = document.createDocumentFragment(), bf = document.createDocumentFragment(), o, i;
  PIANO_KEY_EL = [];
  for (o = 0; o < PIANO_OCTAVES; o++){
    for (i = 0; i < 7; i++){
      var w = document.createElement('div');
      w.className = o === PIANO_MIDDLE_OCTAVE && i === 0 ? 'pk-w pk-mid' : 'pk-w';
      w.dataset.pc = PIANO_WHITE_PC[i];                  /* nota (0 = Do … 11 = Si), para la apariencia Rainbow de «Color de notas activas» */
      if (o === PIANO_MIDDLE_OCTAVE && i === 0){
        var dot = document.createElement('span'); dot.className = 'pk-dot'; dot.setAttribute('aria-hidden', 'true');
        w.appendChild(dot);
      }
      w.appendChild(pianoLabel(PIANO_WHITE_PC[i]));
      PIANO_KEY_EL[o * 12 + PIANO_WHITE_PC[i]] = w;
      wf.appendChild(w);
    }
    (function(oct){
      PIANO_BLACK_OFFSETS.forEach(function(off, bi){
        var b = document.createElement('div'); b.className = 'pk-b';
        b.style.left = ((oct * 7 + off) / (PIANO_OCTAVES * 7) * 100) + '%';
        b.dataset.pc = PIANO_BLACK_PC[bi];
        b.appendChild(pianoLabel(PIANO_BLACK_PC[bi]));
        PIANO_KEY_EL[oct * 12 + PIANO_BLACK_PC[bi]] = b;
        bf.appendChild(b);
      });
    })(o);
  }
  el.pianoWhite.replaceChildren(wf);
  el.pianoBlack.replaceChildren(bf);
}

/* ---------- teclado: marca la tecla de la nota activa (con el teclado mostrado en vez del diapasón) ---------- */
var PK = { sig:null, active:null, scaleMode:false };
/* valor MIDI -> tecla del teclado en pantalla (índice de octava 0 = Do1 … 6 = Do7, igual que PIANO_MIDDLE_OCTAVE = Do4 = Do central) */
function midiToPianoKey(v){
  var pc = ((v % 12) + 12) % 12;
  var oct = Math.floor(v / 12) - 2;
  if (oct < 0 || oct >= PIANO_OCTAVES) return null;    /* fuera de las 7 octavas que se muestran */
  return PIANO_KEY_EL[oct * 12 + pc] || null;
}
/* mantiene a la vista la primera tecla activa, igual que el diapasón con las suyas */
function scrollPianoIntoView(keyEl){
  var card = el.keyboardCard;
  if (!card || !keyEl || card.scrollWidth <= card.clientWidth) return;
  var cr = card.getBoundingClientRect(), kr = keyEl.getBoundingClientRect();
  var x = kr.left - cr.left + card.scrollLeft, w = kr.width, v = card.clientWidth, sl = card.scrollLeft;
  if (x < sl + 40 || x + w > sl + v - 40) card.scrollLeft = Math.max(0, x + w / 2 - v / 2);
}
function showPianoActive(midiList){
  var sig = midiList.slice().sort(function(a, b){ return a - b; }).join(',');
  if (sig === PK.sig) return;
  PK.sig = sig;
  var keys = midiList.map(midiToPianoKey).filter(Boolean);
  var active = new Set(keys);
  if (PK.active) PK.active.forEach(function(k){ if (!active.has(k)) k.classList.remove('pk-active'); });
  active.forEach(function(k){ k.classList.add('pk-active'); });
  PK.active = active;
  if (keys.length) scrollPianoIntoView(keys[0]);
}
/* ¿La pista visible es de batería? (igual criterio que instrumentInfo, en tracks.js) */
function pianoTrackIsDrums(track){
  var st = track && track.staves && track.staves[0], pb = track && track.playbackInfo;
  return !!(st && st.isPercussion) || !!(pb && pb.primaryChannel === 9);
}
function pianoClearActive(){
  PIANO_KEY_EL.forEach(function(k){ if (k) k.classList.remove('pk-active'); });
  PK.active = null;
  el.pkScaleTitle.hidden = true;
}
/* Con las Escalas activas (mismo estado SCL que el diapasón, en scales.js), el teclado marca como «nota activa» cada tecla
   de la tonalidad y la escala elegidas, en todas las octavas, en vez de seguir la reproducción, y muestra su nombre sobre la banda. */
function showPianoScale(){
  var sig = SCL.key + ':' + SCL.type;
  if (sig === PK.sig) return;
  PK.sig = sig;
  var set = {};
  SCALES[SCL.type].i.forEach(function(i){ set[(SCL.key + i) % 12] = true; });
  PIANO_KEY_EL.forEach(function(k){ if (k) k.classList.toggle('pk-active', !!set[+k.dataset.pc]); });
  el.pkScaleTitle.textContent = scaleTitleText();
  el.pkScaleTitle.hidden = false;
}
/* Mismo disparador que el diapasón (refreshFret, en scales.js): se llama siempre, pero aquí no hace nada si el teclado no está visible.
   Funciona con cualquier pista (no solo de cuerdas), menos la de batería. */
function refreshPianoKeys(force, tick){
  if (!keysShown()){ PK.sig = null; PK.scaleMode = false; el.pkScaleTitle.hidden = true; return; }      /* el título de escala vive fuera de la tarjeta del teclado, así que debe ocultarse aquí también */
  if (SCL.on !== PK.scaleMode){ pianoClearActive(); PK.sig = null; PK.scaleMode = SCL.on; }
  if (SCL.on){ if (force) PK.sig = null; showPianoScale(); return; }
  try {
    if (force) PK.sig = null;
    if (!S.api || !S.score){ showPianoActive([]); return; }
    var track = S.score.tracks[S.active];
    if (!track || pianoTrackIsDrums(track)){ showPianoActive([]); return; }
    var cache = S.api.tickCache;
    if (!cache){ showPianoActive([]); return; }
    var res = null;
    try { res = cache.findBeat(new Set([S.active]), tick == null ? S.api.tickPosition : tick); } catch (e) { res = null; }
    var out = [];
    if (res){
      var items = res.beatLookup && res.beatLookup.highlightedBeats && res.beatLookup.highlightedBeats.length
        ? res.beatLookup.highlightedBeats.map(function(i){ return i.beat; }) : [res.beat];
      items.forEach(function(beat){
        if (beat.voice.bar.staff.track.index !== S.active || beat.isRest) return;
        beat.notes.forEach(function(note){
          if (note.isPercussion) return;
          var v = null;
          try { v = note.calculateRealValue(false, false); } catch (e) { v = null; }
          if (typeof v === 'number' && isFinite(v) && v > 0) out.push(v);
        });
      });
    }
    showPianoActive(out);
  } catch (e) { console.error('refreshPianoKeys', e); /* una pista con datos atípicos no debe romper el resto de la actualización (diapasón incluido) */ }
}
