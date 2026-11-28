/* ---------- tooltips de los botones ---------- */
/* Aparecen cuando el mouse se queda un momento sobre un botón (data-tip apunta a su definición en TIPS) y dicen su nombre y su atajo. */
function pitchDesc(){
  if (!S.pitch) return 'Sin cambio';
  var sm = pitchSemis();
  return 'Ahora: ' + fmtPitch(S.pitch) + ' (' + (sm > 0 ? '+' : '') + sm + ' semitono' + (Math.abs(sm) === 1 ? '' : 's') + ')';
}
var TIPS = {
  libBtn:      { name:'Biblioteca', desc:'Busca la canción que quieras abrir', sc:'lib' },
  libMoreBtn:  { name:'Más opciones', desc:'Cargar un archivo o descargar la tab abierta', keys:['Ctrl','O'], keysLabel:'Cargar archivo' },
  playBtn:     function(){ return { name:el.play.getAttribute('aria-label') || 'Reproducir', sc:'play' }; },
  tracksBtn:   { name:'Pistas', desc:'Elige qué pista ver, silenciar o aislar', sc:'tracks', rows:['trackPrev','trackNext','mute','solo'] },
  tempoBox:    { name:'Tempo', desc:'Con doble clic en BPM vuelve al tempo original' },
  speedDown:   { name:'Disminuir velocidad', sc:'speedDown' },
  speedBtn:    { name:'Velocidad', rows:['speedUp','speedDown'] },
  speedUp:     { name:'Aumentar velocidad', sc:'speedUp' },
  pitchBtn:    function(){ return { name:'Tono', desc:pitchDesc(), sc:'pitch' }; },
  pitchDown:   { name:'Bajar medio tono', sc:'pitchDown' },
  pitchUp:     { name:'Subir medio tono', sc:'pitchUp' },
  countBtn:    { name:'Contador', desc:'Suena un compás de tics antes de reproducir', sc:'count' },
  loopBtn:     { name:'Repetir', desc:'Repite la pieza o el fragmento', sc:'repeat' },
  loopModeBtn: { name:'Loop', desc:'Selecciona un fragmento y repítelo', sc:'loop' },
  loopMenuBtn: { name:'Incremento de velocidad', desc:'Sube la velocidad en cada vuelta del Loop' },
  settingsBtn: { name:'Configuraciones', sc:'settings' },
  fretboard:   function(){
    if (!el.scalesPanel.hidden) return null;                         /* con el menú de Escalas abierto no se muestra */
    return { name:'Diapasón', desc:'Doble clic para abrir Escalas', atPointer:true, rows:[{ id:'board', label:'Activar o desactivar diapasón' }, { id:'scales', label:'Activar o desactivar Escalas' }] };
  },
  zoomBtn:     { name:'Zoom', desc:'Elige cuánto se ve de la partitura', rows:['zoomIn','zoomOut'] },
  zoomOut:     { name:'Reducir zoom', sc:'zoomOut' },
  zoomIn:      { name:'Aumentar zoom', sc:'zoomIn' },
  trackNow:    { name:'Suena en este compás' },
  chipMute:    function(b){ var d = { name:'Mute', desc:'Silencia esta pista' }; if (b.closest('.track.is-active')) d.sc = 'mute'; return d; },
  chipSolo:    function(b){ var d = { name:'Solo', desc:'Escucha solo esta pista' }; if (b.closest('.track.is-active')) d.sc = 'solo'; return d; }
};
var tipEl = null, tipTarget = null, tipMuted = null, tipTimer = 0, tipSeen = 0, tipPt = { x:-1, y:-1 };
var TIP_DELAY = 950, TIP_DELAY_NEXT = 350;
function tipClear(){
  clearTimeout(tipTimer); tipTimer = 0;
  if (tipEl && !tipEl.hidden){ tipEl.classList.remove('show'); tipEl.hidden = true; tipSeen = Date.now(); }
}
function tipRow(label, keys){
  var row = document.createElement('div'); row.className = 'tip-extra';
  var a = document.createElement('span'); a.textContent = label;
  var b = document.createElement('span'); b.className = 'tip-keys'; b.appendChild(capsNode(keys));
  row.appendChild(a); row.appendChild(b);
  return row;
}
function tipShow(target){
  var def = TIPS[target.dataset.tip];
  if (typeof def === 'function') def = def(target);
  if (!def || target.getAttribute('aria-expanded') === 'true') return;
  tipEl.replaceChildren();
  var main = document.createElement('div'); main.className = 'tip-main';
  var nm = document.createElement('span'); nm.className = 'tip-name'; nm.textContent = def.name; main.appendChild(nm);
  var keys = def.keys || (def.sc && SC[def.sc] ? SC[def.sc].keys : null);
  if (keys && !def.keysLabel){ var kk = document.createElement('span'); kk.className = 'tip-keys'; kk.appendChild(capsNode(keys)); main.appendChild(kk); }
  tipEl.appendChild(main);
  if (def.desc){ var ds = document.createElement('div'); ds.className = 'tip-desc'; ds.textContent = def.desc; tipEl.appendChild(ds); }
  if (keys && def.keysLabel) tipEl.appendChild(tipRow(def.keysLabel, keys));
  (def.rows || []).forEach(function(r){
    var it = SC[typeof r === 'string' ? r : r.id];
    if (it) tipEl.appendChild(tipRow(typeof r === 'string' ? it.name : r.label, it.keys));
  });
  tipEl.style.left = '0px'; tipEl.style.top = '0px';              /* se mide desde la esquina, para que su ancho no dependa de dónde estuvo antes */
  tipEl.hidden = false;
  var r = target.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  if (def.atPointer && tipPt.x >= 0) r = { left:tipPt.x, width:0, top:tipPt.y - 6, bottom:tipPt.y + 12 };      /* en un elemento grande (el diapasón) sale junto al puntero */
  var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  var x = Math.max(8, Math.min(vw - w - 8, Math.round(r.left + r.width / 2 - w / 2)));
  var y = Math.round(r.bottom + 10);
  if (y + h > vh - 8) y = Math.max(8, Math.round(r.top - h - 10));
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  void tipEl.offsetWidth;
  tipEl.classList.add('show');
}
function initTips(){
  tipEl = el.tip;
  Object.keys(TIPS).forEach(function(id){
    var b = $(id);
    if (!b) return;
    b.dataset.tip = id;
    b.removeAttribute('title');
  });
  document.addEventListener('pointermove', function(e){ tipPt.x = e.clientX; tipPt.y = e.clientY; }, { capture:true, passive:true });
  document.addEventListener('pointerover', function(e){
    tipPt.x = e.clientX; tipPt.y = e.clientY;
    if (e.pointerType === 'touch') return;
    var t = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    if (t === tipTarget) return;
    tipClear();
    tipTarget = t;
    if (t && t === tipMuted) return;                 /* tras un clic, el mismo botón no vuelve a mostrar su tooltip hasta que el mouse salga de él */
    tipMuted = null;
    if (!t) return;
    var delay = Date.now() - tipSeen < 600 ? TIP_DELAY_NEXT : TIP_DELAY;
    tipTimer = setTimeout(function(){ if (tipTarget === t && t.isConnected) tipShow(t); }, delay);
  }, true);
  document.addEventListener('pointerdown', function(){ tipClear(); tipMuted = tipTarget; }, true);
  document.documentElement.addEventListener('pointerleave', function(){ tipClear(); tipTarget = null; });
  window.addEventListener('blur', function(){ tipClear(); tipTarget = null; });
  document.addEventListener('wheel', function(){ tipClear(); }, { capture:true, passive:true });      /* (el scroll no: al reproducir la partitura se desplaza sola y no debe quitar el tooltip) */
}

