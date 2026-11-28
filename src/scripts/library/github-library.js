/* ---------- Biblioteca: canciones guardadas en GitHub ---------- */
/* Las canciones están en un repositorio público de GitHub. La lista sale de la API de GitHub (un solo aviso por actualización) y,
   si no se puede consultar, de la última lista guardada o de la que viene incrustada en este archivo al compilarlo (con el nombre,
   la versión de cada archivo, su álbum y la afinación y las cuerdas de su primera guitarra). Cada canción se descarga desde
   raw.githubusercontent.com (permite leerlas desde cualquier página) solo cuando se elige. Nada se pide al abrir el programa.
   Las portadas de los álbumes se buscan en Deezer (rápido, varias a la vez) y, si ahí no están, en iTunes (Apple); se guardan en el navegador. */
var LIB = { owner:'aristides93', repo:'GuitarTabs', branch:'main' };
/* La instantánea LIB_SNAPSHOT vive en src/data/library-snapshot.js (cargado antes que este archivo). */
var LIB_KEY = 'lgp-library-3', LIB_SORT_KEY = 'lgp-library-sort', LIB_COVER_KEY = 'lgp-covers';
var LIB_EXT = /\.(gp|gp3|gp4|gp5|gpx)$/i;
var LIB_COLL = new Intl.Collator('es', { sensitivity:'base', numeric:true });
var lib = { items:[], map:{}, time:0, live:false, loading:false, tried:0, filter:'', note:'', openToken:0,
            sort:{ key:'name', dir:1 }, fTun:'', fStr:0, pop:'', popAt:0, analyzing:false, pending:0, renderTimer:0,
            covers:{}, vis:{}, io:null, coverBusy:false, coverTimer:0, coverNext:0, coverFails:0, coverPauses:0, coverOff:false,
            coverGap:3500, coverPause:120000, coverSaveTimer:0, cbN:0,
            dz:{ off:false, busy:0, par:3, gap:140, next:0, timer:0, fails:0, quota:0 }, dzMiss:{}, dzTry:{}, fly:{}, opened:false };

/* Afinación: «E Standard», «Drop D»… o, si es otra, las notas de cada cuerda empezando por la última (la más grave), por ejemplo
   «D G C G C D». Con las octavas no se distingue: solo importan las notas. */
var LIB_PC = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
var LIB_PC_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];      /* las afinaciones con nombre en bemol («Eb Standard») se escriben con bemoles: Eb Ab Db Gb Bb Eb */
var LIB_STD = { 4:[5, 5, 5], 5:[5, 5, 5, 5], 6:[5, 5, 5, 4, 5], 7:[5, 5, 5, 5, 4, 5], 8:[5, 5, 5, 5, 5, 4, 5] };   /* semitonos entre cuerdas, de grave a aguda */
function libTuningParts(midi){                      /* midi: de la cuerda 1 (la más aguda) a la última → { name, notes (de la más grave a la más aguda), custom } */
  var low = midi.slice().reverse().map(function(v){ return ((v % 12) + 12) % 12; });
  var names = low.map(function(v){ return LIB_PC[v]; }), std = LIB_STD[low.length];
  if (std){
    var iv = [];
    for (var i = 1; i < low.length; i++) iv.push((((low[i] - low[i - 1]) % 12) + 12) % 12);
    var flat = /b$/.test(names[0]) ? low.map(function(v){ return LIB_PC_FLAT[v]; }) : names;
    if (iv.every(function(d, k){ return d === std[k]; })) return { name:names[0] + ' Standard', notes:flat, custom:false };
    if (iv[0] === 7 && iv.slice(1).every(function(d, k){ return d === std[k + 1]; })) return { name:'Drop ' + names[0], notes:flat, custom:false };
  }
  return { name:names.join(' '), notes:names, custom:true };
}
function libTuningName(midi){ return libTuningParts(midi).name; }
/* Pista de referencia: la primera pista que sea una guitarra (programas MIDI 24–31); si la primera no lo es, la siguiente, y así hasta
   encontrarla. Devuelve [afinación, cantidad de cuerdas]; si la canción no tiene ninguna guitarra, ['', 0]. */
function libGuitarOf(score){
  var ts = (score && score.tracks) || [];
  for (var i = 0; i < ts.length; i++){
    var t = ts[i], st = t.staves && t.staves[0], prog = t.playbackInfo ? t.playbackInfo.program : -1;
    if (st && !st.isPercussion && prog >= 24 && prog <= 31 && st.tuning && st.tuning.length)
      return [libTuningName([].slice.call(st.tuning)), st.tuning.length];
  }
  return ['', 0];
}

/* [afinación, cuerdas, álbum]: el álbum es el que trae escrito el propio archivo de Guitar Pro (puede venir vacío) */
function libInfoOf(score){
  var g = libGuitarOf(score), al = score && typeof score.album === 'string' ? score.album.replace(/\s+/g, ' ').replace(/^ | $/g, '') : '';
  return [g[0], g[1], al];
}

function libNorm(s){ return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function libKey(it){ return libNorm(it.name + ' ' + it.album + ' ' + (it.tuning || '') + (it.strings ? ' ' + it.strings + ' cuerdas' : '')); }   /* se busca en el nombre completo del archivo, el álbum, la afinación y las cuerdas */
function libItem(f){                                 /* f = [ruta, versión (12 letras), afinación, cuerdas, álbum; null si falta calcularlos] */
  var path = f[0], base = path.slice(path.lastIndexOf('/') + 1), m = /\.([^.]+)$/.exec(base);
  var stem = m ? base.slice(0, base.length - m[0].length) : base, parts = splitSongName(stem);
  var it = { path:path, sha:f[1] || '', name:base, artist:parts ? parts.artist : '', song:parts ? parts.song : stem,
             tuning:f[2] === undefined ? null : f[2], strings:f[3] === undefined ? null : f[3], alb:typeof f[4] === 'string' ? f[4] : '',
             failed:false, key:'', ck:'', art:'', itAlb:'', album:'', tr:null };
  if (it.artist){                                    /* sin «banda - canción» no hay con qué buscar la portada */
    it.ck = libNorm(it.artist + '|' + it.song);
    var cv = Object.prototype.hasOwnProperty.call(lib.covers, it.ck) ? lib.covers[it.ck] : null;
    it.art = cv ? cv[0] : null; it.itAlb = cv ? cv[1] : null;
  }
  it.album = it.alb || it.itAlb || '';               /* el álbum del archivo manda; si no trae, el que dice iTunes */
  it.key = libKey(it);
  return it;
}
function libSet(files, time, live){
  lib.items = files.filter(function(f){ return LIB_EXT.test(f[0]); }).map(libItem);
  lib.map = {};
  lib.items.forEach(function(it){ lib.map[it.path] = it; });
  lib.time = time; lib.live = live;
  libPendingCount();
}
function libPendingCount(){ lib.pending = lib.items.filter(function(it){ return it.tuning === null && !it.failed; }).length; }
function libSave(){
  if (!lib.live) return;
  try { localStorage.setItem(LIB_KEY, JSON.stringify({ repo:LIB.owner + '/' + LIB.repo, t:lib.time, files:lib.items.map(function(it){ return [it.path, it.sha, it.tuning, it.strings, it.alb]; }) })); } catch (e) {}
}
function libLoadSaved(){
  var files = LIB_SNAPSHOT.files || [], time = LIB_SNAPSHOT.t || 0;
  try {
    var cv = JSON.parse(localStorage.getItem(LIB_COVER_KEY) || 'null');
    if (cv && typeof cv === 'object') Object.keys(cv).forEach(function(k){
      var v = cv[k];                                 /* guardado = [portada, álbum o null]; antes era solo la portada */
      if (typeof v === 'string') lib.covers[k] = [v, null];
      else if (Array.isArray(v) && typeof v[0] === 'string') lib.covers[k] = [v[0], typeof v[1] === 'string' ? v[1] : null];
    });
  } catch (e) {}
  try {
    var c = JSON.parse(localStorage.getItem(LIB_KEY) || 'null');
    if (c && c.repo === LIB.owner + '/' + LIB.repo && Array.isArray(c.files) && c.t > time){ files = c.files; time = c.t; }
  } catch (e) {}
  libSet(files, time, false);
  try { var so = JSON.parse(localStorage.getItem(LIB_SORT_KEY) || 'null'); if (so && (so.key === 'name' || so.key === 'artist' || so.key === 'album') && (so.dir === 1 || so.dir === -1)) lib.sort = { key:so.key, dir:so.dir }; } catch (e) {}
}
function libRawUrl(path){
  return 'https://raw.githubusercontent.com/' + LIB.owner + '/' + LIB.repo + '/' + encodeURIComponent(LIB.branch) + '/' + path.split('/').map(encodeURIComponent).join('/');
}
function libBusy(){
  el.libRefresh.classList.toggle('is-busy', lib.loading);
  el.libList.setAttribute('aria-busy', lib.loading ? 'true' : 'false');
}
function libRefresh(){
  if (lib.loading) return;
  lib.tried = Date.now();
  if (navigator.onLine === false){ lib.note = 'Sin conexión: se muestra la última lista guardada.'; libRender(); return; }
  lib.loading = true; lib.note = ''; libBusy();
  var url = 'https://api.github.com/repos/' + LIB.owner + '/' + LIB.repo + '/git/trees/' + encodeURIComponent(LIB.branch) + '?recursive=1';
  fetch(url).then(function(r){
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function(j){
    if (!j || !Array.isArray(j.tree)) throw new Error('Respuesta inesperada');
    var before = lib.map;
    var files = j.tree.filter(function(t){ return t.type === 'blob' && LIB_EXT.test(t.path); }).map(function(t){
      var sha = String(t.sha || '').slice(0, 12), old = before[t.path], same = old && old.sha === sha;
      return [t.path, sha, same ? old.tuning : null, same ? old.strings : null, same ? old.alb : null];      /* una canción cambiada o nueva vuelve a leerse para saber su afinación */
    });
    libSet(files, Date.now(), true);
    libSave();
  }).catch(function(){
    lib.note = 'No se pudo actualizar la lista (sin conexión o límite de GitHub). Se muestra la última guardada.';
  }).then(function(){
    lib.loading = false; libBusy();
    if (lib.live) libAnalyze();
    libRender();
  });
}
/* Canciones nuevas (o cambiadas) en GitHub: se descargan una por una en segundo plano solo para leer la afinación y las cuerdas de su guitarra */
function libAnalyze(){
  if (lib.analyzing || !S.api || navigator.onLine === false) return;
  var todo = lib.items.filter(function(it){ return it.tuning === null && !it.failed; }).slice(0, 200), k = 0, active = 0;
  if (!todo.length) return;
  lib.analyzing = true;
  function next(){
    if (k >= todo.length){
      if (!active){ lib.analyzing = false; libPendingCount(); libSave(); libRenderSoon(); }
      return;
    }
    var it = todo[k++];
    active++;
    fetch(libRawUrl(it.path)).then(function(r){
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(function(buf){
      var g = libInfoOf(importScore(new Uint8Array(buf)));
      it.tuning = g[0]; it.strings = g[1]; it.alb = g[2];
      it.album = it.alb || it.itAlb || '';
      it.key = libKey(it);
    }).catch(function(){ it.failed = true; }).then(function(){
      active--; libPendingCount(); libRenderSoon(); next();
    });
  }
  next(); next();
}
function libRenderSoon(){
  clearTimeout(lib.renderTimer);
  lib.renderTimer = setTimeout(function(){ if (!el.libPanel.hidden) libRender(); }, 250);
}

/* ----- portadas de los álbumes (API de búsqueda de Deezer y de iTunes: gratis y sin clave; la respuesta se pide como script con «callback» (JSONP), que es
   la forma de leerlas desde una página de otro sitio o un archivo local). Se busca «artista + canción», se acepta el resultado solo si el artista
   coincide, y se guarda la imagen (o que no hay) para no volver a preguntar. Apple limita a unas 20 búsquedas por minuto: se hace
   una cada pocos segundos, solo para las filas que se ven y solo con la Biblioteca abierta. ----- */
function libSimple(s){                               /* «Guns N' Roses» = «Guns and Roses» = «Guns & Roses»; sin mayúsculas, acentos ni signos */
  return libNorm(s).replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(/^ +| +$/g, '').replace(/^the /, '').replace(/ n /g, ' and ');
}
/* Artistas que se escriben de varias formas y deben contar como el mismo (además de los que ya coinciden sin espacios ni signos, como «ACDC» y «AC/DC»).
   Para agregar otro: una lista nueva con sus nombres. Si la búsqueda con el nombre que trae el archivo no da resultado, se prueba también con los otros nombres de su lista. */
var LIB_ALIAS = [
  ['Panda', 'PXNDX'],
  ["Guns N' Roses", 'Guns and Roses', 'Guns & Roses'],
  ['AC/DC', 'ACDC']
];
function libArtKey(n){ return libSimple(n).replace(/ /g, ''); }
function libArtForms(name){                          /* las formas con que se puede comparar un artista: la suya y las de su lista de alias */
  var f = libSimple(name), k = libArtKey(name), out = [f];
  LIB_ALIAS.forEach(function(g){
    if (g.some(function(n){ return libArtKey(n) === k; })) g.forEach(function(n){ var x = libSimple(n); if (out.indexOf(x) < 0) out.push(x); });
  });
  return out;
}
function libArtistAlts(name){                        /* otros nombres con que probar la búsqueda si el que trae el archivo no da resultado */
  var k = libArtKey(name), out = [], low = String(name).toLowerCase();
  LIB_ALIAS.forEach(function(g){
    if (g.some(function(n){ return libArtKey(n) === k; })) g.forEach(function(n){ if (n.toLowerCase() !== low && out.indexOf(n) < 0) out.push(n); });
  });
  return out.slice(0, 2);
}
function libArtUrl(art, px){                         /* art = portada guardada: «host/ruta» de Apple (se completa con el tamaño) o de Deezer (dzcdn.net) */
  if (/^https?:/.test(art)) return art;
  if (/dzcdn\.net\//.test(art)){ var d = (px || 100) <= 56 ? 56 : 250; return 'https://' + art + '/' + d + 'x' + d + '-000000-80-0-0.jpg'; }
  px = px || 100;
  return 'https://' + art + '/' + px + 'x' + px + 'bb.jpg';
}
function libArtClean(u){                             /* solo imágenes de Apple en formato conocido; se guarda sin «https://» ni el tamaño */
  var m = /^https:\/\/([a-z0-9.-]+\.mzstatic\.com\/[^?#\s]+)\/\d+x\d+bb\.jpg$/i.exec(String(u || ''));
  return m ? m[1] : '';
}
function libJsonp(url){                              /* pide un script que llama a «callback» con la respuesta (JSONP): la forma de leer estas API desde un archivo local */
  return new Promise(function(resolve, reject){
    var cb = '__lgpIt' + (++lib.cbN), s = document.createElement('script'), done = false, timer;
    function end(ok){
      done = true; clearTimeout(timer);
      if (ok) delete window[cb]; else window[cb] = function(){};      /* si la respuesta llega tarde, que no cause errores */
      if (s.parentNode) s.parentNode.removeChild(s);
    }
    window[cb] = function(j){ if (done) return; end(true); resolve(j); };
    s.onerror = function(){ if (done) return; end(false); reject(new Error('red')); };
    timer = setTimeout(function(){ if (done) return; end(false); reject(new Error('tiempo')); }, 10000);
    s.src = url + '&callback=' + cb;
    document.head.appendChild(s);
  });
}
function libItunes(term){
  return libJsonp('https://itunes.apple.com/search?media=music&entity=song&limit=8&country=US&term=' + encodeURIComponent(term));
}
function dzSearch(term){                             /* Deezer: gratis y sin clave; deja unas 50 búsquedas cada 5 segundos */
  return libJsonp('https://api.deezer.com/search?limit=8&output=jsonp&q=' + encodeURIComponent(term));
}
function dzArtClean(u){                              /* solo imágenes de Deezer con su formato conocido; se guarda sin «https://» ni el tamaño */
  var m = /^https:\/\/([a-z0-9.-]+\.dzcdn\.net\/images\/cover\/[0-9a-f]{32})\/\d+x\d+[^\/?#\s]*\.jpg$/i.exec(String(u || ''));
  return m ? m[1] : '';
}
function dzResults(j){                               /* la respuesta de Deezer, en la misma forma que usa la selección */
  var rs = j && Array.isArray(j.data) ? j.data : [];
  return rs.map(function(r){
    if (!r || typeof r !== 'object') return null;
    var al = r.album || {}, ar = r.artist || {};
    return { artistName:ar.name, trackName:r.title_short || r.title, collectionName:al.title, art:dzArtClean(al.cover_medium) };
  });
}
function libSameArtist(want, got){                    /* ¿«got» es el mismo artista que «want»? (iguales, uno dentro del otro, sin espacios, o alias) */
  var wf = libArtForms(want), gf = libArtForms(got);
  return wf.some(function(a){
    return gf.some(function(ra){
      return ra === a || ra.indexOf(a) >= 0 || (ra.length > 2 && a.indexOf(ra) >= 0) || ra.replace(/ /g, '') === a.replace(/ /g, '');
    });
  });
}
function libPickFrom(rs, artist, song){               /* → { art, album } del mejor resultado ({ art:'', album:'' } si no hay ninguno que sirva) */
  var a = libSimple(artist), s = libSimple(song), best = '', album = '', top = 0;
  rs.forEach(function(r){
    if (!r || typeof r.artistName !== 'string' || typeof r.trackName !== 'string' || !r.art || !a || !s) return;
    var rt = libSimple(r.trackName);
    if (!libSameArtist(artist, r.artistName)) return;                                            /* otro artista: no sirve */
    var sc = rt === s ? 4 : (rt.indexOf(s) === 0 || s.indexOf(rt) === 0) ? 2 : rt.indexOf(s) >= 0 ? 1 : 0;
    if (!sc) return;
    if (/greatest hits|best of|collection|anthology|essential|compilation|karaoke|tribute|live|session|demo/i.test(String(r.collectionName || ''))) sc -= 1.5;
    if (sc > top){ top = sc; best = r.art; album = String(r.collectionName || '').replace(/\s+/g, ' ').replace(/\s+-\s+(Single|EP)$/i, '').replace(/^ | $/g, ''); }
  });
  return { art:best, album:album };
}
/* Busca con el nombre del archivo y, si no da resultado y el artista tiene otro nombre conocido (Panda = PXNDX…), también con ese */
function libAsk(search, pick, artist, song, gap){
  var names = [artist].concat(libArtistAlts(artist)), k = 0;
  function next(){
    return search(names[k] + ' ' + song).then(function(j){
      if (j && j.error) return { err:j.error };
      var r = pick(j, artist, song);
      if (r.art || ++k >= names.length) return r;
      return new Promise(function(ok){ setTimeout(ok, gap()); }).then(next);       /* la segunda búsqueda espera su turno, igual que las demás */
    });
  }
  return next();
}
function libPickCover(j, artist, song){                /* iTunes */
  var rs = j && Array.isArray(j.results) ? j.results : [];
  return libPickFrom(rs.map(function(r){
    return r && typeof r === 'object' ? { artistName:r.artistName, trackName:r.trackName, collectionName:r.collectionName, art:libArtClean(r.artworkUrl100) } : null;
  }), artist, song);
}
function libCoverImg(box, art, px){
  var im = new Image();
  im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.draggable = false;
  im.onerror = function(){ if (im.parentNode) im.parentNode.removeChild(im); };      /* sin conexión o imagen caída: queda el cuadro gris */
  im.src = libArtUrl(art, px);
  box.appendChild(im);
}
function libCoverFlush(){
  clearTimeout(lib.coverSaveTimer); lib.coverSaveTimer = 0;
  try { localStorage.setItem(LIB_COVER_KEY, JSON.stringify(lib.covers)); } catch (e) {}
}
function libCoverSave(){                              /* se guarda cada 1.5 s como máximo (no al final de una racha: con tantas búsquedas seguidas, nunca llegaría) y al cerrar la página */
  if (lib.coverSaveTimer) return;
  lib.coverSaveTimer = setTimeout(libCoverFlush, 1500);
}
window.addEventListener('pagehide', function(){ if (lib.coverSaveTimer) libCoverFlush(); });
function libCoverSet(it, res){
  var art = res.art || it.art || '';                 /* si ahora no se encuentra, se conserva la portada que ya había */
  lib.covers[it.ck] = [art, res.album]; libCoverSave();
  lib.items.forEach(function(x){                     /* también las otras versiones de la misma canción (por ejemplo .gp4 y .gp5) */
    if (x.ck !== it.ck) return;
    x.art = art; x.itAlb = res.album;
    x.album = x.alb || x.itAlb || ''; x.key = libKey(x);
    if (!x.tr || !x.tr.isConnected) return;
    var box = x.tr.querySelector('.lib-cover'), ca = x.tr.querySelector('.c-album');
    if (art && box && !box.querySelector('img')) libCoverImg(box, art);
    if (ca) ca.textContent = x.album;                /* el orden no cambia solo: se actualiza en la próxima búsqueda u ordenación */
  });
  if (now.ck && now.ck === it.ck){ now.need = false; now.art = art; nowCoverDraw(art); }          /* la canción abierta, en la barra */
}
function libNeedsCover(it){ return !!it.ck && (it.art === null || (it.itAlb === null && !it.alb)); }   /* sin buscar todavía, o falta el álbum y el archivo no lo trae */
/* Planificador de portadas. Dos fuentes:
   · Deezer (rápida): hasta 3 búsquedas a la vez, una cada ~0.14 s (≈ 7 por segundo; su límite es de unas 10), de TODA la lista aunque aún no se vea,
     empezando por la canción abierta, luego las filas que se ven y luego el resto, en el orden de la lista. Se activa al abrir la Biblioteca por primera vez.
   · iTunes (lenta, unas 17 por minuto): solo para lo que Deezer no encontró (o si Deezer no responde), y solo para las filas que se ven.
   Lo encontrado se guarda, así que la próxima vez no se espera nada. */
function libSongTerm(song){ return song.replace(/\s*[\(\[][^\)\]]*[\)\]]\s*$/, '') || song; }       /* «(solo)», «(Acoustic)», «(3)» al final no son parte del título */
function libCoverOk(it, kind){
  if (!it || !it.ck || !libNeedsCover(it) || lib.fly[it.ck]) return false;
  return kind === 'dz' ? !lib.dzMiss[it.ck] : (!!lib.dzMiss[it.ck] || lib.dz.off);
}
function libCoverNext(kind){                         /* la siguiente canción a buscar con esa fuente, o null */
  var nowOk = now.need && !!now.ck && !lib.fly[now.ck] && (kind === 'dz' ? !lib.dzMiss[now.ck] : (!!lib.dzMiss[now.ck] || lib.dz.off));
  if (nowOk) return { ck:now.ck, artist:now.artist, song:now.song, art:now.art };      /* una copia: si se abre otra canción mientras se busca, el resultado no se cambia de canción */
  var rows = el.libRows.children, i, p, it;
  if (kind === 'it' && el.libPanel.hidden) return null;
  if (kind === 'dz' && !lib.opened) return null;
  for (i = 0; i < rows.length; i++){                 /* primero las filas que se ven */
    p = rows[i].getAttribute('data-path');
    if (lib.vis[p] && libCoverOk(lib.map[p], kind)) return lib.map[p];
  }
  if (kind === 'it') return null;
  for (i = 0; i < rows.length; i++){                 /* luego el resto de la lista, en su orden */
    it = lib.map[rows[i].getAttribute('data-path')];
    if (libCoverOk(it, kind)) return it;
  }
  for (i = 0; i < lib.items.length; i++) if (libCoverOk(lib.items[i], kind)) return lib.items[i];      /* y lo que el buscador o los filtros esconden */
  return null;
}
function dzPump(){
  var d = lib.dz;
  if (d.off || navigator.onLine === false) return;
  while (d.busy < d.par){
    var wait = d.next - Date.now();
    if (wait > 0){ if (!d.timer) d.timer = setTimeout(function(){ d.timer = 0; dzPump(); }, wait); return; }
    var it = libCoverNext('dz');
    if (!it) return;
    dzRun(it);
  }
}
function dzRun(it){
  var d = lib.dz, song = libSongTerm(it.song);
  d.busy++; d.next = Date.now() + d.gap; lib.fly[it.ck] = 1;
  libAsk(dzSearch, function(j, a, sg){ return libPickFrom(dzResults(j), a, sg); }, it.artist, song, function(){ var w = Math.max(0, d.next - Date.now()); d.next = Date.now() + w + d.gap; return w; }).then(function(res){
    if (res.err){                                    /* «Quota limit exceeded» (código 4): se espera un poco y se sigue */
      var er = res.err;
      if (er.code === 4 || /quota/i.test(String(er.message || ''))){
        d.next = Date.now() + 5500; d.quota++;
        d.gap = Math.min(700, Math.round(d.gap * 1.6));              /* y se va más despacio */
        throw new Error('cuota');
      }
      lib.dzMiss[it.ck] = 1; return;
    }
    d.fails = 0;
    if (res.art) libCoverSet(it, res); else lib.dzMiss[it.ck] = 1;           /* sin resultado: lo intenta iTunes */
  }).catch(function(e){
    if (e && e.message === 'cuota') return;
    lib.dzTry[it.ck] = (lib.dzTry[it.ck] || 0) + 1;
    if (lib.dzTry[it.ck] >= 2) lib.dzMiss[it.ck] = 1;
    if (++d.fails >= 4) d.off = true;                /* no responde (sin conexión, bloqueado…): se usa solo iTunes */
    else d.next = Math.max(d.next, Date.now() + 1500);
  }).then(function(){
    d.busy--; delete lib.fly[it.ck];
    libCoverPump();
  });
}
function itPump(){
  if (lib.coverBusy || lib.coverTimer || lib.coverOff || navigator.onLine === false) return;
  if (!libCoverNext('it')) return;
  var wait = lib.coverNext - Date.now();
  if (wait > 0){ lib.coverTimer = setTimeout(function(){ lib.coverTimer = 0; itPump(); }, wait); return; }
  var it = libCoverNext('it');
  if (!it) return;
  var song = libSongTerm(it.song);
  lib.coverBusy = true; lib.fly[it.ck] = 1;
  libAsk(libItunes, libPickCover, it.artist, song, function(){ return lib.coverGap; }).then(function(res){
    lib.coverFails = 0; lib.coverPauses = 0;
    libCoverSet(it, res);
  }).catch(function(){
    if (++lib.coverFails >= 2){                                      /* falla seguido (sin conexión, límite de Apple…): pausa; si insiste, se rinde hasta recargar */
      lib.coverFails = 0; lib.coverNext = Date.now() + lib.coverPause;
      if (++lib.coverPauses >= 3) lib.coverOff = true;
    }
  }).then(function(){
    lib.coverBusy = false; delete lib.fly[it.ck]; lib.coverNext = Math.max(lib.coverNext, Date.now() + lib.coverGap);
    libCoverPump();
  });
}
function libCoverPump(){ dzPump(); itPump(); }
function libObserve(){                                               /* qué filas se ven en la lista (con un margen) */
  if (!('IntersectionObserver' in window)) return;
  if (lib.io) lib.io.disconnect();
  lib.vis = {};
  if (!lib.io) lib.io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var p = e.target.getAttribute('data-path');
      if (e.isIntersecting) lib.vis[p] = 1; else delete lib.vis[p];
    });
    libCoverPump();
  }, { root:el.libList, rootMargin:'120px 0px' });
  [].forEach.call(el.libRows.children, function(tr){ lib.io.observe(tr); });
}

/* Orden: por nombre de la canción, por artista o por álbum (los que no tienen artista o álbum van siempre al final); A–Z o Z–A */
function libSorted(list){
  var k = lib.sort.key, d = lib.sort.dir;
  return list.slice().sort(function(a, b){
    var c;
    if (k === 'album'){
      if (!a.album !== !b.album) return a.album ? -1 : 1;
      c = LIB_COLL.compare(a.album, b.album) * d;
      return c || LIB_COLL.compare(a.artist, b.artist) || LIB_COLL.compare(a.song, b.song);
    }
    if (k === 'artist'){
      if (!a.artist !== !b.artist) return a.artist ? -1 : 1;
      c = LIB_COLL.compare(a.artist, b.artist) * d;
      return c || LIB_COLL.compare(a.song, b.song);
    }
    c = LIB_COLL.compare(a.song, b.song) * d;
    return c || LIB_COLL.compare(a.artist, b.artist);
  });
}
function libCell(tag, cls, text){
  var c = document.createElement(tag);
  c.className = cls; c.textContent = text;
  return c;
}
function libWords(){ return libNorm(lib.filter).split(/\s+/).filter(Boolean); }
function libMatch(it, words, skip){                  /* skip: 'tun' o 'str' ignora ese filtro (para contar lo que saldría al elegir otra opción) */
  if (skip !== 'tun' && lib.fTun && it.tuning !== lib.fTun) return false;
  if (skip !== 'str' && lib.fStr && it.strings !== lib.fStr) return false;
  return words.every(function(w){ return it.key.indexOf(w) >= 0; });
}
/* Filas fantasma: ocupan el lugar de la lista (mismas columnas) mientras se dibujan las canciones */
var LIB_GHOST = { name:[74,58,66,52,80,62,70,56,78,60,68,54,76,64,72,50], artist:[56,44,52,40,60,48,54,42], album:[62,50,58,46,66,52,60,44], tun:[70,58,64,52], str:[64,52,58] };
function libSkeleton(){
  var frag = document.createDocumentFragment(), n = Math.max(10, Math.ceil((window.innerHeight || 700) / 56)), i;
  function cell(cls, w){
    var td = document.createElement('td'), g = document.createElement('span');
    td.className = cls; g.className = 'g' + (cls === 'c-cover' ? ' g-cover' : '');
    if (w) g.style.width = w + '%';
    td.appendChild(g);
    return td;
  }
  for (i = 0; i < n; i++){
    var tr = document.createElement('tr');
    tr.className = 'lib-ghost'; tr.setAttribute('aria-hidden', 'true');
    tr.appendChild(cell('c-cover'));
    tr.appendChild(cell('c-name', LIB_GHOST.name[i % LIB_GHOST.name.length]));
    tr.appendChild(cell('c-artist', LIB_GHOST.artist[i % LIB_GHOST.artist.length]));
    tr.appendChild(cell('c-album', LIB_GHOST.album[i % LIB_GHOST.album.length]));
    tr.appendChild(cell('c-tun', LIB_GHOST.tun[i % LIB_GHOST.tun.length]));
    tr.appendChild(cell('c-str', LIB_GHOST.str[i % LIB_GHOST.str.length]));
    frag.appendChild(tr);
  }
  el.libRows.replaceChildren(frag);
  el.libEmpty.hidden = true;
  el.libList.setAttribute('aria-busy', 'true');
  el.libCount.textContent = 'Cargando…';
}
function libRender(){
  if (!lib.items.length && lib.loading){ libSkeleton(); return; }        /* primera vez y sin lista guardada: fantasmas hasta que llegue la lista */
  var words = libWords();
  var shown = libSorted(lib.items.filter(function(it){ return libMatch(it, words); }));
  var keep = el.libList.scrollTop, frag = document.createDocumentFragment();
  shown.forEach(function(it){
    var tr = document.createElement('tr'), cv = document.createElement('td'), box = document.createElement('span'), td = document.createElement('td'), b = document.createElement('button');
    tr.className = 'lib-row' + (it.name === S.fileName ? ' is-current' : '');
    tr.setAttribute('data-path', it.path); tr.title = it.name;
    cv.className = 'c-cover'; box.className = 'lib-cover'; cv.appendChild(box);
    if (it.art) libCoverImg(box, it.art);
    tr.appendChild(cv);
    td.className = 'c-name'; b.type = 'button'; b.className = 'lib-item'; b.textContent = it.song;
    if (it.name === S.fileName) b.setAttribute('aria-current', 'true');
    td.appendChild(b); tr.appendChild(td);
    tr.appendChild(libCell('td', 'c-artist', it.artist));
    tr.appendChild(libCell('td', 'c-album', it.album));
    tr.appendChild(libCell('td', 'c-tun', it.tuning || ''));
    tr.appendChild(libCell('td', 'c-str', it.strings ? it.strings + ' Cuerdas' : ''));
    it.tr = tr;
    frag.appendChild(tr);
  });
  el.libRows.replaceChildren(frag);
  el.libList.scrollTop = keep;
  libObserve();
  el.libEmpty.hidden = shown.length > 0;
  el.libEmpty.textContent = shown.length ? '' : !lib.items.length ? 'No hay archivos de Guitar Pro en el repositorio.' : lib.fTun || lib.fStr ? 'No hay canciones con esos filtros' + (words.length ? ' y esa búsqueda.' : '.') : 'No hay canciones con «' + lib.filter.trim() + '».';
  el.libFilterTun.classList.toggle('is-active', !!lib.fTun);
  el.libFilterStr.classList.toggle('is-active', !!lib.fStr);
  [['name', el.libSortName], ['artist', el.libSortArtist], ['album', el.libSortAlbum]].forEach(function(p){
    var th = p[1].parentNode;
    if (lib.sort.key === p[0]) th.setAttribute('aria-sort', lib.sort.dir === 1 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
  });
  var n = lib.items.length, txt = !n ? '' : shown.length === n ? n + (n === 1 ? ' canción' : ' canciones') : shown.length + ' de ' + n;
  if (lib.pending && lib.analyzing) txt += ' · leyendo afinaciones (' + lib.pending + ')';
  el.libCount.textContent = txt;
  el.libNote.textContent = lib.note; el.libNote.hidden = !lib.note;
}
/* ----- Afinación y Cuerdas: al pulsar el encabezado sale la lista de opciones (una sola a la vez); la primera es «Todas…» ----- */
function libPopOpen(){ return !el.libPop.hidden; }
function libPopClose(toBtn, byPointer){
  if (!libPopOpen()) return;
  var btn = lib.pop === 'str' ? el.libFilterStr : el.libFilterTun;
  el.libPop.hidden = true; btn.setAttribute('aria-expanded', 'false'); lib.pop = '';
  if (byPointer) lib.popAt = Date.now();             /* el clic que cerró la lista no debe abrir una canción */
  if (toBtn) btn.focus({ preventScroll:true });
}
function libPopOptions(kind){
  var words = libWords(), tot = {}, fac = {}, order = [], all = 0;
  lib.items.forEach(function(it){
    var v = kind === 'tun' ? it.tuning : it.strings, ok = libMatch(it, words, kind);
    if (ok) all++;                                    /* «Todas…» incluye también las canciones sin afinación (sin guitarra) */
    if (!v) return;
    tot[v] = (tot[v] || 0) + 1;
    if (ok) fac[v] = (fac[v] || 0) + 1;
  });
  order = Object.keys(tot);
  if (kind === 'tun') order.sort(function(a, b){ return tot[b] - tot[a] || LIB_COLL.compare(a, b); });      /* las más comunes primero */
  else order.sort(function(a, b){ return a - b; });
  var out = [{ v:kind === 'tun' ? '' : 0, label:kind === 'tun' ? 'Todas las afinaciones' : 'Todas las cuerdas', n:all, sep:true }];
  order.forEach(function(k){ out.push({ v:kind === 'tun' ? k : +k, label:kind === 'tun' ? k : k + ' Cuerdas', n:fac[k] || 0 }); });
  return out;
}
function libPopShow(kind){
  var btn = kind === 'str' ? el.libFilterStr : el.libFilterTun, cur = kind === 'tun' ? lib.fTun : lib.fStr;
  if (libPopOpen()) libPopClose();
  var opts = libPopOptions(kind), frag = document.createDocumentFragment();
  opts.forEach(function(o){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lib-opt' + (o.sep ? ' is-sep' : '') + (o.n ? '' : ' is-zero');
    b.setAttribute('role', 'option'); b.setAttribute('aria-selected', o.v === cur ? 'true' : 'false'); b.setAttribute('data-v', String(o.v));
    b.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg><span class="o-l"></span><span class="o-n"></span>';
    b.querySelector('.o-l').textContent = o.label; b.querySelector('.o-n').textContent = o.n;
    frag.appendChild(b);
  });
  el.libPop.replaceChildren(frag);
  el.libPop.setAttribute('aria-label', kind === 'tun' ? 'Afinación' : 'Cuerdas');
  var pr = el.libPanel.getBoundingClientRect(), br = btn.getBoundingClientRect();
  var w = Math.min(280, pr.width - 24), left = br.left - pr.left, top = br.bottom - pr.top + 4;
  if (left + w > pr.width - 12) left = br.right - pr.left - w;                    /* si no cabe a la derecha, se alinea con el borde derecho del encabezado */
  el.libPop.style.width = w + 'px';
  el.libPop.style.left = Math.max(12, left) + 'px';
  el.libPop.style.top = top + 'px';
  el.libPop.style.maxHeight = Math.max(120, Math.min(360, pr.height - top - 12)) + 'px';
  el.libPop.hidden = false; lib.pop = kind; btn.setAttribute('aria-expanded', 'true');
  var sel = el.libPop.querySelector('[aria-selected="true"]') || el.libPop.firstChild;
  if (sel){ sel.focus({ preventScroll:true }); sel.scrollIntoView({ block:'nearest' }); }
}
function libPopPick(opt){
  var kind = lib.pop, raw = opt.getAttribute('data-v');
  if (kind === 'tun') lib.fTun = raw; else lib.fStr = +raw || 0;
  libPopClose();
  libRender(); el.libList.scrollTop = 0;
  el.libSearch.focus({ preventScroll:true });
}
/* La ventana aparece al instante con filas fantasma; la lista real se dibuja justo después de que el navegador pinte esa primera imagen. */
var libFillTok = 0;
function libOnOpen(){
  lib.opened = true;
  libPopClose();
  el.libSearch.value = ''; lib.filter = '';
  var tok = ++libFillTok;
  libSkeleton();
  el.libList.scrollTop = 0;
  el.libSearch.focus({ preventScroll:true });
  var go = function(){ libFill(tok); };
  if (window.requestAnimationFrame) requestAnimationFrame(function(){ setTimeout(go, 0); }); else setTimeout(go, 0);
  if (!lib.live && !lib.loading && Date.now() - lib.tried > 600000) libRefresh();      /* una vez por sesión (y, si falla, otra vez a los 10 minutos) */
}
function libFill(tok){
  if (tok !== libFillTok || el.libPanel.hidden) return;
  libRender(); libBusy();
  if (!lib.items.length && lib.loading) return;                         /* aún sin lista: siguen los fantasmas (libRefresh dibuja al terminar) */
  if (!lib.filter){
    el.libList.scrollTop = 0;
    var cur = el.libRows.querySelector('.is-current');
    if (cur) cur.scrollIntoView({ block:'center', inline:'start' });      /* solo vertical: en pantallas chicas la tabla no debe correrse hacia un lado */
  }
  if (!('IntersectionObserver' in window)) libCoverPump();       /* con el observador, la búsqueda arranca cuando ya se sabe qué filas se ven */
}
/* Descarga la canción elegida y la abre como si se hubiera elegido desde el disco */
function libOpen(it){
  if (!it) return;
  closeMenus(); focusScore();
  if (!S.api){ setMsg({ text:'El programa todavía está iniciando. Inténtalo en unos segundos.', kind:'error' }); return; }
  var tok = ++lib.openToken;
  setMsg({ text:'Descargando «' + it.name + '»…', kind:'busy' });
  fetch(libRawUrl(it.path)).then(function(r){
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.arrayBuffer();
  }).then(function(buf){
    if (tok !== lib.openToken) return;
    openFile(new File([buf], it.name, { type:'application/octet-stream' }));
  }).catch(function(){
    if (tok !== lib.openToken) return;
    setMsg({ text:'No se pudo descargar «' + it.name + '». Revisa tu conexión a internet.', kind:'error' });
  });
}
function bindLibrary(){
  libLoadSaved();
  el.libBtn.addEventListener('click', function(){ toggleMenu('lib'); });
  el.libClose.addEventListener('click', function(){ closeMenus(); focusScore(); });
  el.libRefresh.addEventListener('click', function(){ libRefresh(); el.libSearch.focus({ preventScroll:true }); });
  [el.libFilterTun, el.libFilterStr].forEach(function(btn){
    btn.addEventListener('click', function(){
      var kind = btn.getAttribute('data-filter');
      if (libPopOpen() && lib.pop === kind) libPopClose(true); else libPopShow(kind);
    });
  });
  var libSX = 0;
  el.libList.addEventListener('scroll', function(){          /* la lista de filtro sale bajo su encabezado: si la tabla se desplaza hacia un lado, se cierra */
    if (el.libList.scrollLeft !== libSX){ libSX = el.libList.scrollLeft; libPopClose(); }
  }, { passive:true });
  el.libPop.addEventListener('click', function(e){
    var o = e.target.closest && e.target.closest('.lib-opt');
    if (o) libPopPick(o);
  });
  el.libPop.addEventListener('keydown', function(e){
    var opts = [].slice.call(el.libPop.querySelectorAll('.lib-opt')), k = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End'){
      e.preventDefault();
      k = e.key === 'Home' ? 0 : e.key === 'End' ? opts.length - 1 : Math.min(opts.length - 1, Math.max(0, k + (e.key === 'ArrowDown' ? 1 : -1)));
      opts[k].focus();
    }
  });
  el.libPop.addEventListener('focusout', function(e){                           /* al salir con Tab, la lista se cierra */
    var to = e.relatedTarget;
    if (to && !el.libPop.contains(to) && to !== el.libFilterTun && to !== el.libFilterStr) libPopClose();
  });
  [el.libSortName, el.libSortArtist, el.libSortAlbum].forEach(function(btn){
    btn.addEventListener('click', function(){
      var key = btn.getAttribute('data-sort');
      if (lib.sort.key === key) lib.sort.dir = -lib.sort.dir; else lib.sort = { key:key, dir:1 };
      try { localStorage.setItem(LIB_SORT_KEY, JSON.stringify(lib.sort)); } catch (e) {}
      libRender(); el.libList.scrollTop = 0;
      el.libSearch.focus({ preventScroll:true });
    });
  });
  el.libSearch.addEventListener('input', function(){ lib.filter = el.libSearch.value; libRender(); el.libList.scrollTop = 0; });
  el.libSearch.addEventListener('keydown', function(e){
    var first = el.libRows.querySelector('.lib-item');
    if (!first) return;
    if (e.key === 'ArrowDown'){ e.preventDefault(); first.focus(); }
    else if (e.key === 'Enter'){ e.preventDefault(); first.click(); }
  });
  el.libRows.addEventListener('click', function(e){
    var tr = e.target.closest && e.target.closest('tr.lib-row');
    if (tr && Date.now() - lib.popAt > 500) libOpen(lib.map[tr.getAttribute('data-path')]);      /* si el clic solo cerró una lista de filtro, no se abre la canción */
  });
  el.libRows.addEventListener('keydown', function(e){
    var items = [].slice.call(el.libRows.querySelectorAll('.lib-item')), k = items.indexOf(document.activeElement);
    if (k < 0) return;
    if (e.key === 'ArrowDown'){ e.preventDefault(); if (k < items.length - 1) items[k + 1].focus(); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); if (k > 0) items[k - 1].focus(); else el.libSearch.focus(); }
    else if (e.key === 'Home'){ e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End'){ e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) el.libSearch.focus();   /* al teclear, se sigue escribiendo en el buscador */
  });
}

