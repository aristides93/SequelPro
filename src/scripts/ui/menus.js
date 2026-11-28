/* ---------- menús desplegables (pistas y velocidad) ---------- */
var menus = {
  tracks:{ btn:el.tracksBtn, panel:el.tracksPanel },
  speed:{ btn:el.speedBtn, panel:el.speedPanel },
  loop:{ btn:el.loopMenuBtn, panel:el.loopPanel },
  lib:{ btn:el.libBtn, panel:el.libPanel },
  libmore:{ btn:el.libMoreBtn, panel:el.libMorePanel },
  pitch:{ btn:el.pitchBtn, panel:el.pitchPanel },
  zoom:{ btn:el.zoomBtn, panel:el.zoomPanel },
  scales:{ btn:el.scaleAnchor, panel:el.scalesPanel }      /* sin botón propio: se abre con doble clic o doble toque en el diapasón */
};
function anyMenuOpen(){ return !el.tracksPanel.hidden || !el.speedPanel.hidden || !el.loopPanel.hidden || !el.libPanel.hidden || !el.libMorePanel.hidden || !el.pitchPanel.hidden || !el.zoomPanel.hidden || !el.scalesPanel.hidden; }
function closeMenus(except){
  Object.keys(menus).forEach(function(k){
    if (k === except) return;
    menus[k].panel.hidden = true;
    menus[k].btn.setAttribute('aria-expanded', 'false');
  });
  if (except !== 'loop') closeSubs();
  if (typeof libPopClose === 'function') libPopClose();
  if (except !== 'scales') scalePopHide();
}
/* Los menús salen alineados a la derecha de su botón; si así se saldrían por la izquierda de la pantalla, se desplazan. */
function keepPanelOnScreen(panel){
  panel.style.right = '';
  if (getComputedStyle(panel).position === 'fixed') return;
  var dx = 12 - panel.getBoundingClientRect().left;
  if (dx > 0) panel.style.right = (-dx) + 'px';
}
function openMenu(name){
  closeMenus(name);
  var m = menus[name];
  if (barsOnPhone() && !sheet.open && (name === 'speed' || name === 'pitch' || name === 'loop')) setSheet(true, true);      /* en teléfono esos menús viven en la barra de abajo: se abre para que se pueda usar */
  if (name === 'tracks' || name === 'lib' || name === 'speed' || name === 'pitch') document.documentElement.style.setProperty('--panel-top', Math.round(el.toolbar.getBoundingClientRect().bottom + 8) + 'px');
  m.panel.hidden = false;
  m.btn.setAttribute('aria-expanded', 'true');
  if (name === 'lib'){ libOnOpen(); return; }                    /* este menú sale alineado a la izquierda y el foco entra siempre al buscador */
  keepPanelOnScreen(m.panel);
  if (name === 'zoom'){                                               /* la lista del zoom es larga: se abre ya con el valor actual a la vista */
    var zc = m.panel.querySelector('.opt[aria-checked="true"]');
    if (zc) m.panel.scrollTop = Math.max(0, zc.offsetTop - (m.panel.clientHeight - zc.offsetHeight) / 2);
  }
  if (!usingPointer){      /* con teclado, el foco entra al menú */
    var target = name === 'speed' || name === 'zoom' ? (m.panel.querySelector('.opt[aria-checked="true"]') || m.panel.querySelector('.opt'))
               : name === 'loop'  ? el.rampSwitch
               : name === 'libmore' ? m.panel.querySelector('.opt:not(:disabled)')
               : name === 'pitch' ? m.panel.querySelector('.step:not(:disabled)')
                                  : m.panel.querySelector('.track.is-active .track-pick');
    if (target) target.focus();
  }
}
function toggleMenu(name){ if (menus[name].panel.hidden) openMenu(name); else closeMenus(); }

