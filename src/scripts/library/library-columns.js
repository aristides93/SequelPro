/* ---------- Biblioteca: mostrar u ocultar la columna Cuerdas ---------- */
function libStrShown(){ return document.documentElement.dataset.libStr !== 'off'; }
function setLibStr(on){
  document.documentElement.dataset.libStr = on ? 'on' : 'off';
  saveSetting('lgp-lib-str', on ? 'on' : 'off');
  el.libStrSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
  if (on) return;
  if (lib.pop === 'str') libPopClose();
  if (lib.fStr){ lib.fStr = 0; libRender(); }          /* sin la columna no habría forma de quitar un filtro de cuerdas que estuviera puesto */
}
function bindLibStr(){
  el.libStrSwitch.setAttribute('aria-checked', libStrShown() ? 'true' : 'false');
  el.libStrSwitch.addEventListener('click', function(){ setLibStr(!libStrShown()); });
}

