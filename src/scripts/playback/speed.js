/* ---------- velocidad ---------- */
function buildSpeedList(){
  el.speedPanel.replaceChildren();
  for (var p = SPEED_MIN; p <= SPEED_MAX; p += SPEED_LIST_STEP){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.dataset.pct = String(p);
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('aria-checked', 'false');
    b.textContent = p + '%';
    b.addEventListener('click', function(e){
      setSpeed(Number(e.currentTarget.dataset.pct));
      closeMenus();
      focusScore();
    });
    el.speedPanel.appendChild(b);
  }
}
function setSpeed(pct, fromRamp){
  pct = Math.round(pct / SPEED_STEP) * SPEED_STEP;
  pct = Math.min(SPEED_MAX, Math.max(SPEED_MIN, pct));
  S.speed = pct;
  el.speedLabel.textContent = pct + '%';
  el.speedBox.dataset.changed = pct !== 100 ? 'true' : 'false';       /* el número se pinta de color cuando no es la velocidad normal */
  el.speedDown.disabled = pct <= SPEED_MIN;
  el.speedUp.disabled = pct >= SPEED_MAX;
  el.speedPanel.querySelectorAll('.opt').forEach(function(b){
    b.setAttribute('aria-checked', Number(b.dataset.pct) === pct ? 'true' : 'false');
  });
  if (S.api) S.api.playbackSpeed = pct / 100;
  /* un cambio hecho a mano durante la tanda es la nueva velocidad de partida: se vuelve a contar desde ahí */
  if (ramp.active && !fromRamp){ ramp.base = S.speed; ramp.laps = 0; }
}

