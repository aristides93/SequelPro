/* ---------- Loop: incremento de velocidad ---------- */
/* Solo vale con el Loop activo. Una «tanda» empieza al darle play: la velocidad arranca en «Desde» y, cada «every» vueltas
   completas, sube «inc» puntos hasta «Hasta»; al llegar ahí el Loop sigue repitiéndose a esa velocidad. La tanda termina al
   pausar, al salir del Loop, al apagar el interruptor o al abrir otro archivo: entonces la velocidad de la barra vuelve a la que
   tenía antes de empezar y, al dar play otra vez, todo empieza de nuevo con los valores del menú. «Desde» nunca pasa de «Hasta»
   ni «Hasta» baja de «Desde». */
var RAMP_INC_MIN = 5, RAMP_INC_MAX = 30, RAMP_INC_STEP = 5, RAMP_EVERY_MIN = 1, RAMP_EVERY_MAX = 10;
var ramp = { on:false, from:50, to:100, inc:5, every:2, laps:0, base:100, active:false };

function rampStart(){
  if (!ramp.on || !S.loopOn || ramp.active) return;
  ramp.base = S.speed; ramp.laps = 0; ramp.active = true;
  if (S.speed !== ramp.from) setSpeed(ramp.from, true);
}
function rampEnd(){
  if (!ramp.active) return;
  ramp.active = false; ramp.laps = 0;
  if (S.speed !== ramp.base) setSpeed(ramp.base, true);
}
/* el Loop acaba de terminar una vuelta */
function rampLap(){
  if (!ramp.active || !ramp.on || !S.loopOn) return;
  ramp.laps++;
  if (ramp.laps < ramp.every) return;
  ramp.laps = 0;
  if (S.speed < ramp.to) setSpeed(Math.min(ramp.to, S.speed + ramp.inc), true);
}
function setRampOn(on){
  ramp.on = !!on;
  el.rampSwitch.setAttribute('aria-checked', ramp.on ? 'true' : 'false');
  el.loopPanel.dataset.ramp = ramp.on ? 'on' : 'off';
  if (ramp.on){ if (S.playing && S.loopOn) rampStart(); } else rampEnd();
}
function markSub(list, pct){
  list.querySelectorAll('.opt').forEach(function(b){ b.setAttribute('aria-checked', Number(b.dataset.pct) === pct ? 'true' : 'false'); });
}
/* Desde y Hasta se limitan entre sí: los botones y las opciones que se saldrían del límite quedan deshabilitados */
function refreshRampSpeeds(){
  el.rampFromLabel.textContent = ramp.from + '%';
  el.rampToLabel.textContent = ramp.to + '%';
  el.rampFromDown.disabled = ramp.from <= SPEED_MIN;
  el.rampFromUp.disabled = ramp.from >= ramp.to;
  el.rampToDown.disabled = ramp.to <= ramp.from;
  el.rampToUp.disabled = ramp.to >= SPEED_MAX;
  markSub(el.rampFromList, ramp.from); markSub(el.rampToList, ramp.to);
  el.rampFromList.querySelectorAll('.opt').forEach(function(b){ b.disabled = Number(b.dataset.pct) > ramp.to; });
  el.rampToList.querySelectorAll('.opt').forEach(function(b){ b.disabled = Number(b.dataset.pct) < ramp.from; });
}
function setRampFrom(v){
  v = Math.round(v / SPEED_STEP) * SPEED_STEP;
  ramp.from = Math.min(ramp.to, Math.max(SPEED_MIN, v));
  refreshRampSpeeds();
}
function setRampTo(v){
  v = Math.round(v / SPEED_STEP) * SPEED_STEP;
  ramp.to = Math.max(ramp.from, Math.min(SPEED_MAX, v));
  refreshRampSpeeds();
}
function setRampInc(v){
  v = Math.round(v / RAMP_INC_STEP) * RAMP_INC_STEP;
  v = Math.min(RAMP_INC_MAX, Math.max(RAMP_INC_MIN, v));
  ramp.inc = v;
  el.rampIncLabel.textContent = v + '%';
  el.rampIncDown.disabled = v <= RAMP_INC_MIN;
  el.rampIncUp.disabled = v >= RAMP_INC_MAX;
  markSub(el.rampIncList, v);
}
/* keepText: mientras se teclea, el número escrito no se reescribe */
function setRampEvery(v, keepText){
  v = Math.min(RAMP_EVERY_MAX, Math.max(RAMP_EVERY_MIN, Math.round(v)));
  ramp.every = v;
  if (!keepText) el.rampLaps.value = String(v);
  el.rampLapsUnit.textContent = v === 1 ? 'vuelta' : 'vueltas';
  el.rampLapsDown.disabled = v <= RAMP_EVERY_MIN;
  el.rampLapsUp.disabled = v >= RAMP_EVERY_MAX;
}

/* listas desplegables dentro del menú (Desde, Hasta y Aumentar) */
var subs = {
  from:{ btn:el.rampFromBtn, list:el.rampFromList },
  to:{ btn:el.rampToBtn, list:el.rampToList },
  inc:{ btn:el.rampIncBtn, list:el.rampIncList }
};
function anySubOpen(){ return Object.keys(subs).some(function(k){ return !subs[k].list.hidden; }); }
function closeSubs(except){
  Object.keys(subs).forEach(function(k){
    if (k === except) return;
    subs[k].list.hidden = true;
    subs[k].list.classList.remove('up');
    subs[k].btn.setAttribute('aria-expanded', 'false');
  });
}
function buildSub(key, values, onPick){
  var list = subs[key].list;
  list.replaceChildren();
  values.forEach(function(p){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.dataset.pct = String(p);
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('aria-checked', 'false');
    b.textContent = p + '%';
    b.addEventListener('click', function(){
      onPick(p);
      closeSubs();
      if (!usingPointer) subs[key].btn.focus();
    });
    list.appendChild(b);
  });
}
function toggleSub(key){
  var s = subs[key];
  if (!s.list.hidden){ closeSubs(); return; }
  closeSubs(key);
  s.list.hidden = false;
  s.btn.setAttribute('aria-expanded', 'true');
  s.list.classList.remove('up');
  if (s.list.getBoundingClientRect().bottom > window.innerHeight - 8) s.list.classList.add('up');
  var cur = s.list.querySelector('.opt[aria-checked="true"]');
  if (cur) s.list.scrollTop = Math.max(0, cur.offsetTop - (s.list.clientHeight - cur.offsetHeight) / 2);
  if (!usingPointer) (cur || s.list.querySelector('.opt:not(:disabled)') || s.btn).focus();
}
function bindRamp(){
  var incs = [], speeds = [], p;
  for (p = RAMP_INC_MIN; p <= RAMP_INC_MAX; p += RAMP_INC_STEP) incs.push(p);
  for (p = SPEED_MIN; p <= SPEED_MAX; p += SPEED_LIST_STEP) speeds.push(p);
  buildSub('from', speeds, setRampFrom);
  buildSub('to', speeds, setRampTo);
  buildSub('inc', incs, setRampInc);
  refreshRampSpeeds(); setRampInc(ramp.inc); setRampEvery(ramp.every); setRampOn(false);

  el.loopMenuBtn.addEventListener('click', function(){ toggleMenu('loop'); });
  el.rampSwitch.addEventListener('click', function(){ setRampOn(!ramp.on); });
  el.rampFromDown.addEventListener('click', function(){ setRampFrom(ramp.from - SPEED_STEP); });
  el.rampFromUp.addEventListener('click', function(){ setRampFrom(ramp.from + SPEED_STEP); });
  el.rampFromBtn.addEventListener('click', function(){ toggleSub('from'); });
  el.rampToDown.addEventListener('click', function(){ setRampTo(ramp.to - SPEED_STEP); });
  el.rampToUp.addEventListener('click', function(){ setRampTo(ramp.to + SPEED_STEP); });
  el.rampToBtn.addEventListener('click', function(){ toggleSub('to'); });
  el.rampIncDown.addEventListener('click', function(){ setRampInc(ramp.inc - RAMP_INC_STEP); });
  el.rampIncUp.addEventListener('click', function(){ setRampInc(ramp.inc + RAMP_INC_STEP); });
  el.rampIncBtn.addEventListener('click', function(){ toggleSub('inc'); });
  el.rampLapsDown.addEventListener('click', function(){ setRampEvery(ramp.every - 1); });
  el.rampLapsUp.addEventListener('click', function(){ setRampEvery(ramp.every + 1); });

  /* vueltas: solo se pueden teclear números enteros del 1 al 10 */
  var inp = el.rampLaps;
  inp.addEventListener('focus', function(){ inp.select(); });
  inp.addEventListener('input', function(){
    var c = inp.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 2);
    if (c !== '' && Number(c) > RAMP_EVERY_MAX) c = String(RAMP_EVERY_MAX);
    if (c !== inp.value) inp.value = c;
    if (c !== '') setRampEvery(Number(c), true);
  });
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); setRampEvery(ramp.every); focusScore(); }
    else if (e.key === 'Escape'){ setRampEvery(ramp.every); }        /* (el Esc general cierra el menú) */
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){
      e.preventDefault();
      setRampEvery(ramp.every + (e.key === 'ArrowUp' ? 1 : -1));
    }
  });
  inp.addEventListener('blur', function(){ setRampEvery(ramp.every); });
}

