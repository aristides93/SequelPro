/* ---------- repetir, zoom ---------- */
function clearRange(){
  if (!S.api) return;
  S.api.playbackRange = null;
  try { S.api.clearPlaybackRangeHighlight(); } catch (e) {}
  S.range = false;
  renderPill();
}
function buildZoomList(){
  el.zoomPanel.replaceChildren();
  for (var p = ZOOM_MIN; p <= ZOOM_MAX; p += ZOOM_STEP){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.dataset.pct = String(p);
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('aria-checked', 'false');
    b.textContent = p + '%';
    b.addEventListener('click', function(e){
      setZoom(Number(e.currentTarget.dataset.pct));
      closeMenus();
      focusScore();
    });
    el.zoomPanel.appendChild(b);
  }
}
/* En pantallas chicas la partitura se dibuja más pequeña para que quepan más compases por línea; el Zoom sigue diciendo 100 %.
   La escala sube de 0.55 (400 px de ancho o menos) a 1 (700 px o más), en pasos de 0.05 para no redibujar sin necesidad. */
var PHONE_Q = '(max-width:760px)';
function isPhoneView(){ try { return window.matchMedia(PHONE_Q).matches; } catch (e) { return false; } }
/* Escala de la partitura según el ancho de la pantalla. En teléfono la hoja se ve más de cerca: lo que antes era el 130 % del zoom ahora es el 100 %
   (el control de zoom sigue marcando 100 %). Ese aumento de 1.3 se va quitando al crecer la pantalla, de 480 a 700 px, para no pasarse en tabletas ni en escritorio. */
function viewK(){
  var w = document.documentElement.clientWidth || window.innerWidth || 1000;
  var k = w >= 700 ? 1 : w <= 400 ? 0.55 : 0.55 + (w - 400) / 300 * 0.45;
  var boost = w <= 480 ? 1.3 : w >= 700 ? 1 : 1.3 - 0.3 * (w - 480) / 220;
  return Math.round(k * boost * 50) / 50;
}
function effScale(){ return S.zoom / 100 * viewK(); }
/* Margen entre la notación y el borde de la hoja ([izquierda-derecha, arriba-abajo], sin escalar): en teléfono se achica a los lados para que quepa más partitura */
var PAD_DESKTOP = [35, 35], PAD_PHONE = [6, 24];
function viewPadding(){ return isPhoneView() ? PAD_PHONE.slice() : PAD_DESKTOP.slice(); }
