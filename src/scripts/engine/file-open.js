/* ---------- abrir archivos ---------- */
function pickTrack(score){
  var firstMelodic = -1;
  for (var i = 0; i < score.tracks.length; i++){
    var st = score.tracks[i].staves && score.tracks[i].staves[0];
    if (!st || st.isPercussion) continue;
    if (st.showTablature) return i;
    if (firstMelodic < 0) firstMelodic = i;
  }
  return firstMelodic >= 0 ? firstMelodic : 0;
}

/* Los .gp3/.gp4/.gp5 antiguos guardan los textos en Windows-1252: si al leerlos como UTF-8
   aparecen caracteres inválidos (por ejemplo en "Díaz"), se vuelven a leer con esa codificación. */
function hasBadChars(score){
  var f = [score.title, score.subTitle, score.artist, score.album, score.words, score.music, score.copyright, score.tab, score.instructions, score.notices];
  score.tracks.forEach(function(t){ f.push(t.name, t.shortName); });
  return f.some(function(x){ return typeof x === 'string' && x.indexOf('\uFFFD') >= 0; });
}
function importScore(bytes){
  var at = window.alphaTab, imp = S.api.settings.importer, prev = imp.encoding;
  var score = at.importer.ScoreLoader.loadScoreFromBytes(bytes, S.api.settings);
  if (hasBadChars(score)){
    imp.encoding = 'windows-1252';
    try { score = at.importer.ScoreLoader.loadScoreFromBytes(bytes, S.api.settings); }
    finally { imp.encoding = prev; }
  }
  return score;
}

/* «banda - canción»: si el nombre (sin extensión) tiene el formato [texto1] + " - " + [texto2], texto1 es la banda o artista y
   texto2 la canción (se toma el primer « - »; si falta alguno de los dos textos, se trata como un nombre normal) */
function splitSongName(base){
  var i = base.indexOf(' - ');
  if (i < 0) return null;
  var artist = base.slice(0, i).trim(), song = base.slice(i + 3).trim();
  return artist && song ? { artist:artist, song:song } : null;
}
/* nombre del archivo sin su extensión, en la barra de herramientas: la canción y, debajo, la banda o artista cuando el nombre lo indica */
function showFileName(name){
  S.fileName = name;
  var base = String(name || '').replace(/\.[^.\\\/]+$/, '') || String(name || '');
  var parts = splitSongName(base);
  el.fileTitle.textContent = parts ? parts.song : base;
  el.fileArtist.textContent = parts ? parts.artist : '';
  el.fileArtist.hidden = !parts;
  el.fileName.classList.toggle('has-artist', !!parts);
  el.fileName.hidden = false;
  el.fileName.classList.remove('is-ghost');           /* ya no es el texto «Abrir biblioteca» de la pantalla de inicio */
  el.nowWrap.classList.add('has-file');
}

/* portada del álbum de la canción abierta, en la barra: se busca con «banda - canción» del nombre del archivo (o, si no lo trae así, con el
   artista y el título que escribió el propio archivo) en las portadas que ya se guardaron; si no está, se pregunta a iTunes (con prioridad
   sobre las de la Biblioteca). Mientras tanto, o si no hay portada, se ve el cuadro gris con la nota musical. */
var now = { ck:'', artist:'', song:'', art:'', need:false };
function nowCoverDraw(art){
  var box = el.nowCover, im = box.querySelector('img');
  if (im) box.removeChild(im);
  if (art) libCoverImg(box, art, 200);
}
function nowCoverShow(fileName, score){
  var base = String(fileName || '').replace(/\.[^.\\\/]+$/, '') || String(fileName || ''), parts = splitSongName(base);
  if (!parts && score && typeof score.artist === 'string' && typeof score.title === 'string'){
    var a = score.artist.replace(/\s+/g, ' ').trim(), t = score.title.replace(/\s+/g, ' ').trim();
    if (a && t) parts = { artist:a, song:t };
  }
  el.nowCover.hidden = false;
  now.art = ''; now.need = false;
  if (!parts){ now.ck = ''; now.artist = ''; now.song = ''; nowCoverDraw(''); return; }
  now.artist = parts.artist; now.song = parts.song; now.ck = libNorm(parts.artist + '|' + parts.song);
  var cv = Object.prototype.hasOwnProperty.call(lib.covers, now.ck) ? lib.covers[now.ck] : null;
  now.art = cv ? cv[0] : '';
  nowCoverDraw(now.art);
  if (!cv){ now.need = true; libCoverPump(); }
}

/* «Descargar tab»: guarda en la computadora el mismo archivo de Guitar Pro que está abierto, con su nombre */
function downloadTab(){
  if (!S.srcBuf) return;
  var url = URL.createObjectURL(new Blob([S.srcBuf], { type:'application/octet-stream' })), a = document.createElement('a');
  a.href = url; a.download = S.srcName || 'tab.gp5'; a.rel = 'noopener'; a.style.display = 'none';
  document.body.appendChild(a); a.click();
  setTimeout(function(){ a.remove(); URL.revokeObjectURL(url); }, 4000);
}
function openFile(file){
  if (!file || !S.api) return;
  lib.openToken++;                  /* una descarga de la Biblioteca que siga pendiente se descarta */
  var api = S.api;
  setMsg({ text:'Cargando «' + file.name + '»…', kind:'busy' });
  file.arrayBuffer().then(function(buf){
    var score = importScore(new Uint8Array(buf));
    if (!score || !score.tracks || !score.tracks.length) throw new Error('Archivo sin pistas');
    cancelCount();
    if (S.playing) api.stop();
    exitLoop();
    clearRange();                  /* y sin un fragmento seleccionado del archivo anterior */
    clearPanOverrides();
    clearPitchOverrides();
    S.score = score;
    S.srcBuf = buf.slice(0); S.srcName = file.name;       /* el archivo tal como llegó, para «Descargar tab» */
    el.downloadBtn.disabled = false; el.downloadBtn.title = 'Descargar «' + file.name + '»';
    S.active = pickTrack(score);
    S.muted.clear(); S.solo.clear(); S.vol = {}; S.pan = {}; S.ready = false; S.holdTop = true;
    setSpeed(100);                 /* cada archivo empieza a su velocidad normal */
    setPitch(0);                   /* y con el tono en 0 */
    setDetails(false);             /* y con los detalles de las pistas ocultos */
    el.play.disabled = true; el.seek.disabled = true; el.loopBtn.disabled = true; el.loopModeBtn.disabled = true; el.loopMenuBtn.disabled = true; closeMenus();
    el.seek.value = 0; setSeekFill();
    el.time.innerHTML = '<b>0:00</b> / 0:00';
    document.body.classList.add('has-score');
    el.tracksBtn.disabled = false; el.zoomIn.disabled = false; el.zoomOut.disabled = false; el.zoomBtn.disabled = false;
    document.title = (score.title ? score.title + ' · ' : '') + 'Lector de Guitar Pro';
    showFileName(file.name);
    nowCoverShow(file.name, score);
    initTempo(score);
    buildTracks();
    syncFretTrack();
    api.renderScore(score, [S.active]);
    S.range = false;
    focusScore();
  }).catch(function(err){
    console.error(err);
    setMsg({ text:'No se pudo abrir «' + file.name + '». Comprueba que sea un archivo de Guitar Pro (.gp3, .gp4, .gp5, .gpx o .gp).', kind:'error' }, 9000);
  });
}

