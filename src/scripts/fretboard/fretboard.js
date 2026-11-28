/* ---------- diapasón ---------- */
var NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
var FB = {
  W:1986,                                   /* ancho de la imagen de referencia */
  nut:32,                                   /* borde derecho de la cejuela */
  wires:[195.5,338.5,467.5,581.5,686.5,786.5,882.5,971.5,1053.5,1136.5,1215.5,1288.5,1358.5,1425.5,1492.5,1555.5,1618.5,1682.5,1742.5,1796.5,1846.5,1895.5,1936.5,1974.5],
  dotFrets:[3,5,7,9,15,17,19,21], doubleFrets:[12,24],
  dotX:{3:403,5:634,7:835,9:1013,12:1252,15:1459,17:1587,19:1713,21:1822,24:1955},   /* centros medidos en las referencias */
  openX:22,                                 /* centro del indicador de cuerda al aire (sobre la cejuela) */
  n:6, layout:null, stringed:false, sig:null,
  bars:new Map()                            /* posiciones de cada compás, ya calculadas */
};
function fbU(y){ return 'calc(var(--u) * ' + y + ')'; }
function fbCx(x, half){ return 'calc(' + (x / FB.W * 100) + '% - var(--u) * ' + half + ')'; }   /* izquierda de un elemento centrado en x */
function fbCy(y, half){ return fbU(y - half); }
function fretX(f){                          /* centro del espacio del traste f (0 = cejuela) */
  if (f <= 0) return FB.openX;
  var a = f === 1 ? FB.nut : FB.wires[f - 2], b = FB.wires[f - 1];
  return (a + b) / 2;
}
/* Medidas de cada instrumento, tomadas de sus imágenes de referencia (en unidades de la referencia, donde la guitarra de 6 cuerdas mide 270 de alto):
   h = alto del diapasón; tops/th = borde superior y grosor de la parte gris de cada cuerda (la sombra suma 3 más);
   one/two = altura del centro de las incrustaciones sencillas (trastes 3, 5, 7…) y de las dobles (12 y 24). */
var FB_LAYOUTS = {
  4:{ h:172, tops:[18,61,104,147],                 th:[7,7,7,7],                 one:[86],  two:[43,129] },     /* bajo */
  5:{ h:194, tops:[16,55,94,133,172],              th:[7,7,7,7,7],               one:[98],  two:[41,158] },     /* bajo de 5 cuerdas */
  6:{ h:270, tops:[25,66,107,148,193,238],         th:[3,3,3,7,7,7],             one:[130], two:[89,175] },     /* guitarra */
  7:{ h:293, tops:[20,59,98,137,180,223,266],      th:[3,3,3,7,7,7,7],           one:[141], two:[81,206] },     /* guitarra de 7 cuerdas */
  8:{ h:328, tops:[16,55,94,133,176,219,262,305],  th:[3,3,3,7,7,7,7,7],         one:[159], two:[77,245] }      /* guitarra de 8 cuerdas */
};
function stringLayout(n){
  var L = FB_LAYOUTS[n], i;
  if (!L){                                    /* otro número de cuerdas: reparto parejo en un diapasón de alto 270 */
    var tops = [], th = [], thin = Math.floor(n / 2);
    for (i = 0; i < n; i++){
      var t = i < thin ? 3 : 7, c = n > 1 ? 24 + i * (220 / (n - 1)) : 134;
      th.push(t); tops.push(c - (t + 3) / 2);
    }
    L = { h:270, tops:tops, th:th };
    var g = Math.max(1, Math.floor(n / 2));
    var gap = function(k){ k = Math.min(n - 1, Math.max(1, k)); return ((tops[k - 1] + (th[k - 1] + 3) / 2) + (tops[k] + (th[k] + 3) / 2)) / 2; };
    L.one = [gap(g)]; L.two = [gap(g - 1), gap(g + 1)];
  }
  /* alto de las figuras alargadas: el rectángulo y el trapecio van 12 dentro de la primera y la última cuerda; el triángulo las rebasa */
  var first = L.tops[0], last = L.tops[n - 1];
  L.box = last - first > 60 ? [first + 12, last - 12] : [37, 226];
  L.tri = last - first > 60 ? [first - 12, last + 20] : [13, 258];
  return L;
}
function stringCenter(L, row){ return L.tops[row] + (L.th[row] + 3) / 2; }   /* centro del conjunto cuerda + sombra */

function buildFretboard(){
  var f = document.createDocumentFragment();
  FB.wires.forEach(function(x){
    var w = document.createElement('div'); w.className = 'wire'; w.style.left = fbCx(x, 3.5); f.appendChild(w);
  });
  el.frets.replaceChildren(f);
  buildStrings(6);
  snapBoard();
}
function buildStrings(n){
  if (FB.layout && FB.n === n) return;
  FB.n = n;
  var L = FB.layout = stringLayout(n), i;
  document.documentElement.style.setProperty('--hk', 'calc(' + L.h + ' / 270)');   /* el diapasón cambia de alto según el instrumento */
  buildInlays();
  var s = document.createDocumentFragment();
  for (i = 0; i < n; i++){
    var e = document.createElement('div'); e.className = 'str ' + (L.th[i] <= 3 ? 'thin' : 'thick');
    e.style.top = fbU(L.tops[i]); e.style.height = fbU(L.th[i]); s.appendChild(e);
  }
  el.strs.replaceChildren(s);
  snapBoard();
  drawScale();
}
/* Incrustaciones (puntos del mástil) según la figura elegida. Punto, rombo y círculo van entre las cuerdas;
   rectángulo, trapecio y triángulo ocupan todo el alto, como en la imagen de referencia, y las cuerdas pasan por encima. */
var INLAY_BOX = {3:[362,82], 5:[605,58], 7:[810,49], 9:[990,45], 12:[1234,36], 15:[1441,36], 17:[1571,32], 19:[1696,33], 21:[1810,23], 24:[1950,11]};   /* izquierda y ancho medidos en la referencia */
function buildInlays(){
  var kind = inlayKind(), L = FB.layout, n = FB.n, d = document.createDocumentFragment();
  if (!L){ return; }
  function mk(extra){ var e = document.createElement('div'); e.className = 'inl inl-' + kind; return e; }
  if (kind === 'dot' || kind === 'diamond' || kind === 'ring'){
    var singleY = L.one, doubleY = L.two, half = 12;
    var put = function(fret, y){
      var e = mk(); e.style.left = fbCx(FB.dotX[fret], half); e.style.top = fbCy(y, half); d.appendChild(e);
    };
    FB.dotFrets.forEach(function(fr){ singleY.forEach(function(y){ put(fr, y); }); });
    FB.doubleFrets.forEach(function(fr){ doubleY.forEach(function(y){ put(fr, y); }); });
  } else if (kind !== 'none'){
    FB.dotFrets.concat(FB.doubleFrets).forEach(function(fr){
      var b = INLAY_BOX[fr], e = mk(), span = kind === 'tri' ? L.tri : L.box;
      e.style.left = (b[0] / FB.W * 100) + '%';
      e.style.width = (b[1] / FB.W * 100) + '%';
      e.style.top = fbU(span[0]);
      e.style.height = fbU(span[1] - span[0]);
      d.appendChild(e);
    });
  }
  el.dots.replaceChildren(d);
}

/* Afinación de la pista visible, a la izquierda del diapasón: las notas de cada cuerda, cada una a la altura de su cuerda (arriba la cuerda 1, la más
   aguda) y, a la izquierda de las notas, el nombre de la afinación («E Standard», «Drop D»…; si es otra, «Afinación especial») girado de lado.
   Sin pista de cuerdas no se muestra nada. */
function showTuning(st){
  var box = el.fretTuning, was = !!FB.tune;
  if (!st || !st.tuning || !st.tuning.length){
    box.hidden = true; FB.tune = false; el.ftName.textContent = ''; el.ftNotes.replaceChildren();
    if (was) alignBoard();
    return;
  }
  var t = libTuningParts([].slice.call(st.tuning)), n = t.notes.length, L = FB.layout;
  var label = t.custom ? 'Afinación especial' : t.name;
  el.ftName.textContent = label;
  el.ftName.title = label;
  el.ftNotes.replaceChildren();
  for (var i = 0; i < n; i++){                         /* fila i = cuerda i + 1 (de arriba abajo); t.notes va de la más grave a la más aguda */
    var sp = document.createElement('span');
    sp.className = 'ft-note';
    sp.textContent = t.notes[n - 1 - i];
    if (L && L.tops[i] !== undefined) sp.style.top = fbU(stringCenter(L, i));
    el.ftNotes.appendChild(sp);
  }
  box.setAttribute('aria-label', 'Afinación: ' + (t.custom ? 'especial' : t.name) + ', cuerdas de la más grave a la más aguda: ' + t.notes.join(' '));
  box.hidden = false; FB.tune = true;
  if (!was) alignBoard();                              /* si hace falta, el diapasón deja sitio a las notas en pantallas angostas */
}

/* Cuerdas de la pista visible; si no es de cuerdas se avisa y no se dibuja ningún indicador */
function syncFretTrack(){
  var tr = S.score && S.score.tracks[S.active], st = tr && tr.staves && tr.staves[0];
  var n = st && st.isStringed && st.tuning.length ? st.tuning.length : 0;
  FB.stringed = n > 0;
  FB.tuning = n > 0 ? [].slice.call(st.tuning) : null;
  buildStrings(n || 6);
  el.boardNote.hidden = FB.stringed || !S.score;
  showTuning(FB.stringed ? st : null);
  FB.sig = null;
  FB.bars = new Map();
  drawScale();
  showMarkers([]);
}

function showMarkers(list){
  var host = el.markers, sig = list.map(function(m){ return m.row + ':' + m.fret + ':' + m.label + (m.active ? '*' : ''); }).join('|');
  if (sig === FB.sig) return;
  FB.sig = sig;
  while (host.children.length < list.length){ var m = document.createElement('div'); m.className = 'mk'; host.appendChild(m); }
  while (host.children.length > list.length) host.removeChild(host.lastChild);
  var L = FB.layout;
  list.forEach(function(it, k){
    var m = host.children[k];
    m.className = it.active ? 'mk' : 'mk alt';
    m.style.left = fbCx(fretX(it.fret), 19);
    m.style.setProperty('--l', m.style.left);
    m.style.top = fbCy(stringCenter(L, it.row), 19);
    m.textContent = it.label;
  });
  var act = list.filter(function(m){ return m.active; }), rest = list.filter(function(m){ return !m.active; });
  function say(m){ return m.label + ' (cuerda ' + (m.row + 1) + ', traste ' + m.fret + ')'; }
  el.board.setAttribute('aria-label', 'Diapasón de guitarra' +
    (act.length ? '. Nota activa: ' + act.map(say).join(', ') : '') +
    (rest.length ? '. Otras notas del compás: ' + rest.map(say).join(', ') : '') +
    (SCL.on && scaleTuning() ? '. Escala mostrada: ' + scaleName() : ''));
  /* en pantallas angostas el diapasón se desplaza: se mantiene a la vista el indicador */
  if (act.length && el.fb.scrollWidth > el.fb.clientWidth && document.documentElement.dataset.scaleView !== 'on'){
    var x = fretX(act[0].fret) / FB.W * el.board.clientWidth, v = el.fb.clientWidth, sl = el.fb.scrollLeft;
    if (x < sl + 40 || x > sl + v - 40) el.fb.scrollLeft = Math.max(0, x - v / 2);
  }
}

