

var $ = function(id){ return document.getElementById(id); };
var el = {
  scalesPanel:$('scalesPanel'), scaleAnchor:$('scaleAnchor'), scaleSwitch:$('scaleSwitch'), scaleKeys:$('scaleKeys'), scaleBtn:$('scaleBtn'), scaleBtnTxt:$('scaleBtnTxt'), scalePop:$('scalePop'), scaleSearch:$('scaleSearch'), scaleList:$('scaleList'), scaleEmpty:$('scaleEmpty'), scaleDots:$('boardScale'), scaleTitle:$('scaleTitle'),
  libMoreBtn:$('libMoreBtn'), libMorePanel:$('libMorePanel'), uploadBtn:$('uploadBtn'), downloadBtn:$('downloadBtn'), emptyOpen:$('emptyOpen'), emptyLib:$('emptyLib'), file:$('file'),
  libBtn:$('libBtn'), libPanel:$('libPanel'), libSearch:$('libSearch'), libList:$('libList'), libRows:$('libRows'), libEmpty:$('libEmpty'), libCount:$('libCount'), libRefresh:$('libRefresh'), libClose:$('libClose'), libNote:$('libNote'), libSortName:$('libSortName'), libSortArtist:$('libSortArtist'), libSortAlbum:$('libSortAlbum'), libFilterTun:$('libFilterTun'), libFilterStr:$('libFilterStr'), libPop:$('libPop'),
  play:$('playBtn'), time:$('time'), seek:$('seek'),
  toolbar:document.querySelector('.toolbar'),
  nowCover:$('nowCover'), fileName:$('fileName'), fileTitle:$('fileTitle'), fileArtist:$('fileArtist'), tempoInput:$('tempoInput'), tempoBox:$('tempoBox'), tempoUnit:$('tempoUnit'), detailsSwitch:$('detailsSwitch'),
  speedDown:$('speedDown'), speedUp:$('speedUp'), speedBtn:$('speedBtn'), speedLabel:$('speedLabel'), speedPanel:$('speedPanel'),
  pitchBox:$('pitchBox'), pitchDown:$('pitchDown'), pitchUp:$('pitchUp'), pitchLabel:$('pitchLabel'), pitchBtn:$('pitchBtn'), pitchPanel:$('pitchPanel'), speedBox:$('speedBox'), nowWrap:$('nowWrap'), libMenu:$('libMenu'), transport:$('transport'), rightGroup:$('rightGroup'), tracksMenu:$('tracksMenu'), bottomBar:$('bottomBar'), barGrip:$('barGrip'), barMain:$('barMain'), barOptions:$('barOptions'), barOptionsIn:$('barOptionsIn'),
  settingsBack:$('settingsBack'), settingsTitle:$('settingsTitle'), settingsMain:$('settingsMain'), keysView:$('keysView'), keysLink:$('keysLink'), tip:$('tip'),
  tracksBtn:$('tracksBtn'), tracksPanel:$('tracksPanel'), tracksList:$('tracksList'), curTrack:$('curTrack'),
  countBtn:$('countBtn'), loopBtn:$('loopBtn'), loopModeBtn:$('loopModeBtn'), loopMenuBtn:$('loopMenuBtn'), loopPanel:$('loopPanel'), rampSwitch:$('rampSwitch'),
  rampFromDown:$('rampFromDown'), rampFromUp:$('rampFromUp'), rampFromBtn:$('rampFromBtn'), rampFromLabel:$('rampFromLabel'), rampFromList:$('rampFromList'),
  rampToDown:$('rampToDown'), rampToUp:$('rampToUp'), rampToBtn:$('rampToBtn'), rampToLabel:$('rampToLabel'), rampToList:$('rampToList'),
  rampIncDown:$('rampIncDown'), rampIncUp:$('rampIncUp'), rampIncBtn:$('rampIncBtn'), rampIncLabel:$('rampIncLabel'), rampIncList:$('rampIncList'),
  rampLaps:$('rampLaps'), rampLapsBox:$('rampLapsBox'), rampLapsUnit:$('rampLapsUnit'), rampLapsDown:$('rampLapsDown'), rampLapsUp:$('rampLapsUp'),
  zoomIn:$('zoomIn'), zoomOut:$('zoomOut'), zoomLabel:$('zoomLabel'), zoomBtn:$('zoomBtn'), zoomPanel:$('zoomPanel'),
  settingsBtn:$('settingsBtn'), settingsPanel:$('settingsPanel'), settingsClose:$('settingsClose'), themeList:$('themeList'), boardSwitch:$('boardSwitch'), keysSwitch:$('keysSwitch'), keysPosList:$('keysPosList'), keysNamesSwitch:$('keysNamesSwitch'), railColorList:$('railColorList'), boardThemeList:$('boardThemeList'), noteColorList:$('noteColorList'), keysThemeList:$('keysThemeList'), keysNoteColorList:$('keysNoteColorList'), boardPosList:$('boardPosList'), sheetModeList:$('sheetModeList'), libStrSwitch:$('libStrSwitch'), inlayList:$('inlayList'),
  viewport:$('viewport'), sheet:$('sheet'), host:$('alphaTab'), pill:$('pill'),
  fretbar:$('fretbar'), fb:$('fretboard'), board:$('board'), frets:$('boardFrets'), dots:$('boardDots'), strs:$('boardStrings'), markers:$('markers'), boardNote:$('boardNote'), fretTuning:$('fretTuning'), ftName:$('ftName'), ftNotes:$('ftNotes'),
  pianoWhite:$('pianoWhite'), pianoBlack:$('pianoBlack'), keyboardCard:$('keyboardCard'), pkScaleTitle:$('pkScaleTitle')
};

var ICON_PLAY  = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>';
var ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>';
var ICON_PAN   = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h12"/><path d="M5 5 2 8l3 3"/><path d="M11 5l3 3-3 3"/></svg>';
var ICON_VOL   = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6v4h2.6L8.5 12.8V3.2L5.1 6z"/><path d="M11 5.8a3.2 3.2 0 0 1 0 4.4"/></svg>';

var ZOOM_MIN = 30, ZOOM_MAX = 200, ZOOM_STEP = 10;
var SPEED_MIN = 50, SPEED_MAX = 150, SPEED_STEP = 5, SPEED_LIST_STEP = 10;

var S = {
  api:null, score:null, active:0,
  muted:new Set(), solo:new Set(), vol:{}, pan:{}, speed:100, pitch:0, details:false, loopOn:false,
  playing:false, ready:false, endTime:0, scrubbing:false,
  zoom:100, loop:false, range:false,
  msg:null, msgTimer:0, holdTop:false,
  theme:'light', scoreDark:false, restoreScroll:null, restoreRatio:null, scrollMode:1, scrollTimer:0,
  tempoList:[], tempoBase:120, tempo:120, tempoTimer:0, resume:null
};

/* ---------- utilidades ---------- */
function fmt(ms){
  var s = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function setSeekFill(){
  var v = Number(el.seek.value) / Number(el.seek.max) * 100;
  el.seek.style.setProperty('--p', v + '%');
}

/* ---------- aviso flotante ---------- */
function setMsg(msg, autoClearMs){
  clearTimeout(S.msgTimer);
  S.msg = msg;
  if (msg && autoClearMs) S.msgTimer = setTimeout(function(){ S.msg = null; renderPill(); }, autoClearMs);
  renderPill();
}
function renderPill(){
  var p = el.pill, text = '', action = null, kind = '';
  if (S.msg){ text = S.msg.text; kind = S.msg.kind; if (kind === 'error') action = { label:'Cerrar', fn:function(){ setMsg(null); } }; }
  else if (S.loopOn){ text = 'Loop activo: arrastra las barras verdes (Mayús: de compás en compás)'; action = { label:'Salir (Esc)', fn:function(){ exitLoop(); focusScore(); } }; }
  else if (S.range){ text = 'Fragmento seleccionado'; action = { label:'Quitar selección', fn:clearRange }; }
  else if (S.loop && S.score){ text = 'Se repite toda la pieza. Arrastra sobre la partitura para repetir solo un fragmento.'; }
  p.replaceChildren();
  if (!text){ p.hidden = true; return; }
  p.className = 'pill' + (kind === 'error' ? ' error' : '');
  if (kind === 'busy'){ var sp = document.createElement('span'); sp.className = 'spinner'; p.appendChild(sp); }
  var t = document.createElement('span'); t.textContent = text; p.appendChild(t);
  if (action){ var b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.addEventListener('click', action.fn); p.appendChild(b); }
  p.hidden = false;
}

