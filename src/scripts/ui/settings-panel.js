/* ---------- panel de configuración ---------- */
function placeDrawer(){
  document.documentElement.style.setProperty('--drawer-top', Math.round(el.toolbar.getBoundingClientRect().bottom) + 'px');
}
function setSettingsView(v){
  var keys = v === 'keys';
  el.settingsMain.hidden = keys;
  el.keysView.hidden = !keys;
  el.settingsBack.hidden = !keys;
  el.settingsTitle.textContent = keys ? 'Atajos de teclado' : 'Configuraciones';
  (keys ? el.keysView : el.settingsMain).scrollTop = 0;
}
function openSettings(){
  closeMenus();
  setSettingsView('main');
  placeDrawer();
  el.settingsPanel.hidden = false;
  el.settingsBtn.setAttribute('aria-expanded', 'true');
  if (!usingPointer){ var first = el.settingsPanel.querySelector('.set-head'); if (first) first.focus(); }   /* con teclado, el foco entra al panel */
}
function closeSettings(){
  if (!el.zoomPanel.hidden) closeMenus();                             /* la lista del zoom no se queda abierta en el panel escondido */
  el.settingsPanel.hidden = true;
  setSettingsView('main');
  el.settingsBtn.setAttribute('aria-expanded', 'false');
}
function toggleSettings(){ if (el.settingsPanel.hidden) openSettings(); else closeSettings(); }

